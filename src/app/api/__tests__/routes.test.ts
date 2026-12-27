import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as changePasswordRoute } from "@/app/api/auth/change-password/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { GET as meRoute } from "@/app/api/auth/me/route";
import { POST as resetRoute } from "@/app/api/users/[id]/reset-password/route";
import { DELETE as deleteRoute, PATCH as patchRoute } from "@/app/api/users/[id]/route";
import { GET as listRoute, POST as createRoute } from "@/app/api/users/route";
import { getPool } from "@/lib/db";
import { createTestPool, DEFAULT_PASSWORD, insertUser, resetDatabase } from "../../../../test/db";

const db = createTestPool();
const ORIGIN = "http://localhost:3000";

interface RequestOptions {
  body?: unknown;
  cookie?: string;
  origin?: string;
  ip?: string;
}

function request(method: string, path: string, { body, cookie, origin = ORIGIN, ip }: RequestOptions = {}) {
  const headers = new Headers({ host: "localhost:3000", origin });
  if (cookie) headers.set("cookie", cookie);
  if (ip) headers.set("x-forwarded-for", ip);
  if (body !== undefined) headers.set("content-type", "application/json");
  const payload = typeof body === "string" || body === undefined ? body : JSON.stringify(body);
  return new Request(`${ORIGIN}${path}`, { method, headers, body: payload });
}

const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

function login(username: string, password = DEFAULT_PASSWORD, extra: { remember?: boolean; ip?: string } = {}) {
  const { remember = false, ip } = extra;
  return loginRoute(request("POST", "/api/auth/login", { body: { username, password, remember }, ip }));
}

