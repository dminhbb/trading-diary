import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { login } from "@/lib/auth/service";
import { createAdmin } from "../../../../scripts/create-admin-lib.mjs";
import { createTestPool, resetDatabase } from "../../../../test/db";

const db = createTestPool();
const admin = { username: "boss", password: "mat-khau-admin-1" };

beforeEach(async () => {
  await resetDatabase(db);
});

afterAll(async () => {
  await db.end();
});

describe("createAdmin", () => {
  it("tạo ADMIN đăng nhập được ngay, không bắt đổi mật khẩu", async () => {
    await createAdmin(db, admin);

    await expect(login(db, { ...admin, remember: false })).resolves.toMatchObject({
      user: { role: "ADMIN", fullName: "boss", mustChangePassword: false },
    });
  });

  it("từ chối username, mật khẩu sai quy tắc và username đã tồn tại", async () => {
    await expect(createAdmin(db, { ...admin, username: "a@b.com" })).rejects.toThrow(/Username/);
    await expect(createAdmin(db, { ...admin, password: "ngan" })).rejects.toThrow(/Mật khẩu/);
    await createAdmin(db, admin);
    await expect(createAdmin(db, { ...admin, username: "BOSS" })).rejects.toThrow(/đã tồn tại/);
  });
});
