import bcrypt from "bcryptjs";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { changePassword, getUserByToken, login, logout } from "@/lib/auth/service";
import { createTestPool, DEFAULT_PASSWORD, insertUser, resetDatabase } from "../../../../test/db";

const db = createTestPool();
const HOUR_MS = 3_600_000;

const signIn = (username = "minh", password = DEFAULT_PASSWORD, remember = false) =>
  login(db, { username, password, remember });

async function hoursUntil(date: Date): Promise<number> {
  const { rows } = await db.query<{ now: Date }>("SELECT now() AS now");
  return (date.getTime() - rows[0].now.getTime()) / HOUR_MS;
}

beforeEach(async () => {
  await resetDatabase(db);
  await insertUser(db, { username: "minh", fullName: "Minh Nguyen" });
});

afterAll(async () => {
  await db.end();
});

describe("login", () => {
  const storedHash = async () =>
    (await db.query<{ password_hash: string }>("SELECT password_hash FROM users WHERE username = 'minh'")).rows[0]
      .password_hash;
  const useLegacyHash = async () =>
    db.query("UPDATE users SET password_hash = $1 WHERE username = 'minh'", [await bcrypt.hash(DEFAULT_PASSWORD, 4)]);

  it("đăng nhập bằng mật khẩu bcrypt cũ thì tự chuyển sang hash mới", async () => {
    await useLegacyHash();

    await expect(signIn()).resolves.toMatchObject({ user: { username: "minh" } });

    expect(await storedHash()).toMatch(/^scrypt\$/);
    await expect(signIn()).resolves.toMatchObject({ user: { username: "minh" } });
  });

  it("sai mật khẩu thì giữ nguyên hash cũ", async () => {
    await useLegacyHash();
    const before = await storedHash();

    await expect(signIn("minh", "sai-mat-khau")).rejects.toMatchObject({ code: "WRONG_PASSWORD" });

    expect(await storedHash()).toBe(before);
  });

  it("trả token và user, không lộ mật khẩu hash", async () => {
    const result = await signIn();

    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.user).toMatchObject({ username: "minh", fullName: "Minh Nguyen", role: "USER" });
    expect(JSON.stringify(result.user)).not.toMatch(/password_hash|passwordHash|\$2/);
  });

  it("chỉ lưu hash của token trong DB", async () => {
    const { token } = await signIn();
    const { rows } = await db.query<{ token_hash: string }>("SELECT token_hash FROM sessions");

    expect(rows).toHaveLength(1);
    expect(rows[0].token_hash).not.toBe(token);
  });

  it("không phân biệt hoa thường ở username", async () => {
    await expect(signIn("MINH")).resolves.toMatchObject({ user: { username: "minh" } });
  });

  it("giữ 2 giờ khi không ghi nhớ, 99 giờ khi ghi nhớ", async () => {
    expect(await hoursUntil((await signIn("minh", DEFAULT_PASSWORD, false)).expiresAt)).toBeCloseTo(2, 1);
    expect(await hoursUntil((await signIn("minh", DEFAULT_PASSWORD, true)).expiresAt)).toBeCloseTo(99, 1);
  });

  it("báo riêng sai username và sai mật khẩu", async () => {
    await expect(signIn("khongco")).rejects.toMatchObject({ code: "UNKNOWN_USERNAME", message: "Sai username." });
    await expect(signIn("minh", "sai-mat-khau")).rejects.toMatchObject({
      code: "WRONG_PASSWORD",
      message: "Sai mật khẩu.",
    });
  });

  it("từ chối user bị khoá (inactive)", async () => {
    await insertUser(db, { username: "nghi", isActive: false });

    await expect(signIn("nghi")).rejects.toMatchObject({ code: "INACTIVE" });
  });

  it("khoá tạm sau 5 lần sai, kể cả khi sau đó nhập đúng", async () => {
    for (let i = 0; i < 5; i++) await expect(signIn("minh", "sai")).rejects.toMatchObject({ code: "WRONG_PASSWORD" });

    await expect(signIn()).rejects.toMatchObject({ code: "LOCKED", status: 429 });
  });

  it("mở khoá khi hết thời gian và đếm lại từ đầu", async () => {
    for (let i = 0; i < 5; i++) await expect(signIn("minh", "sai")).rejects.toThrow();
    await db.query("UPDATE users SET locked_until = now() - interval '1 second'");

    await expect(signIn("minh", "sai")).rejects.toMatchObject({ code: "WRONG_PASSWORD" });
    await expect(signIn()).resolves.toBeDefined();
  });

  it("đăng nhập đúng thì xoá số lần sai", async () => {
    for (let i = 0; i < 4; i++) await expect(signIn("minh", "sai")).rejects.toThrow();
    await signIn();
    for (let i = 0; i < 4; i++) await expect(signIn("minh", "sai")).rejects.toThrow();

    await expect(signIn()).resolves.toBeDefined();
  });

  it("đoán song song cũng chỉ được thử 5 mật khẩu", async () => {
    const results = await Promise.allSettled(Array.from({ length: 10 }, () => signIn("minh", "sai")));
    const codes = results.map((r) => (r.status === "rejected" ? (r.reason as { code: string }).code : "OK"));

    expect(codes.filter((code) => code === "WRONG_PASSWORD")).toHaveLength(5);
    expect(codes.filter((code) => code === "LOCKED")).toHaveLength(5);
  });
});

