import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { GET as getOne, PUT as putOne } from "@/app/api/scorecards/[id]/route";
import { GET as list, POST as create } from "@/app/api/scorecards/route";
import { DELETE as unshare } from "@/app/api/scorecards/shares/[id]/route";
import { GET as getShares, POST as share } from "@/app/api/scorecards/shares/route";
import { getPool } from "@/lib/db";
import { createTestPool, DEFAULT_PASSWORD, insertUser, resetDatabase } from "../../../../test/db";
import { sampleSheet } from "../../../../test/scorecard";

const db = createTestPool();
const ORIGIN = "http://localhost:3000";

function request(method: string, path: string, { body, cookie, origin = ORIGIN }: Record<string, unknown> = {}) {
  const headers = new Headers({ host: "localhost:3000", origin: String(origin) });
  if (cookie) headers.set("cookie", String(cookie));
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`${ORIGIN}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

async function cookieFor(username: string): Promise<string> {
  const body = { username, password: DEFAULT_PASSWORD, remember: false };
  const response = await loginRoute(request("POST", "/api/auth/login", { body }));
  return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

let minhId: number;
let lanId: number;
let minh: string;
let lan: string;

beforeEach(async () => {
  await resetDatabase(db);
  minhId = await insertUser(db, { username: "minh" });
  lanId = await insertUser(db, { username: "lan" });
  [minh, lan] = await Promise.all([cookieFor("minh"), cookieFor("lan")]);
});

afterAll(async () => {
  await db.end();
  await getPool().end();
});

async function createAsMinh(): Promise<number> {
  const response = await create(request("POST", "/api/scorecards", { cookie: minh, body: sampleSheet() }));
  expect(response.status).toBe(201);
  const created = (await response.json()) as { id: number; code: string };
  expect(created.code).toMatch(/^[A-Z0-9]{5}$/);
  return created.id;
}

describe("/api/scorecards", () => {
  it("chưa đăng nhập bị 401", async () => {
    for (const response of [
      await list(request("GET", "/api/scorecards")),
      await create(request("POST", "/api/scorecards", { body: sampleSheet() })),
      await getShares(request("GET", "/api/scorecards/shares")),
    ]) {
      expect(response.status).toBe(401);
    }
  });

  it("chặn request từ trang khác và dữ liệu lạ", async () => {
    const foreign = await create(
      request("POST", "/api/scorecards", { cookie: minh, body: sampleSheet(), origin: "http://evil.example" }),
    );
    expect(foreign.status).toBe(403);
    const extra = await create(request("POST", "/api/scorecards", { cookie: minh, body: { ...sampleSheet(), code: "X" } }));
    expect(extra.status).toBe(400);
  });

  it("tạo, đọc, sửa, liệt kê", async () => {
    const id = await createAsMinh();
    const put = await putOne(
      request("PUT", `/api/scorecards/${id}`, { cookie: minh, body: sampleSheet({ symbol: "GOLD" }) }),
      params(id),
    );
    expect(put.status).toBe(200);
    const one = await getOne(request("GET", `/api/scorecards/${id}`, { cookie: minh }), params(id));
    expect(await one.json()).toMatchObject({ sheet: { id, symbol: "GOLD", ownerId: minhId } });
    const all = await list(request("GET", "/api/scorecards", { cookie: minh }));
    expect(await all.json()).toMatchObject({ sheets: [{ id, totals: { kb1: 8, kb2: 5 } }] });
  });

  it("chia sẻ cho xem, thu hồi thì 404", async () => {
    const id = await createAsMinh();
    const read = () => getOne(request("GET", `/api/scorecards/${id}`, { cookie: lan }), params(id));
    const theirs = () => list(request("GET", `/api/scorecards?owner=${minhId}`, { cookie: lan }));
    expect([(await read()).status, (await theirs()).status]).toEqual([404, 404]);

    await share(request("POST", "/api/scorecards/shares", { cookie: minh, body: { viewerId: lanId } }));
    expect([(await read()).status, (await theirs()).status]).toEqual([200, 200]);
    const state = await getShares(request("GET", "/api/scorecards/shares", { cookie: lan }));
    expect(await state.json()).toMatchObject({ owners: [{ username: "minh" }], viewers: [] });
    const write = await putOne(request("PUT", `/api/scorecards/${id}`, { cookie: lan, body: sampleSheet() }), params(id));
    expect(write.status).toBe(404);

    await unshare(request("DELETE", `/api/scorecards/shares/${lanId}`, { cookie: minh }), params(lanId));
    expect((await read()).status).toBe(404);
  });
});
