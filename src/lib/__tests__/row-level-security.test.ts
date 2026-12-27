import { afterAll, describe, expect, it } from "vitest";
import { createTestPool } from "../../../test/db";

const db = createTestPool();
afterAll(() => db.end());

// Supabase mở schema public qua Data API; bảng không bật RLS thì ai có khoá công khai cũng đọc được.
describe("row level security", () => {
  it("được bật trên mọi bảng trong schema public", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `SELECT c.relname, c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') ORDER BY c.relname`,
    );

    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(rows.filter((row) => !row.relrowsecurity).map((row) => row.relname)).toEqual([]);
  });
});
