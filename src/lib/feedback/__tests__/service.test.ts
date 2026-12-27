import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createFeedback, deleteFeedback, listFeedback, updateFeedback } from "@/lib/feedback/service";
import { createTestPool, resetDatabase } from "../../../../test/db";

const db = createTestPool();

beforeEach(() => resetDatabase(db));
afterAll(() => db.end());

const only = async () => (await listFeedback(db))[0];

describe("gửi ý kiến", () => {
  it("bỏ khoảng trắng hai đầu, mặc định TO DO và ghi ngày gửi", async () => {
    const { id } = await createFeedback(db, "  Thêm biểu đồ thống kê.\r\nCảm ơn  ");

    const item = await only();
    expect(item).toMatchObject({ id, content: "Thêm biểu đồ thống kê.\nCảm ơn", status: "TO DO" });
    expect(Date.now() - new Date(item.createdAt).getTime()).toBeLessThan(60_000);
  });

  it("mới nhất đứng trước", async () => {
    await createFeedback(db, "cũ");
    await createFeedback(db, "mới");

    expect((await listFeedback(db)).map((item) => item.content)).toEqual(["mới", "cũ"]);
  });

  it("nhận đúng 1000 ký tự, từ chối rỗng và 1001", async () => {
    await createFeedback(db, "a".repeat(1000));
    for (const content of ["", "   \n ", "a".repeat(1001)]) {
      await expect(createFeedback(db, content)).rejects.toMatchObject({ code: "INVALID_CONTENT", status: 400 });
    }
    expect(await listFeedback(db)).toHaveLength(1);
  });
});

describe("sửa và xoá ý kiến", () => {
  it("đổi riêng trạng thái hoặc riêng nội dung", async () => {
    const { id } = await createFeedback(db, "ban đầu");

    expect(await updateFeedback(db, id, { status: "IN PROGRESS" })).toMatchObject({
      content: "ban đầu",
      status: "IN PROGRESS",
    });
    expect(await updateFeedback(db, id, { content: " đã sửa " })).toMatchObject({
      content: "đã sửa",
      status: "IN PROGRESS",
    });
  });

  it("từ chối trạng thái lạ và nội dung sai, giữ nguyên dữ liệu", async () => {
    const { id } = await createFeedback(db, "giữ nguyên");

    await expect(updateFeedback(db, id, { status: "XONG" })).rejects.toMatchObject({ code: "INVALID_STATUS" });
    await expect(updateFeedback(db, id, { content: " " })).rejects.toMatchObject({ code: "INVALID_CONTENT" });
    expect(await only()).toMatchObject({ content: "giữ nguyên", status: "TO DO" });
  });

  it("xoá hẳn; id không có thì 404", async () => {
    const { id } = await createFeedback(db, "sẽ xoá");

    await deleteFeedback(db, id);

    expect(await listFeedback(db)).toEqual([]);
    await expect(deleteFeedback(db, id)).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
    await expect(updateFeedback(db, id, { status: "DONE" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
