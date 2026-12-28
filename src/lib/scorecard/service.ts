import type { Pool } from "pg";
import { AppError } from "@/lib/errors";
import { sharingOf } from "@/lib/sharing";
import {
  type Scenario,
  SCENARIO_FIELDS,
  SCENARIO_KEYS,
  type ScenarioField,
  type ScenarioKey,
  SCORE_ROWS,
  SETUP_ROWS,
  type Sheet,
  type SheetInput,
  type SheetRow,
  SYMBOL_MAX_LENGTH,
  TEXT_MAX_LENGTH,
  totalScore,
} from "./template";

const CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH = 5;
const CODE_ATTEMPTS = 10;

const sharing = sharingOf("scorecard_shares");
export const { listShares, addShare, removeShare, listSharedOwners } = sharing;

type Data = Pick<SheetInput, "symbol" | "kb1" | "kb2">;

function notFound(): AppError {
  return new AppError("NOT_FOUND", 404, "Không tìm thấy đợt chấm điểm.");
}

function invalid(reason: string): AppError {
  return new AppError("INVALID_SHEET", 400, reason);
}

export function generateCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (byte) => CODE_CHARS[byte % CODE_CHARS.length]).join("");
}

function isRealDate(value: string): boolean {
  if (!/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Giá trị được phép của từng ô dropdown; ô không có ở đây là ô chữ. */
function allowedValues(key: ScenarioKey): Map<ScenarioField, readonly string[]> {
  return new Map<ScenarioField, readonly string[]>([
    ...SCORE_ROWS.flatMap((row): [ScenarioField, readonly string[]][] => [
      [row.key, row.options],
      [`${row.key}Score`, row.scoreOptions[key]],
    ]),
    ...SETUP_ROWS.map((row): [ScenarioField, readonly string[]] => [row.key, row.options]),
  ]);
}

function checkScenario(key: ScenarioKey, raw: Scenario): Scenario {
  const allowed = allowedValues(key);
  return Object.fromEntries(
    SCENARIO_FIELDS.map((field) => {
      const value = (raw[field] ?? "").replace(/\r\n/g, "\n").trim();
      const options = allowed.get(field);
      if (options && value !== "" && !options.includes(value)) throw invalid("Có ô chọn giá trị ngoài danh sách.");
      if (value.length > TEXT_MAX_LENGTH) throw invalid(`Mỗi ô chữ dài tối đa ${TEXT_MAX_LENGTH} ký tự.`);
      return [field, value];
    }),
  ) as Scenario;
}

function checkSheet(input: SheetInput): { entryDate: string; data: Data } {
  const symbol = input.symbol.trim();
  if (symbol.length < 1 || symbol.length > SYMBOL_MAX_LENGTH) {
    throw invalid(`Mã giao dịch dài 1–${SYMBOL_MAX_LENGTH} ký tự.`);
  }
  if (!isRealDate(input.entryDate)) throw invalid("Ngày không hợp lệ.");
  const [kb1, kb2] = SCENARIO_KEYS.map((key) => checkScenario(key, input[key]));
  return { entryDate: input.entryDate, data: { symbol, kb1, kb2 } };
}

export async function createSheet(
  db: Pool,
  userId: number,
  input: SheetInput,
  makeCode = generateCode,
): Promise<{ id: number; code: string }> {
  const { entryDate, data } = checkSheet(input);
  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt += 1) {
    const { rows } = await db.query<{ id: number; code: string }>(
      `INSERT INTO scorecards (user_id, code, entry_date, data) VALUES ($1, $2, $3, $4)
       ON CONFLICT (code) DO NOTHING RETURNING id, code`,
      [userId, makeCode(), entryDate, data],
    );
    if (rows.length > 0) return rows[0];
  }
  throw new Error("Không sinh được mã đợt chấm chưa dùng.");
}

interface Stored {
  id: number;
  ownerId: number;
  code: string;
  entryDate: string;
  data: Data;
  createdAt: Date;
}

const SELECT = `SELECT id, user_id AS "ownerId", code, entry_date::text AS "entryDate", data, created_at AS "createdAt"
  FROM scorecards`;

export async function listSheets(db: Pool, viewerId: number, ownerId = viewerId): Promise<SheetRow[]> {
  if (ownerId !== viewerId && !(await sharing.canView(db, ownerId, viewerId))) throw notFound();
  const { rows } = await db.query<Stored>(`${SELECT} WHERE user_id = $1 ORDER BY entry_date DESC, id DESC`, [ownerId]);
  return rows.map(({ id, code, entryDate, createdAt, data }) => ({
    id,
    code,
    entryDate,
    createdAt: createdAt.toISOString(),
    symbol: data.symbol,
    totals: { kb1: totalScore(data.kb1), kb2: totalScore(data.kb2) },
  }));
}

/** Chủ hoặc người được chủ chia sẻ; người khác nhận "không tìm thấy". */
export async function getSheet(db: Pool, viewerId: number, id: number): Promise<Sheet> {
  const { rows } = await db.query<Stored>(`${SELECT} WHERE id = $1`, [id]);
  const row = rows[0];
  if (!row || (row.ownerId !== viewerId && !(await sharing.canView(db, row.ownerId, viewerId)))) throw notFound();
  const { data, createdAt, ...rest } = row;
  return { ...rest, ...data, createdAt: createdAt.toISOString() };
}

export async function updateSheet(db: Pool, userId: number, id: number, input: SheetInput): Promise<void> {
  const { entryDate, data } = checkSheet(input);
  const result = await db.query(
    "UPDATE scorecards SET entry_date = $3, data = $4, updated_at = now() WHERE id = $1 AND user_id = $2",
    [id, userId, entryDate, data],
  );
  if (result.rowCount === 0) throw notFound();
}
