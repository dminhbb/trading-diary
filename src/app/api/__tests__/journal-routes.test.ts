import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { DELETE as deleteItem, PATCH as patchItem } from "@/app/api/catalogs/[id]/route";
import { GET as getCatalogs, POST as postCatalog } from "@/app/api/catalogs/route";
import { POST as restore } from "@/app/api/journal/[id]/restore/route";
import { DELETE as trashOne, GET as getOne, PUT as putOne } from "@/app/api/journal/[id]/route";
import { GET as list, POST as create } from "@/app/api/journal/route";
import { DELETE as unshare } from "@/app/api/journal/shares/[id]/route";
import { GET as getShares, POST as share } from "@/app/api/journal/shares/route";
import { DELETE as emptyTrash, GET as getTrash } from "@/app/api/journal/trash/route";
import { getPool } from "@/lib/db";
import { createTestPool, DEFAULT_PASSWORD, insertUser, resetDatabase } from "../../../../test/db";
import { catalogId, sampleEntry } from "../../../../test/journal";

const db = createTestPool();
const ORIGIN = "http://localhost:3000";

interface Options {
  body?: unknown;
  cookie?: string;
  origin?: string;
}

function request(method: string, path: string, { body, cookie, origin = ORIGIN }: Options = {}) {
  const headers = new Headers({ host: "localhost:3000", origin });
  if (cookie) headers.set("cookie", cookie);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new Request(`${ORIGIN}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

async function cookieFor(username: string): Promise<string> {
  const body = { username, password: DEFAULT_PASSWORD, remember: false };
  const response = await loginRoute(request("POST", "/api/auth/login", { body }));
  return response.headers.get("set-cookie")?.split(";")[0] ?? "";
}

let lanId: number;
let minh: string;
let lan: string;
let boss: string;

beforeEach(async () => {
  await resetDatabase(db);
  await insertUser(db, { username: "minh" });
  lanId = await insertUser(db, { username: "lan" });
  await insertUser(db, { username: "boss", role: "ADMIN" });
  [minh, lan, boss] = await Promise.all([cookieFor("minh"), cookieFor("lan"), cookieFor("boss")]);
});

afterAll(async () => {
  await db.end();
  await getPool().end();
});

async function createAsMinh(): Promise<number> {
  const response = await create(request("POST", "/api/journal", { cookie: minh, body: await sampleEntry(db) }));
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: number }).id;
}

const rowsOf = async (response: Response) => ((await response.json()) as { entries: { id: number }[] }).entries;

describe("/api/journal", () => {
  it("401 khi chưa đăng nhập", async () => {
    for (const response of [
      await list(request("GET", "/api/journal")),
      await create(request("POST", "/api/journal", { body: {} })),
      await getOne(request("GET", "/x"), params(1)),
      await getTrash(request("GET", "/x")),
      await getShares(request("GET", "/x")),
      await getCatalogs(request("GET", "/x")),
    ]) {
      expect(response.status).toBe(401);
    }
  });

  it("thêm, xem, sửa, chuyển vào thùng rác, khôi phục, xoá thùng rác", async () => {
    const id = await createAsMinh();
    expect(await rowsOf(await list(request("GET", "/api/journal", { cookie: minh })))).toMatchObject([{ id }]);

    const body = await sampleEntry(db, { resultR: 2 });
    expect((await putOne(request("PUT", "/x", { cookie: minh, body }), params(id))).status).toBe(200);
    const detail = await getOne(request("GET", "/x", { cookie: minh }), params(id));
    await expect(detail.json()).resolves.toMatchObject({ entry: { id, resultR: 2, entryDate: "2026-09-17" } });

    expect((await trashOne(request("DELETE", "/x", { cookie: minh }), params(id))).status).toBe(200);
    expect(await rowsOf(await getTrash(request("GET", "/x", { cookie: minh })))).toMatchObject([{ id }]);
    expect((await restore(request("POST", "/x", { cookie: minh }), params(id))).status).toBe(200);

    await trashOne(request("DELETE", "/x", { cookie: minh }), params(id));
    const emptied = await emptyTrash(request("DELETE", "/x", { cookie: minh }));
    await expect(emptied.json()).resolves.toEqual({ deleted: 1 });
  });

  it("400 khi thiếu trường, sai kiểu hay có trường lạ; 403 khi origin lạ; 404 khi id sai", async () => {
    const input = await sampleEntry(db);
    const { scenario: _omitted, ...missing } = input;
    void _omitted;

    for (const body of [missing, { ...input, entryPrice: "100" }, { ...input, userId: lanId }]) {
      expect((await create(request("POST", "/api/journal", { cookie: minh, body }))).status).toBe(400);
    }
    const foreign = request("POST", "/api/journal", { cookie: minh, body: input, origin: "https://evil.example" });
    expect((await create(foreign)).status).toBe(403);
    expect((await getOne(request("GET", "/x", { cookie: minh }), params("abc"))).status).toBe(404);
  });

  it("chỉ xem được nhật ký người khác khi được chia sẻ, và chỉ xem", async () => {
    const id = await createAsMinh();
    const { rows } = await db.query<{ id: number }>("SELECT id FROM users WHERE username = 'minh'");
    const minhId = rows[0].id;
    const listShared = () => list(request("GET", `/api/journal?owner=${minhId}`, { cookie: lan }));

    expect((await listShared()).status).toBe(404);
    expect((await list(request("GET", "/api/journal?owner=abc", { cookie: lan }))).status).toBe(404);

    expect((await share(request("POST", "/x", { cookie: minh, body: { viewerId: lanId } }))).status).toBe(200);
    expect(await rowsOf(await listShared())).toMatchObject([{ id }]);
    const shares = await getShares(request("GET", "/x", { cookie: lan }));
    await expect(shares.json()).resolves.toMatchObject({ owners: [{ id: minhId, username: "minh" }], viewers: [] });

    const body = await sampleEntry(db);
    expect((await putOne(request("PUT", "/x", { cookie: lan, body }), params(id))).status).toBe(404);
    expect((await trashOne(request("DELETE", "/x", { cookie: lan }), params(id))).status).toBe(404);

    expect((await unshare(request("DELETE", "/x", { cookie: minh }), params(lanId))).status).toBe(200);
    expect((await listShared()).status).toBe(404);
  });

  it("chặn user đang bị bắt đổi mật khẩu", async () => {
    await db.query("UPDATE users SET must_change_password = true WHERE username = 'minh'");

    expect((await list(request("GET", "/api/journal", { cookie: minh }))).status).toBe(403);
  });
});

describe("/api/catalogs", () => {
  it("USER xem được nhưng không sửa được", async () => {
    const id = await catalogId(db, "symbol", "USOIL");
    const listed = await getCatalogs(request("GET", "/x", { cookie: minh }));
    const { items } = (await listed.json()) as { items: unknown[] };
    expect(items).toContainEqual({ id, catalog: "symbol", name: "USOIL", isActive: true });

    const body = { catalog: "symbol", name: "ETHUSD" };
    expect((await postCatalog(request("POST", "/x", { cookie: minh, body }))).status).toBe(403);
    expect((await patchItem(request("PATCH", "/x", { cookie: minh, body: { isActive: false } }), params(id))).status).toBe(403);
    expect((await deleteItem(request("DELETE", "/x", { cookie: minh }), params(id))).status).toBe(403);
  });

  it("ADMIN thêm, sửa, xoá; mục đang dùng thì 409", async () => {
    const body = { catalog: "symbol", name: "ETHUSD" };
    const created = await postCatalog(request("POST", "/x", { cookie: boss, body }));
    expect(created.status).toBe(201);
    const { item } = (await created.json()) as { item: { id: number } };

    const patched = await patchItem(request("PATCH", "/x", { cookie: boss, body: { name: "ETHUSDT" } }), params(item.id));
    await expect(patched.json()).resolves.toMatchObject({ item: { name: "ETHUSDT" } });
    expect((await deleteItem(request("DELETE", "/x", { cookie: boss }), params(item.id))).status).toBe(200);

    await createAsMinh();
    const used = await catalogId(db, "symbol", "BTCUSD");
    expect((await deleteItem(request("DELETE", "/x", { cookie: boss }), params(used))).status).toBe(409);
  });
});
