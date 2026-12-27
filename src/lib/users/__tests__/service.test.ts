import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getUserByToken, login } from "@/lib/auth/service";
import { createUser, deleteUser, listUsers, resetPassword, updateUser } from "@/lib/users/service";
import { createTestPool, DEFAULT_PASSWORD, insertUser, resetDatabase } from "../../../../test/db";

const db = createTestPool();
let adminId: number;

beforeEach(async () => {
  await resetDatabase(db);
  adminId = await insertUser(db, { username: "boss", role: "ADMIN", fullName: "Quan Tri" });
});

afterAll(async () => {
  await db.end();
});

const signIn = (username: string, password = DEFAULT_PASSWORD) =>
  login(db, { username, password, remember: false });

const newUser = { username: "minh01", fullName: "Minh Nguyen", role: "USER" } as const;

describe("createUser", () => {
  it("tạo user active với mật khẩu tạm và bắt đổi mật khẩu", async () => {
    const { user, temporaryPassword } = await createUser(db, newUser);

    expect(user).toMatchObject({ ...newUser, isActive: true, mustChangePassword: true });
    await expect(signIn("minh01", temporaryPassword)).resolves.toBeDefined();
  });

  it.each([
    [{ ...newUser, username: "minh.nd" }, "INVALID_USERNAME"],
    [{ ...newUser, username: "a@b.com" }, "INVALID_USERNAME"],
    [{ ...newUser, fullName: "   " }, "INVALID_FULL_NAME"],
    [{ ...newUser, fullName: "a".repeat(101) }, "INVALID_FULL_NAME"],
  ])("từ chối dữ liệu sai %j", async (input, code) => {
    await expect(createUser(db, input)).rejects.toMatchObject({ code, status: 400 });
  });

  it("từ chối username trùng, không phân biệt hoa thường", async () => {
    await expect(createUser(db, { ...newUser, username: "BOSS" })).rejects.toMatchObject({
      code: "USERNAME_TAKEN",
      status: 409,
    });
  });
});

describe("listUsers", () => {
  beforeEach(async () => {
    await insertUser(db, { username: "anh", fullName: "Trần Văn An" });
    await insertUser(db, { username: "binh", fullName: "Lê Bình 100%" });
  });

  it("sắp theo username", async () => {
    expect((await listUsers(db)).map((u) => u.username)).toEqual(["anh", "binh", "boss"]);
  });

  it("tìm theo username hoặc họ tên, không phân biệt hoa thường", async () => {
    expect((await listUsers(db, "BIN")).map((u) => u.username)).toEqual(["binh"]);
    expect((await listUsers(db, "văn an")).map((u) => u.username)).toEqual(["anh"]);
  });

  it("coi % và _ là ký tự thường", async () => {
    expect((await listUsers(db, "%")).map((u) => u.username)).toEqual(["binh"]);
    expect(await listUsers(db, "_")).toEqual([]);
  });
});

describe("updateUser", () => {
  it("sửa username, họ tên và role", async () => {
    const id = await insertUser(db, { username: "minh" });

    const user = await updateUser(db, adminId, id, { username: "minh2", fullName: " Minh ", role: "ADMIN" });

    expect(user).toMatchObject({ username: "minh2", fullName: "Minh", role: "ADMIN", isActive: true });
  });

  it("khoá user thì xoá session của user đó", async () => {
    const id = await insertUser(db, { username: "minh" });
    const session = await signIn("minh");

    await updateUser(db, adminId, id, { isActive: false });
    await updateUser(db, adminId, id, { isActive: true });

    await expect(getUserByToken(db, session.token)).resolves.toBeNull();
  });

  it("mở khoá user thì xoá luôn khoá tạm do sai mật khẩu", async () => {
    const id = await insertUser(db, { username: "minh" });
    for (let i = 0; i < 5; i++) await expect(signIn("minh", "sai")).rejects.toThrow();

    await updateUser(db, adminId, id, { isActive: true });

    await expect(signIn("minh")).resolves.toBeDefined();
  });

  it.each([{ role: "USER" } as const, { isActive: false }])("admin không tự áp dụng %j", async (patch) => {
    await expect(updateUser(db, adminId, adminId, patch)).rejects.toMatchObject({ code: "SELF_FORBIDDEN" });
  });

  it("admin vẫn sửa được họ tên của mình", async () => {
    await expect(updateUser(db, adminId, adminId, { fullName: "Tên mới" })).resolves.toMatchObject({
      fullName: "Tên mới",
    });
  });

  it("báo lỗi khi không tìm thấy hoặc trùng username", async () => {
    const id = await insertUser(db, { username: "minh" });

    await expect(updateUser(db, adminId, 999, { fullName: "x" })).rejects.toMatchObject({ status: 404 });
    await expect(updateUser(db, adminId, id, { username: "Boss" })).rejects.toMatchObject({ code: "USERNAME_TAKEN" });
    await expect(updateUser(db, adminId, id, { username: "a b" })).rejects.toMatchObject({ code: "INVALID_USERNAME" });
  });

  it("hai admin hạ role nhau cùng lúc thì vẫn còn một admin", async () => {
    const otherId = await insertUser(db, { username: "boss2", role: "ADMIN" });

    const results = await Promise.allSettled([
      updateUser(db, adminId, otherId, { role: "USER" }),
      updateUser(db, otherId, adminId, { role: "USER" }),
    ]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await listUsers(db)).filter((u) => u.role === "ADMIN")).toHaveLength(1);
  });
});

describe("deleteUser", () => {
  it("xoá hẳn user cùng session", async () => {
    const id = await insertUser(db, { username: "minh" });
    const session = await signIn("minh");

    await deleteUser(db, adminId, id);

    expect((await listUsers(db)).map((u) => u.username)).toEqual(["boss"]);
    await expect(getUserByToken(db, session.token)).resolves.toBeNull();
  });

  it("admin không tự xoá mình; user không tồn tại trả 404", async () => {
    await expect(deleteUser(db, adminId, adminId)).rejects.toMatchObject({ code: "SELF_FORBIDDEN" });
    await expect(deleteUser(db, adminId, 999)).rejects.toMatchObject({ status: 404 });
  });
});

describe("resetPassword", () => {
  it("đặt mật khẩu tạm, bắt đổi, xoá session và ghi audit log", async () => {
    const id = await insertUser(db, { username: "minh" });
    const session = await signIn("minh");

    const { temporaryPassword } = await resetPassword(db, adminId, id);

    await expect(getUserByToken(db, session.token)).resolves.toBeNull();
    await expect(signIn("minh")).rejects.toMatchObject({ code: "WRONG_PASSWORD" });
    await expect(signIn("minh", temporaryPassword)).resolves.toMatchObject({ user: { mustChangePassword: true } });
    const { rows } = await db.query("SELECT action, actor_id, target_id, target_username FROM audit_logs");
    expect(rows).toEqual([{ action: "RESET_PASSWORD", actor_id: adminId, target_id: id, target_username: "minh" }]);
  });

  it("admin không tự cấp lại mật khẩu cho mình", async () => {
    await expect(resetPassword(db, adminId, adminId)).rejects.toMatchObject({ code: "SELF_FORBIDDEN" });
  });

  it("người không còn là admin thì không thao tác được", async () => {
    const userId = await insertUser(db, { username: "minh" });

    await expect(resetPassword(db, userId, adminId)).rejects.toMatchObject({ code: "FORBIDDEN", status: 403 });
  });
});
