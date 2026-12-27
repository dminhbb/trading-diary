import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { updateCatalogItem } from "@/lib/journal/catalog-service";
import {
  addShare,
  createEntry,
  emptyTrash,
  getEntry,
  listEntries,
  listSharedOwners,
  listShares,
  listTrash,
  removeShare,
  restoreEntry,
  trashEntry,
  updateEntry,
} from "@/lib/journal/service";
import { createTestPool, insertUser, resetDatabase } from "../../../../test/db";
import { catalogId, sampleEntry } from "../../../../test/journal";

const db = createTestPool();
let minh: number;
let lan: number;

beforeEach(async () => {
  await resetDatabase(db);
  minh = await insertUser(db, { username: "minh", fullName: "Minh" });
  lan = await insertUser(db, { username: "lan", fullName: "Lan", role: "ADMIN" });
});
afterAll(() => db.end());

const create = async (owner = minh, overrides = {}) => (await createEntry(db, owner, await sampleEntry(db, overrides))).id;
const notFound = { code: "NOT_FOUND", status: 404 };

describe("thêm, xem, sửa", () => {
  it("lưu đủ mọi trường và đọc lại đúng kiểu", async () => {
    const input = await sampleEntry(db, { entryPrice: 1.08567, resultR: -1.5, lesson: "Chờ xác nhận." });

    const { id } = await createEntry(db, minh, input);

    await expect(getEntry(db, minh, id)).resolves.toMatchObject({ ...input, id, ownerId: minh });
  });

  it("chuỗi chỉ có khoảng trắng thành trống", async () => {
    const id = await create(minh, { confirmation: "   " });

    expect((await getEntry(db, minh, id)).confirmation).toBeNull();
  });

  it("danh sách mới nhất trước, có tên mã, hướng và tiêu đề rút gọn một dòng", async () => {
    await create(minh, { entryDate: "2026-09-01", scenario: null });
    await create(minh, { entryDate: "2026-09-20", scenario: `Dòng một\ndòng hai ${"x".repeat(200)}` });

    const rows = await listEntries(db, minh);

    expect(rows.map((row) => row.entryDate)).toEqual(["2026-09-20", "2026-09-01"]);
    expect(rows[0]).toMatchObject({ symbol: "BTCUSD", direction: "Mua" });
    expect(rows[0].title).toMatch(/^Dòng một dòng hai x+…$/);
    expect(rows[0].title?.length).toBeLessThanOrEqual(101);
    expect(rows[1].title).toBeNull();
  });

  it("sửa thay toàn bộ giá trị", async () => {
    const id = await create();

    await updateEntry(db, minh, id, await sampleEntry(db, { resultR: 2, scenario: null }));

    await expect(getEntry(db, minh, id)).resolves.toMatchObject({ resultR: 2, scenario: null });
  });

  it.each([
    ["ngày sai", { entryDate: "2026-02-30" }],
    ["rủi ro quá 5%", { riskPercent: 5.1 }],
    ["R ngoài −20…20", { resultR: 21 }],
    ["giá âm", { entryPrice: -1 }],
    ["đoạn văn quá dài", { lesson: "a".repeat(5001) }],
  ])("từ chối %s", async (_name, overrides) => {
    await expect(create(minh, overrides)).rejects.toMatchObject({ code: "INVALID_ENTRY", status: 400 });
  });

  it("từ chối mục thuộc danh mục khác", async () => {
    await expect(create(minh, { symbolId: await catalogId(db, "direction", "Mua") })).rejects.toMatchObject({
      code: "INVALID_ENTRY",
    });
  });

  it("mục đã ngừng dùng không chọn mới được nhưng dòng cũ vẫn lưu lại được", async () => {
    const id = await create();
    const btc = await catalogId(db, "symbol", "BTCUSD");
    await updateCatalogItem(db, btc, { isActive: false });

    await expect(create()).rejects.toMatchObject({ code: "INVALID_ENTRY" });
    await expect(updateEntry(db, minh, id, await sampleEntry(db))).resolves.toBeUndefined();
  });
});

