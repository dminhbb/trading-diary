import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import NotFound from "@/app/not-found";
import { CardsSkeleton } from "../Skeleton";
import { UndoNotice } from "../UndoNotice";

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("khung chờ", () => {
  it("có đủ số thẻ và dòng, đọc được là đang tải mà không hiện chữ", () => {
    const html = renderToStaticMarkup(createElement(CardsSkeleton, { cards: 3, rows: 4 }));

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-label="Đang tải"');
    expect(count(html, "data-skeleton-card")).toBe(3);
    expect(count(html, "data-skeleton-row")).toBe(12);
    expect(html.replace(/<[^>]*>/g, "")).toBe("");
  });
});

describe("trang 404", () => {
  it("nói rõ không tìm thấy và có đường về trang chủ", () => {
    const html = renderToStaticMarkup(createElement(NotFound));

    expect(html).toContain("404");
    expect(html).toContain("Không tìm thấy trang");
    expect(html).toMatch(/<a [^>]*href="\/"[^>]*>.*Về trang chủ<\/a>/);
  });
});

describe("thông báo hoàn tác", () => {
  const actions = { onUndo: () => {}, onClose: () => {} };

  it("hiện nội dung cùng nút Hoàn tác và nút đóng", () => {
    const html = renderToStaticMarkup(createElement(UndoNotice, { ...actions, message: "Đã chuyển vào Thùng rác." }));

    expect(html).toContain('role="status"');
    expect(html).toContain("Đã chuyển vào Thùng rác.");
    expect(html).toContain("Hoàn tác");
    expect(html).toContain('aria-label="Đóng thông báo"');
  });

  it("không có gì để hoàn tác thì chỉ còn vùng thông báo rỗng", () => {
    const html = renderToStaticMarkup(createElement(UndoNotice, { ...actions, message: null }));

    // Vùng này phải có sẵn để trình đọc màn hình đọc được thông báo khi nó xuất hiện.
    expect(html).toBe('<div role="status"></div>');
  });
});
