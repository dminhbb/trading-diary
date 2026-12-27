import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { DELETE as remove, PATCH as patch } from "@/app/api/feedback/[id]/route";
import { GET as list, POST as create } from "@/app/api/feedback/route";
import { getPool } from "@/lib/db";
import { createTestPool, DEFAULT_PASSWORD, insertUser, resetDatabase } from "../../../../test/db";

const db = createTestPool();
const ORIGIN = "http://localhost:3000";

function request(method: string, { body, cookie, origin = ORIGIN }: { body?: unknown; cookie?: string; origin?: string } = {}) {
  const headers = new Headers({ host: "localhost:3000", origin });
  if (cookie) headers.set("cookie", cookie);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`${ORIGIN}/api/feedback`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

const params = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });

async function cookieFor(username: string): Promise<string> {
  const body = { username, password: DEFAULT_PASSWORD, remember: false };
  const response = await loginRoute(request("POST", { body }));
  return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

let user: string;
let admin: string;

beforeEach(async () => {
  await resetDatabase(db);
  await insertUser(db, { username: "minh" });
  await insertUser(db, { username: "boss", role: "ADMIN" });
  [user, admin] = await Promise.all([cookieFor("minh"), cookieFor("boss")]);
});

afterAll(async () => {
  await db.end();
  await getPool().end();
});

async function createAsUser(content = "Xin thêm chế độ tối"): Promise<number> {
  const response = await create(request("POST", { cookie: user, body: { content } }));
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: number }).id;
}

const items = async () =>
  ((await (await list(request("GET", { cookie: admin }))).json()) as { items: { id: number; content: string; status: string }[] }).items;

describe("/api/feedback", () => {
  it("401 khi chưa đăng nhập", async () => {
    for (const response of [
      await list(request("GET")),
      await create(request("POST", { body: { content: "x" } })),
      await patch(request("PATCH", { body: {} }), params(1)),
      await remove(request("DELETE"), params(1)),
    ]) {
      expect(response.status).toBe(401);
    }
  });

  it("USER gửi được nhưng không xem, sửa, xoá được", async () => {
    const id = await createAsUser();

    expect((await list(request("GET", { cookie: user }))).status).toBe(403);
    expect((await patch(request("PATCH", { cookie: user, body: { status: "DONE" } }), params(id))).status).toBe(403);
    expect((await remove(request("DELETE", { cookie: user }), params(id))).status).toBe(403);
    expect(await items()).toMatchObject([{ id, status: "TO DO" }]);
  });

  it("ADMIN xem, sửa và xoá ý kiến của người khác", async () => {
    const id = await createAsUser();

    const patched = await patch(request("PATCH", { cookie: admin, body: { content: "Đã ghi nhận", status: "DONE" } }), params(id));
    expect(patched.status).toBe(200);
    expect(await items()).toMatchObject([{ id, content: "Đã ghi nhận", status: "DONE" }]);
    expect((await remove(request("DELETE", { cookie: admin }), params(id))).status).toBe(200);
    expect(await items()).toEqual([]);
  });

  it("không cho người gửi tự đặt trạng thái, chặn request khác nguồn", async () => {
    const forced = await create(request("POST", { cookie: user, body: { content: "x", status: "DONE" } }));
    const crossSite = await create(request("POST", { cookie: user, body: { content: "x" }, origin: "http://evil.test" }));

    expect([forced.status, crossSite.status]).toEqual([400, 403]);
    expect(await items()).toEqual([]);
  });
});