describe("thùng rác", () => {
  it("xoá chỉ chuyển vào thùng rác, khôi phục lại được", async () => {
    const id = await create();

    await trashEntry(db, minh, id);
    expect(await listEntries(db, minh)).toEqual([]);
    await expect(getEntry(db, minh, id)).rejects.toMatchObject(notFound);
    await expect(updateEntry(db, minh, id, await sampleEntry(db))).rejects.toMatchObject(notFound);
    expect((await listTrash(db, minh)).map((row) => row.id)).toEqual([id]);

    await restoreEntry(db, minh, id);
    expect((await listEntries(db, minh)).map((row) => row.id)).toEqual([id]);
    expect(await listTrash(db, minh)).toEqual([]);
  });

  it("Xoá thùng rác chỉ xoá hẳn các dòng trong thùng rác của mình", async () => {
    const kept = await create();
    await trashEntry(db, minh, await create());
    const others = await create(lan);
    await trashEntry(db, lan, others);

    await expect(emptyTrash(db, minh)).resolves.toBe(1);

    const { rows } = await db.query<{ id: number }>("SELECT id FROM journal_entries ORDER BY id");
    expect(rows.map((row) => row.id)).toEqual([kept, others]);
  });
});

describe("quyền và chia sẻ", () => {
  it("người khác (kể cả ADMIN) không thấy, không sửa, không xoá được", async () => {
    const id = await create(minh);

    await expect(getEntry(db, lan, id)).rejects.toMatchObject(notFound);
    await expect(listEntries(db, lan, minh)).rejects.toMatchObject(notFound);
    await expect(updateEntry(db, lan, id, await sampleEntry(db))).rejects.toMatchObject(notFound);
    await expect(trashEntry(db, lan, id)).rejects.toMatchObject(notFound);
    expect(await listEntries(db, lan)).toEqual([]);
  });

  it("được chia sẻ thì xem được toàn bộ nhưng vẫn không sửa, xoá; thu hồi thì hết xem", async () => {
    const id = await create(minh);
    await trashEntry(db, minh, await create(minh));

    await addShare(db, minh, lan);
    await addShare(db, minh, lan); // chia sẻ lại không lỗi

    await expect(listSharedOwners(db, lan)).resolves.toEqual([{ id: minh, username: "minh" }]);
    expect((await listEntries(db, lan, minh)).map((row) => row.id)).toEqual([id]);
    await expect(getEntry(db, lan, id)).resolves.toMatchObject({ ownerId: minh });
    await expect(updateEntry(db, lan, id, await sampleEntry(db))).rejects.toMatchObject(notFound);
    await expect(trashEntry(db, lan, id)).rejects.toMatchObject(notFound);
    expect(await listTrash(db, lan)).toEqual([]);
    // Chia sẻ một chiều.
    await expect(listEntries(db, minh, lan)).rejects.toMatchObject(notFound);

    await removeShare(db, minh, lan);
    await expect(getEntry(db, lan, id)).rejects.toMatchObject(notFound);
    await expect(listSharedOwners(db, lan)).resolves.toEqual([]);
  });

  it("danh sách chia sẻ gồm người đang được xem và các user đang hoạt động khác", async () => {
    await insertUser(db, { username: "nghi", isActive: false });
    await addShare(db, minh, lan);

    const shares = await listShares(db, minh);

    expect(shares.viewers).toEqual([{ id: lan, username: "lan", fullName: "Lan" }]);
    expect(shares.users.map((user) => user.username)).toEqual(["lan"]);
  });

  it("không chia sẻ cho chính mình, user không tồn tại hay đang bị khoá", async () => {
    const locked = await insertUser(db, { username: "nghi", isActive: false });

    for (const viewer of [minh, 999999, locked]) {
      await expect(addShare(db, minh, viewer)).rejects.toMatchObject({ code: "INVALID_VIEWER" });
    }
  });

  it("xoá hẳn user thì nhật ký và chia sẻ của user đó mất theo", async () => {
    await create(minh);
    await addShare(db, minh, lan);

    await db.query("DELETE FROM users WHERE id = $1", [minh]);

    const { rows } = await db.query<{ n: number }>(
      "SELECT (SELECT count(*) FROM journal_entries)::int + (SELECT count(*) FROM journal_shares)::int AS n",
    );
    expect(rows[0].n).toBe(0);
  });
});
