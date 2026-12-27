import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parse } from "pg-connection-string";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getPool } from "@/lib/db";
import { databaseConfig } from "../../../scripts/db-config.mjs";
import { testDatabaseUrl } from "../../../test/test-database-url";

const LOCAL = "postgresql://app:local-secret@localhost:5432/trading_diary";
const REMOTE = "postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres";

let dir: string;
let caFile: string;

beforeAll(() => {
  dir = mkdtempSync(path.join(tmpdir(), "db-config-"));
  caFile = path.join(dir, "ca.crt");
  writeFileSync(caFile, "FAKE CA");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

function supabaseEnv(extra: Record<string, string> = {}) {
  return {
    DB_MODE: "supabase",
    SUPABASE_DATABASE_URL: REMOTE,
    SUPABASE_DB_PASSWORD: "p@ss#w%rd 1",
    SUPABASE_CA_CERT: caFile,
    ...extra,
  };
}

describe("databaseConfig", () => {
  it("mặc định dùng database local khi không đặt DB_MODE", () => {
    expect(databaseConfig({ LOCAL_DATABASE_URL: LOCAL })).toEqual({ mode: "local", connectionString: LOCAL });
    expect(databaseConfig({ DB_MODE: "", LOCAL_DATABASE_URL: LOCAL }).mode).toBe("local");
  });

  it("DB_MODE=local bỏ qua cấu hình Supabase", () => {
    expect(databaseConfig({ ...supabaseEnv(), DB_MODE: "local", LOCAL_DATABASE_URL: LOCAL })).toEqual({
      mode: "local",
      connectionString: LOCAL,
    });
  });

  it("DB_MODE=supabase kết nối tới Supabase, có kiểm chứng chứng chỉ máy chủ", () => {
    const config = databaseConfig(supabaseEnv({ LOCAL_DATABASE_URL: LOCAL }));

    expect(config.mode).toBe("supabase");
    expect(config.ssl).toEqual({ ca: "FAKE CA", rejectUnauthorized: true });
    const parsed = parse(config.connectionString);
    expect(parsed.host).toBe("aws-0-ap-southeast-1.pooler.supabase.com");
    expect(parsed.user).toBe("postgres.abcdefgh");
    expect(parsed.password).toBe("p@ss#w%rd 1");
  });

  it("giữ mật khẩu nằm sẵn trong URL khi không đặt SUPABASE_DB_PASSWORD", () => {
    const url = REMOTE.replace("[YOUR-PASSWORD]", "inline-secret");
    const config = databaseConfig(supabaseEnv({ SUPABASE_DATABASE_URL: url, SUPABASE_DB_PASSWORD: "" }));

    expect(parse(config.connectionString).password).toBe("inline-secret");
  });

  it("bỏ tham số ssl trong URL để không ghi đè việc kiểm chứng chứng chỉ", () => {
    const config = databaseConfig(supabaseEnv({ SUPABASE_DATABASE_URL: `${REMOTE}?sslmode=require&ssl=true` }));

    expect(parse(config.connectionString).ssl).toBeUndefined();
  });

  it.each([
    ["DB_MODE lạ", { DB_MODE: "cloud" }, /DB_MODE/],
    ["thiếu URL local", { DB_MODE: "local" }, /LOCAL_DATABASE_URL/],
    ["thiếu URL Supabase", { DB_MODE: "supabase" }, /SUPABASE_DATABASE_URL/],
  ])("báo lỗi rõ khi %s", (_name, env, message) => {
    expect(() => databaseConfig(env)).toThrow(message);
  });

  it("báo lỗi khi chưa điền mật khẩu Supabase", () => {
    expect(() => databaseConfig(supabaseEnv({ SUPABASE_DB_PASSWORD: "" }))).toThrow(/SUPABASE_DB_PASSWORD/);
  });

  it("báo lỗi khi thiếu hoặc không đọc được chứng chỉ", () => {
    expect(() => databaseConfig(supabaseEnv({ SUPABASE_CA_CERT: "" }))).toThrow(/SUPABASE_CA_CERT/);
    expect(() => databaseConfig(supabaseEnv({ SUPABASE_CA_CERT: path.join(dir, "khong-co.crt") }))).toThrow(
      /SUPABASE_CA_CERT/,
    );
  });

  it("không lộ chuỗi kết nối trong lỗi khi URL sai", () => {
    const env = supabaseEnv({ SUPABASE_DATABASE_URL: "khong-phai-url inline-secret" });

    expect(() => databaseConfig(env)).toThrow(/SUPABASE_DATABASE_URL/);
    try {
      databaseConfig(env);
    } catch (error) {
      expect(JSON.stringify(error, Object.getOwnPropertyNames(error as object))).not.toContain("inline-secret");
    }
  });
});

describe("getPool", () => {
  it("kết nối theo cấu hình của DB_MODE", async () => {
    const { rows } = await getPool().query<{ name: string }>("SELECT current_database() AS name");

    expect(rows[0].name).toMatch(/_test$/);
    await getPool().end();
  });
});

describe("testDatabaseUrl", () => {
  it("từ chối database ở máy khác vì test xoá sạch dữ liệu", () => {
    vi.stubEnv("TEST_DATABASE_URL", "postgresql://a:b@aws-0-x.pooler.supabase.com:5432/trading_diary_test");
    expect(() => testDatabaseUrl()).toThrow(/localhost/);
    vi.unstubAllEnvs();
  });
});
