import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPool } from "@/lib/db";
import { testDatabaseUrl } from "../../../test/test-database-url";

// Chỉ giả lập binding của Cloudflare; kết nối database là thật.
const worker = vi.hoisted(() => ({ env: {} as { HYPERDRIVE?: { connectionString: string } }, ctx: {} as object }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => worker }));

describe("getPool trên Cloudflare Workers", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { userAgent: "Cloudflare-Workers" });
    worker.env = { HYPERDRIVE: { connectionString: testDatabaseUrl() } };
    worker.ctx = {}; // mỗi test là một request mới
  });
  afterEach(() => vi.unstubAllGlobals());

  it("kết nối qua Hyperdrive, không cần biến môi trường của database", async () => {
    vi.stubEnv("DB_MODE", "supabase");
    const pool = getPool();

    const { rows } = await pool.query<{ name: string }>("SELECT current_database() AS name");

    expect(rows[0].name).toMatch(/_test$/);
    await pool.end();
    vi.unstubAllEnvs();
  });

  it("trong một request, các truy vấn dùng chung một pool và một kết nối", async () => {
    const pool = getPool();
    const pid = async () => (await getPool().query<{ pid: number }>("SELECT pg_backend_pid() AS pid")).rows[0].pid;

    expect(getPool()).toBe(pool);
    expect(await pid()).toBe(await pid());
    await pool.end();
  });

  it("request khác nhau không dùng chung pool", async () => {
    const first = getPool();
    worker.ctx = {};
    const second = getPool();

    expect(second).not.toBe(first);
    await Promise.all([first.end(), second.end()]);
  });

  it("lỗi trên kết nối rảnh chỉ được ghi log, không thành lỗi không bắt được", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const pool = getPool();

    expect(() => pool.emit("error", new Error("This socket has been closed."))).not.toThrow();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("This socket has been closed."));

    warn.mockRestore();
    await pool.end();
  });

  it("báo lỗi rõ khi thiếu binding HYPERDRIVE", () => {
    worker.env = {};

    expect(() => getPool()).toThrow(/HYPERDRIVE/);
  });
});
