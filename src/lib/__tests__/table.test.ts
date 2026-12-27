import { describe, expect, it } from "vitest";
import { paginate, sortRows } from "@/lib/table";

const rows = [{ name: "Đào" }, { name: "An" }, { name: "Em" }, { name: "Dũng" }];
const names = (list: { name: string }[]) => list.map((row) => row.name);

describe("sortRows", () => {
  it("sắp theo thứ tự tiếng Việt, hai chiều, không đổi mảng gốc", () => {
    expect(names(sortRows(rows, (row) => row.name, "asc"))).toEqual(["An", "Dũng", "Đào", "Em"]);
    expect(names(sortRows(rows, (row) => row.name, "desc"))).toEqual(["Em", "Đào", "Dũng", "An"]);
    expect(names(rows)).toEqual(["Đào", "An", "Em", "Dũng"]);
  });
});

describe("paginate", () => {
  it("cắt đúng trang", () => {
    expect(paginate([1, 2, 3, 4, 5], 2, 2)).toEqual({ rows: [3, 4], page: 2, pageCount: 3 });
  });

  it("kéo số trang về khoảng hợp lệ (vd. sau khi xoá dòng cuối của trang cuối)", () => {
    expect(paginate([1, 2, 3, 4], 3, 2)).toEqual({ rows: [3, 4], page: 2, pageCount: 2 });
    expect(paginate([], 5, 2)).toEqual({ rows: [], page: 1, pageCount: 1 });
  });
});