describe("session", () => {
  it("đọc được user từ token", async () => {
    const { token } = await signIn();

    await expect(getUserByToken(db, token)).resolves.toMatchObject({ username: "minh" });
  });

  it("trả null với token lạ, token hết hạn, user bị khoá hoặc đã logout", async () => {
    await expect(getUserByToken(db, "token-la")).resolves.toBeNull();

    const expired = await signIn();
    await db.query("UPDATE sessions SET expires_at = now() - interval '1 second'");
    await expect(getUserByToken(db, expired.token)).resolves.toBeNull();

    const loggedOut = await signIn();
    await logout(db, loggedOut.token);
    await expect(getUserByToken(db, loggedOut.token)).resolves.toBeNull();

    const inactive = await signIn();
    await db.query("UPDATE users SET is_active = false");
    await expect(getUserByToken(db, inactive.token)).resolves.toBeNull();
  });
});

describe("changePassword", () => {
  const NEW_PASSWORD = "mat-khau-moi-1";

  async function change(currentPassword: string, newPassword: string) {
    const current = await signIn();
    const other = await signIn();
    const result = changePassword(db, {
      userId: current.user.id,
      token: current.token,
      currentPassword,
      newPassword,
    });
    return { current, other, result };
  }

  it("đổi mật khẩu, bỏ cờ bắt đổi, giữ session hiện tại và xoá session khác", async () => {
    await db.query("UPDATE users SET must_change_password = true");
    const { current, other, result } = await change(DEFAULT_PASSWORD, NEW_PASSWORD);
    await result;

    await expect(getUserByToken(db, current.token)).resolves.toMatchObject({ mustChangePassword: false });
    await expect(getUserByToken(db, other.token)).resolves.toBeNull();
    await expect(signIn("minh", NEW_PASSWORD)).resolves.toBeDefined();
  });

  it.each([
    ["sai mật khẩu hiện tại", "sai-mat-khau", NEW_PASSWORD, "WRONG_PASSWORD"],
    ["mật khẩu mới quá ngắn", DEFAULT_PASSWORD, "ngan", "INVALID_PASSWORD"],
    ["mật khẩu mới trùng mật khẩu cũ", DEFAULT_PASSWORD, DEFAULT_PASSWORD, "SAME_PASSWORD"],
  ])("từ chối khi %s", async (_name, currentPassword, newPassword, code) => {
    const { result } = await change(currentPassword, newPassword);

    await expect(result).rejects.toMatchObject({ code, status: 400 });
  });

  it("giới hạn số lần thử mật khẩu hiện tại", async () => {
    const current = await signIn();
    const attempt = () =>
      changePassword(db, {
        userId: current.user.id,
        token: current.token,
        currentPassword: "sai-mat-khau",
        newPassword: NEW_PASSWORD,
      });
    for (let i = 0; i < 5; i++) await expect(attempt()).rejects.toMatchObject({ code: "WRONG_PASSWORD" });

    await expect(attempt()).rejects.toMatchObject({ code: "LOCKED" });
  });
});
