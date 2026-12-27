import type { Pool } from "pg";
import { AppError } from "@/lib/errors";
import { CATALOG_NAME_MAX_LENGTH, CATALOGS, type CatalogItem } from "./fields";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";
const ITEM_COLUMNS = `id, catalog, name, is_active AS "isActive"`;

function checkName(value: string): string {
  const name = value.trim();
  if (name.length === 0 || name.length > CATALOG_NAME_MAX_LENGTH) {
    throw new AppError("INVALID_NAME", 400, `Tên dài 1–${CATALOG_NAME_MAX_LENGTH} ký tự.`);
  }
  return name;
}

function hasCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

function rethrowDuplicate(error: unknown): never {
  if (hasCode(error, UNIQUE_VIOLATION)) throw new AppError("DUPLICATE_ITEM", 409, "Danh mục đã có mục cùng tên.");
  throw error;
}

function notFound(): AppError {
  return new AppError("NOT_FOUND", 404, "Không tìm thấy mục danh mục.");
}

export async function listCatalogItems(db: Pool): Promise<CatalogItem[]> {
  const { rows } = await db.query<CatalogItem>(
    `SELECT ${ITEM_COLUMNS} FROM catalog_items ORDER BY catalog, sort_order, id`,
  );
  return rows;
}

export async function createCatalogItem(db: Pool, catalog: string, name: string): Promise<CatalogItem> {
  if (!CATALOGS.some((item) => item.code === catalog)) {
    throw new AppError("UNKNOWN_CATALOG", 400, "Danh mục không tồn tại.");
  }
  try {
    const { rows } = await db.query<CatalogItem>(
      `INSERT INTO catalog_items (catalog, name, sort_order)
       SELECT $1::varchar, $2, COALESCE(max(sort_order), 0) + 1 FROM catalog_items WHERE catalog = $1::varchar
       RETURNING ${ITEM_COLUMNS}`,
      [catalog, checkName(name)],
    );
    return rows[0];
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function updateCatalogItem(
  db: Pool,
  id: number,
  patch: { name?: string; isActive?: boolean },
): Promise<CatalogItem> {
  const name = patch.name === undefined ? null : checkName(patch.name);
  try {
    const { rows } = await db.query<CatalogItem>(
      `UPDATE catalog_items SET name = COALESCE($2, name), is_active = COALESCE($3, is_active), updated_at = now()
       WHERE id = $1 RETURNING ${ITEM_COLUMNS}`,
      [id, name, patch.isActive ?? null],
    );
    if (rows.length === 0) throw notFound();
    return rows[0];
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function deleteCatalogItem(db: Pool, id: number): Promise<void> {
  try {
    const result = await db.query("DELETE FROM catalog_items WHERE id = $1", [id]);
    if (result.rowCount === 0) throw notFound();
  } catch (error) {
    if (hasCode(error, FOREIGN_KEY_VIOLATION)) {
      throw new AppError("ITEM_IN_USE", 409, "Mục đang được nhật ký sử dụng. Hãy chuyển sang ngừng dùng.");
    }
    throw error;
  }
}
