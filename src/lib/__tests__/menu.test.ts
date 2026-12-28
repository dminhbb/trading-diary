import { describe, expect, it } from "vitest";
import { ACCOUNT_MENU, containsPath, FOOTER_MENU, MAIN_MENU, type MenuLevel1, visibleMenu } from "@/lib/menu";

const THREE_LEVELS: MenuLevel1[] = [
  {
    id: "settings",
    label: "Settings",
    children: [
      {
        id: "catalog",
        label: "Danh mục",
        children: [
          { id: "symbols", label: "Mã", href: "/catalog/symbols" },
          { id: "brokers", label: "Sàn", href: "/catalog/brokers", roles: ["ADMIN"] },
        ],
      },
      {
        id: "system",
        label: "Hệ thống",
        children: [{ id: "audit", label: "Nhật ký", href: "/audit", roles: ["ADMIN"] }],
      },
    ],
  },
];

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("visibleMenu", () => {
  it("ADMIN thấy Settings → Quản lý user, Danh mục", () => {
    const settings = visibleMenu(MAIN_MENU, "ADMIN").find((item) => item.id === "settings");
    expect(ids(settings?.children ?? [])).toEqual(["user-management", "catalogs"]);
  });

  it("USER thấy Trang chủ, Nhật ký giao dịch, Bảng chấm điểm, không thấy Settings", () => {
    expect(ids(visibleMenu(MAIN_MENU, "USER"))).toEqual(["home", "journal", "scorecard"]);
    expect(MAIN_MENU.find((item) => item.id === "scorecard")).toMatchObject({ label: "Bảng chấm điểm", href: "/bangchamdiem" });
  });

  it("chân sidebar có Góp ý kiến cho mọi role", () => {
    for (const role of ["USER", "ADMIN"] as const) {
      expect(visibleMenu(FOOTER_MENU, role)).toMatchObject([{ label: "Góp ý kiến", href: "/feedback" }]);
    }
  });

  it("lọc theo role tới cấp 3 và ẩn nhóm không còn mục con", () => {
    const [settings] = visibleMenu(THREE_LEVELS, "USER");
    expect(ids(settings.children ?? [])).toEqual(["catalog"]);
    expect(ids(settings.children?.[0].children ?? [])).toEqual(["symbols"]);
  });

  it("menu tài khoản có Đổi mật khẩu và Đăng xuất cho mọi role", () => {
    const items = visibleMenu(ACCOUNT_MENU, "USER");
    expect(items.map((item) => ("action" in item ? item.action : null))).toEqual(["change-password", "sign-out"]);
  });
});

describe("containsPath", () => {
  it("nhóm cấp 1 nhận ra trang đang mở ở cấp 3", () => {
    expect(containsPath(THREE_LEVELS[0], "/catalog/symbols")).toBe(true);
    expect(containsPath(THREE_LEVELS[0], "/")).toBe(false);
  });

  it("tính cả trang con nhưng không khớp nhầm theo tiền tố", () => {
    const users = { id: "u", label: "User", href: "/user-management" };
    expect(containsPath(users, "/user-management/5")).toBe(true);
    expect(containsPath(users, "/user-management-old")).toBe(false);
    expect(containsPath(MAIN_MENU[0], "/user-management")).toBe(false);
  });
});

it("kiểu dữ liệu chặn menu quá 3 cấp", () => {
  const tooDeep: MenuLevel1 = {
    id: "1",
    label: "1",
    children: [
      {
        id: "2",
        label: "2",
        // @ts-expect-error cấp 3 không được có mục con
        children: [{ id: "3", label: "3", children: [{ id: "4", label: "4", href: "/4" }] }],
      },
    ],
  };
  expect(tooDeep.id).toBe("1");
});