async function cookieFor(username: string): Promise<string> {
  const response = await login(username);
  return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

let adminId: number;
let userId: number;

beforeEach(async () => {
  await resetDatabase(db);
  adminId = await insertUser(db, { username: "boss", role: "ADMIN" });
  userId = await insertUser(db, { username: "minh" });
});

afterAll(async () => {
  await db.end();
  await getPool().end();
});

describe("POST /api/auth/login", () => {
  it.each([
    [false, 7200],
    [true, 356400],
  ])("đặt cookie an toàn (remember=%s)", async (remember, maxAge) => {
    const response = await login("minh", DEFAULT_PASSWORD, { remember });

    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^td_session=[A-Za-z0-9_-]{43};/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=lax");
    expect(cookie).toContain(`Max-Age=${maxAge}`);
    await expect(response.json()).resolves.toMatchObject({ user: { username: "minh" } });
  });

  it("trả 401 kèm thông báo khi sai mật khẩu", async () => {
    const response = await login("minh", "sai-mat-khau");

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Sai mật khẩu.", code: "WRONG_PASSWORD" });
  });

  it.each(["khong phai json", { username: "minh" }, { username: 1, password: "x" }])(
    "trả 400 với body hỏng %j",
    async (body) => {
      const response = await loginRoute(request("POST", "/api/auth/login", { body }));

      expect(response.status).toBe(400);
    },
  );

  it("từ chối request từ origin khác", async () => {
    const response = await loginRoute(
      request("POST", "/api/auth/login", {
        body: { username: "minh", password: DEFAULT_PASSWORD },
        origin: "https://evil.example",
      }),
    );

    expect(response.status).toBe(403);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("chặn địa chỉ sai quá 20 lần, địa chỉ khác vẫn đăng nhập được", async () => {
    for (let i = 0; i < 20; i++) expect((await login(`khongco${i}`, "x", { ip: "10.0.0.9" })).status).toBe(401);

    expect((await login("minh", DEFAULT_PASSWORD, { ip: "10.0.0.9" })).status).toBe(429);
    expect((await login("minh", DEFAULT_PASSWORD, { ip: "10.0.0.10" })).status).toBe(200);
  });
});

describe("GET /api/auth/me và logout", () => {
  it("trả 401 khi chưa đăng nhập", async () => {
    const response = await meRoute(request("GET", "/api/auth/me"));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ authenticated: false, error: "Chưa đăng nhập." });
  });

  it("trả user đang đăng nhập, rồi 401 sau khi logout", async () => {
    const cookie = await cookieFor("minh");

    const signedIn = await meRoute(request("GET", "/api/auth/me", { cookie }));
    expect(signedIn.status).toBe(200);
    await expect(signedIn.json()).resolves.toMatchObject({ authenticated: true, user: { username: "minh" } });

    const out = await logoutRoute(request("POST", "/api/auth/logout", { cookie }));
    expect(out.headers.get("set-cookie")).toContain("td_session=;");
    expect((await meRoute(request("GET", "/api/auth/me", { cookie }))).status).toBe(401);
  });
});

describe("/api/users", () => {
  it("401 khi chưa đăng nhập, 403 với USER", async () => {
    expect((await listRoute(request("GET", "/api/users"))).status).toBe(401);

    const cookie = await cookieFor("minh");
    expect((await listRoute(request("GET", "/api/users", { cookie }))).status).toBe(403);
    expect((await deleteRoute(request("DELETE", "/x", { cookie }), params(adminId))).status).toBe(403);
    expect((await resetRoute(request("POST", "/x", { cookie }), params(adminId))).status).toBe(403);
  });

  it("chặn admin chưa đổi mật khẩu tạm", async () => {
    await db.query("UPDATE users SET must_change_password = true WHERE id = $1", [adminId]);
    const cookie = await cookieFor("boss");

    const response = await listRoute(request("GET", "/api/users", { cookie }));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({ code: "PASSWORD_CHANGE_REQUIRED" });
  });

  it("ADMIN xem, tìm, thêm, sửa, cấp lại mật khẩu và xoá", async () => {
    const cookie = await cookieFor("boss");

    const listed = await listRoute(request("GET", "/api/users?q=min", { cookie }));
    await expect(listed.json()).resolves.toMatchObject({ users: [{ username: "minh" }] });

    const created = await createRoute(
      request("POST", "/api/users", { cookie, body: { username: "lan", fullName: "Lan", role: "USER" } }),
    );
    expect(created.status).toBe(201);
    const { user, temporaryPassword } = (await created.json()) as { user: { id: number }; temporaryPassword: string };
    expect(temporaryPassword).toHaveLength(12);

    const patched = await patchRoute(request("PATCH", "/x", { cookie, body: { isActive: false } }), params(user.id));
    await expect(patched.json()).resolves.toMatchObject({ user: { isActive: false } });

    const reset = await resetRoute(request("POST", "/x", { cookie }), params(userId));
    await expect(reset.json()).resolves.toHaveProperty("temporaryPassword");

    expect((await deleteRoute(request("DELETE", "/x", { cookie }), params(user.id))).status).toBe(200);
  });

  it("trả 400 khi dữ liệu sai, 404 khi id sai, 403 khi origin lạ", async () => {
    const cookie = await cookieFor("boss");
    const body = { username: "lan", fullName: "Lan", role: "USER" };

    const badRole = await createRoute(request("POST", "/api/users", { cookie, body: { ...body, role: "ROOT" } }));
    expect(badRole.status).toBe(400);

    const unknownField = await patchRoute(
      request("PATCH", "/x", { cookie, body: { passwordHash: "x" } }),
      params(userId),
    );
    expect(unknownField.status).toBe(400);

    for (const id of ["abc", "99999999999"]) {
      expect((await deleteRoute(request("DELETE", "/x", { cookie }), params(id))).status).toBe(404);
    }

    const foreign = await createRoute(
      request("POST", "/api/users", { cookie, body, origin: "https://evil.example" }),
    );
    expect(foreign.status).toBe(403);
  });
});

describe("POST /api/auth/change-password", () => {
  it("đổi được khi đang bị bắt đổi mật khẩu", async () => {
    await db.query("UPDATE users SET must_change_password = true WHERE id = $1", [userId]);
    const cookie = await cookieFor("minh");

    const response = await changePasswordRoute(
      request("POST", "/api/auth/change-password", {
        cookie,
        body: { currentPassword: DEFAULT_PASSWORD, newPassword: "mat-khau-moi-1" },
      }),
    );

    expect(response.status).toBe(200);
    expect((await login("minh", "mat-khau-moi-1")).status).toBe(200);
  });

  it("trả 401 khi chưa đăng nhập", async () => {
    const response = await changePasswordRoute(
      request("POST", "/api/auth/change-password", { body: { currentPassword: "a", newPassword: "b" } }),
    );

    expect(response.status).toBe(401);
  });
});
