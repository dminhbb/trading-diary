import type { Pool } from "pg";
import { AppError } from "@/lib/errors";
import { sharingOf } from "@/lib/sharing";
import {
  JOURNAL_FIELDS,
  type JournalEntry,
  type JournalField,
  type JournalInput,
  type JournalRow,
  NUMBER_LIMITS,
  TEXT_MAX_LENGTH,
} from "./fields";

const MAX_ID = 2_147_483_647;
const TITLE_LENGTH = 100;

const sharing = sharingOf("journal_shares");
export const { listShares, addShare, removeShare, listSharedOwners } = sharing;

type Value = string | number | null;

const column = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** Cột trong SELECT: tên theo kiểu camelCase, ngày là chuỗi (tránh lệch múi giờ), numeric là số. */
function selected({ key, kind }: JournalField): string {
  const cast = kind === "date" ? "::text" : ["price", "money", "percent", "r"].includes(kind) ? "::float8" : "";
  return `e.${column(key)}${cast} AS "${key}"`;
}

const ENTRY_COLUMNS = ['e.id', 'e.user_id AS "ownerId"', ...JOURNAL_FIELDS.map(selected)].join(", ");

/** Người xem là chủ, hoặc được chủ chia sẻ. */
const READABLE = `(e.user_id = $2 OR EXISTS
  (SELECT 1 FROM journal_shares s WHERE s.owner_id = e.user_id AND s.viewer_id = $2))`;

const ROWS_SQL = `SELECT e.id, e.entry_date::text AS "entryDate", symbol.name AS symbol, direction.name AS direction,
    left(regexp_replace(btrim(e.scenario), '\\s+', ' ', 'g'), ${TITLE_LENGTH + 1}) AS title
  FROM journal_entries e
  JOIN catalog_items symbol ON symbol.id = e.symbol_id
  JOIN catalog_items direction ON direction.id = e.direction_id
  WHERE e.user_id = $1`;

function notFound(): AppError {
  return new AppError("NOT_FOUND", 404, "Không tìm thấy nhật ký.");
}

function invalid(field: JournalField, reason: string): AppError {
  return new AppError("INVALID_ENTRY", 400, `${field.label}: ${reason}`);
}

function isRealDate(value: string): boolean {
  if (!/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function checkValue(field: JournalField, raw: Value): Value {
  const value = typeof raw === "string" ? raw.trim() || null : raw;
  if (value === null) {
    if (field.required) throw invalid(field, "không được để trống.");
    return null;
  }

  switch (field.kind) {
    case "date":
      if (typeof value !== "string" || !isRealDate(value)) throw invalid(field, "ngày không hợp lệ.");
      return value;
    case "text":
    case "textarea":
      if (typeof value !== "string") throw invalid(field, "phải là chữ.");
      if (value.length > TEXT_MAX_LENGTH[field.kind]) {
        throw invalid(field, `tối đa ${TEXT_MAX_LENGTH[field.kind]} ký tự.`);
      }
      return value;
    case "select":
      if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > MAX_ID) {
        throw invalid(field, "mục đã chọn không hợp lệ.");
      }
      return value;
    default: {
      const { min, max } = NUMBER_LIMITS[field.kind];
      if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
        throw invalid(field, `phải là số từ ${min} đến ${max}.`);
      }
      return value;
    }
  }
}

/**
 * Chuẩn hoá và kiểm tra dữ liệu, trả về giá trị theo đúng thứ tự JOURNAL_FIELDS. `current` là dòng đang sửa: mục
 * danh mục đã ngừng dùng chỉ được giữ lại nếu dòng đó đang chọn nó.
 */
