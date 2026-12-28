import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  addShare,
  createSheet,
  generateCode,
  getSheet,
  listShares,
  listSharedOwners,
  listSheets,
  removeShare,
  updateSheet,
} from "@/lib/scorecard/service";
import { createTestPool, insertUser, resetDatabase } from "../../../../test/db";
import { sampleSheet } from "../../../../test/scorecard";

const db = createTestPool();
let minh: number;
let lan: number;

beforeEach(async () => {
  await resetDatabase(db);
  minh = await insertUser(db, { username: "minh" });
  lan = await insertUser(db, { username: "lan" });
});

afterAll(() => db.end());

describe("mã đợt chấm", () => {
  it("5 ký tự chữ hoa và số", () => {
    const codes = Array.from({ length: 200 }, generateCode);
    expect(codes.every((code) => /^[A-Z0-9]{5}$/.test(code))).toBe(true);
    expect(new Set(codes).size).toBeGreaterThan(190);
  });

  it("trùng thì sinh mã khác", async () => {
    const codes = ["AAAAA", "AAAAA", "BBBBB"];
    const next = () => codes.shift()!;
    expect((await createSheet(db, minh, sampleSheet(), next)).code).toBe("AAAAA");
    expect((await createSheet(db, lan, sampleSheet(), next)).code).toBe("BBBBB");
  });
});

describe("lưu và đọc", () => {
  it("lưu đủ dữ liệu và trả lại đúng", async () => {
    const { id, code } = await createSheet(db, minh, sampleSheet());
    const sheet = await getSheet(db, minh, id);
    expect(sheet).toMatchObject({ ...sampleSheet(), id, code, ownerId: minh });
    expect(Date.parse(sheet.createdAt)).not.toBeNaN();
  });

  it("danh sách có ngày, mã, tổng điểm; mới nhất trước", async () => {
    await createSheet(db, minh, sampleSheet({ entryDate: "2026-10-01" }));
    const newer = await createSheet(db, minh, sampleSheet({ entryDate: "2026-10-27", symbol: "BTCUSD" }));
    const rows = await listSheets(db, minh);
    expect(rows.map((item) => item.entryDate)).toEqual(["2026-10-27", "2026-10-01"]);
    expect(rows[0]).toMatchObject({ id: newer.id, code: newer.code, symbol: "BTCUSD", totals: { kb1: 8, kb2: 5 } });
  });

  it("sửa giữ nguyên mã", async () => {
    const { id, code } = await createSheet(db, minh, sampleSheet());
    await updateSheet(db, minh, id, sampleSheet({ symbol: "  GOLD " }));
    expect(await getSheet(db, minh, id)).toMatchObject({ code, symbol: "GOLD" });
  });

  it.each([
    ["mã giao dịch trống", sampleSheet({ symbol: "  " })],
    ["ngày sai", sampleSheet({ entryDate: "2026-02-30" })],
    ["mục không có trong dropdown", sampleSheet({ kb1: { ...sampleSheet().kb1, trend: "Khác" } })],
    ["điểm 0 ở ô KB1 chỉ có 1-3", sampleSheet({ kb1: { ...sampleSheet().kb1, rangeScore: "0" } })],
    ["chữ quá dài", sampleSheet({ kb2: { ...sampleSheet().kb2, plan: "a".repeat(501) } })],
  ])("từ chối %s", async (_, input) => {
    await expect(createSheet(db, minh, input)).rejects.toMatchObject({ code: "INVALID_SHEET", status: 400 });
  });
});

describe("quyền và chia sẻ", () => {
  it("người khác không xem, không sửa được khi chưa chia sẻ", async () => {
    const { id } = await createSheet(db, minh, sampleSheet());
    expect(await listSheets(db, lan)).toEqual([]);
    for (const attempt of [getSheet(db, lan, id), listSheets(db, lan, minh), updateSheet(db, lan, id, sampleSheet())]) {
      await expect(attempt).rejects.toMatchObject({ code: "NOT_FOUND" });
    }
  });

  it("được chia sẻ thì xem được nhưng không sửa; thu hồi thì mất", async () => {
    const { id } = await createSheet(db, minh, sampleSheet());
    await addShare(db, minh, lan);
    expect(await listSharedOwners(db, lan)).toEqual([{ id: minh, username: "minh" }]);
    expect((await listShares(db, minh)).viewers.map((user) => user.username)).toEqual(["lan"]);
    expect(await listSheets(db, lan, minh)).toHaveLength(1);
    expect((await getSheet(db, lan, id)).ownerId).toBe(minh);
    await expect(updateSheet(db, lan, id, sampleSheet())).rejects.toMatchObject({ code: "NOT_FOUND" });

    await removeShare(db, minh, lan);
    await expect(getSheet(db, lan, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
