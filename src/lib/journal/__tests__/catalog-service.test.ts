import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createCatalogItem, deleteCatalogItem, listCatalogItems, updateCatalogItem } from "@/lib/journal/catalog-service";
import { createEntry } from "@/lib/journal/service";
import { createTestPool, insertUser, resetDatabase } from "../../../../test/db";
import { catalogId, sampleEntry } from "../../../../test/journal";

const db = createTestPool();
beforeEach(() => resetDatabase(db));
afterAll(() => db.end());

const names = async (catalog: string) =>
  (await listCatalogItems(db)).filter((item) => item.catalog === catalog).map((item) => item.name);

describe("danh mục đã seed", () => {
  it.each([
    ["symbol", "XAUUSD,BTCUSD,USOIL,EURUSD,GBPUSD,USDJPY,VNINDEX,Khác"],
    ["timeframe", "H1,H4,D,W"],
    ["direction", "Mua,Bán,Quan sát"],
    ["setup", "Theo xu hướng,Hồi về vùng giá,Breakout,Đảo chiều,Elliott Wave,Khác"],
    ["trend", "Tăng,Giảm,Đi ngang,Chưa rõ"],
    ["price_position", "Hỗ trợ,Kháng cự,Trong vùng,Biên trên,Biên dưới,Phá vỡ,Không rõ"],
    ["plan_adherence", "Có,Một phần,Không"],
    ["decision_quality", "Tốt,Đạt,Cần cải thiện,Kém"],
    ["mistake_group", "Không có lỗi,Phân tích,Chiến lược,Quản trị vốn,Tâm lý / thực thi"],
    ["emotion", "Bình tĩnh,Tự tin,Lo sợ,FOMO,Tham lam,Nóng vội,Trả thù,Do dự"],
  ])("%s đúng danh sách và thứ tự trong Excel", async (catalog, list) => {
    expect(await names(catalog)).toEqual(list.split(","));
  });
});

describe("quản lý danh mục", () => {
  it("thêm vào cuối danh sách, bỏ khoảng trắng thừa", async () => {
    await createCatalogItem(db, "timeframe", "  M15 ");

    expect(await names("timeframe")).toEqual(["H1", "H4", "D", "W", "M15"]);
  });

  it("không cho trùng tên trong cùng danh mục (không phân biệt hoa thường)", async () => {
    await expect(createCatalogItem(db, "symbol", "btcusd")).rejects.toMatchObject({ code: "DUPLICATE_ITEM", status: 409 });
  });

  it.each(["", "   ", "a".repeat(101)])("từ chối tên %j", async (name) => {
    await expect(createCatalogItem(db, "symbol", name)).rejects.toMatchObject({ code: "INVALID_NAME" });
  });

  it("từ chối danh mục không tồn tại", async () => {
    await expect(createCatalogItem(db, "khong-co", "X")).rejects.toMatchObject({ code: "UNKNOWN_CATALOG" });
  });

  it("đổi tên và ngừng dùng", async () => {
    const id = await catalogId(db, "symbol", "USOIL");

    const item = await updateCatalogItem(db, id, { name: "WTI", isActive: false });

    expect(item).toMatchObject({ name: "WTI", isActive: false, catalog: "symbol" });
  });

  it("xoá được mục chưa dùng; mục đang được nhật ký dùng thì báo 409", async () => {
    const userId = await insertUser(db, { username: "minh" });
    await createEntry(db, userId, await sampleEntry(db));

    await expect(deleteCatalogItem(db, await catalogId(db, "symbol", "BTCUSD"))).rejects.toMatchObject({
      code: "ITEM_IN_USE",
      status: 409,
    });
    await deleteCatalogItem(db, await catalogId(db, "symbol", "XAUUSD"));
    expect(await names("symbol")).not.toContain("XAUUSD");
    await expect(deleteCatalogItem(db, 999999)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