async function checkEntry(db: Pool, input: JournalInput, current?: JournalEntry): Promise<Value[]> {
  const values = JOURNAL_FIELDS.map((field) => checkValue(field, input[field.key]));
  const ids = JOURNAL_FIELDS.flatMap((field, i) => (field.kind === "select" && values[i] !== null ? [values[i]] : []));
  const { rows } = await db.query<{ id: number; catalog: string; is_active: boolean }>(
    "SELECT id, catalog, is_active FROM catalog_items WHERE id = ANY($1::int[])",
    [ids],
  );
  const items = new Map(rows.map((row) => [row.id, row]));

  JOURNAL_FIELDS.forEach((field, i) => {
    if (field.kind !== "select" || values[i] === null) return;
    const item = items.get(values[i] as number);
    if (!item || item.catalog !== field.catalog || (!item.is_active && current?.[field.key] !== item.id)) {
      throw invalid(field, "mục đã chọn không còn trong danh mục.");
    }
  });
  return values;
}

function shorten(row: JournalRow): JournalRow {
  const { title } = row;
  if (title === null || title.length <= TITLE_LENGTH) return row;
  return { ...row, title: `${title.slice(0, TITLE_LENGTH).trimEnd()}…` };
}

export async function listEntries(db: Pool, viewerId: number, ownerId = viewerId): Promise<JournalRow[]> {
  if (ownerId !== viewerId && !(await sharing.canView(db, ownerId, viewerId))) throw notFound();
  const { rows } = await db.query<JournalRow>(
    `${ROWS_SQL} AND e.deleted_at IS NULL ORDER BY e.entry_date DESC, e.id DESC`,
    [ownerId],
  );
  return rows.map(shorten);
}

export async function getEntry(db: Pool, viewerId: number, id: number): Promise<JournalEntry> {
  const { rows } = await db.query<JournalEntry>(
    `SELECT ${ENTRY_COLUMNS} FROM journal_entries e WHERE e.id = $1 AND e.deleted_at IS NULL AND ${READABLE}`,
    [id, viewerId],
  );
  if (rows.length === 0) throw notFound();
  return rows[0];
}

export async function createEntry(db: Pool, userId: number, input: JournalInput): Promise<{ id: number }> {
  const values = await checkEntry(db, input);
  const columns = JOURNAL_FIELDS.map((field) => column(field.key));
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO journal_entries (user_id, ${columns.join(", ")})
     VALUES ($1, ${columns.map((_, i) => `$${i + 2}`).join(", ")}) RETURNING id`,
    [userId, ...values],
  );
  return rows[0];
}

export async function updateEntry(db: Pool, userId: number, id: number, input: JournalInput): Promise<void> {
  const current = await getEntry(db, userId, id);
  if (current.ownerId !== userId) throw notFound();

  const values = await checkEntry(db, input, current);
  const assignments = JOURNAL_FIELDS.map((field, i) => `${column(field.key)} = $${i + 3}`).join(", ");
  const result = await db.query(
    `UPDATE journal_entries SET ${assignments}, updated_at = now()
     WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
    [id, userId, ...values],
  );
  if (result.rowCount === 0) throw notFound();
}

export async function trashEntry(db: Pool, userId: number, id: number): Promise<void> {
  const result = await db.query(
    "UPDATE journal_entries SET deleted_at = now() WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL",
    [id, userId],
  );
  if (result.rowCount === 0) throw notFound();
}

export async function listTrash(db: Pool, userId: number): Promise<JournalRow[]> {
  const { rows } = await db.query<JournalRow>(
    `${ROWS_SQL} AND e.deleted_at IS NOT NULL ORDER BY e.deleted_at DESC, e.id DESC`,
    [userId],
  );
  return rows.map(shorten);
}

export async function restoreEntry(db: Pool, userId: number, id: number): Promise<void> {
  const result = await db.query(
    "UPDATE journal_entries SET deleted_at = NULL WHERE id = $1 AND user_id = $2 AND deleted_at IS NOT NULL",
    [id, userId],
  );
  if (result.rowCount === 0) throw notFound();
}

/** Xoá hẳn mọi dòng trong Thùng rác của người này, trả về số dòng đã xoá. */
export async function emptyTrash(db: Pool, userId: number): Promise<number> {
  const result = await db.query("DELETE FROM journal_entries WHERE user_id = $1 AND deleted_at IS NOT NULL", [userId]);
  return result.rowCount ?? 0;
}
