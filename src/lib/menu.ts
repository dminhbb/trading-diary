import type { Role } from "@/lib/auth/rules";

/**
 * Menu của left panel, tối đa 3 cấp: cấp 1 nằm trên sidebar, cấp 2 và 3 nằm trong panel bật ra.
 * Giới hạn số cấp được ép bằng kiểu dữ liệu (mục cấp 3 không có `children`).
 * Menu chỉ để điều hướng; trang và API vẫn phải tự kiểm tra quyền.
 */

export type MenuAction = "change-password" | "sign-out";
export type MenuIcon = "home" | "journal" | "scorecard" | "settings" | "users" | "catalogs" | "feedback" | "key" | "sign-out";

interface MenuBase {
  id: string;
  label: string;
  icon?: MenuIcon;
  /** Bỏ trống nghĩa là mọi role đều thấy. */
  roles?: Role[];
}

export type MenuLeaf = MenuBase &
  ({ href: string; action?: never; children?: never } | { action: MenuAction; href?: never; children?: never });

type MenuGroup<Child> = MenuBase & { children: Child[]; href?: never; action?: never };

export type MenuLevel3 = MenuLeaf;
export type MenuLevel2 = MenuLeaf | MenuGroup<MenuLevel3>;
export type MenuLevel1 = MenuLeaf | MenuGroup<MenuLevel2>;

export const MAIN_MENU: MenuLevel1[] = [
  { id: "home", label: "Trang chủ", icon: "home", href: "/" },
  { id: "journal", label: "Nhật ký giao dịch", icon: "journal", href: "/journal" },
  { id: "scorecard", label: "Bảng chấm điểm", icon: "scorecard", href: "/bangchamdiem" },
  {
    id: "settings",
    label: "Settings",
    icon: "settings",
    roles: ["ADMIN"],
    children: [
      { id: "user-management", label: "Quản lý user", icon: "users", href: "/user-management" },
      { id: "catalogs", label: "Danh mục", icon: "catalogs", href: "/catalogs" },
    ],
  },
];

/** Mục ở chân sidebar, ngay trên nút tài khoản. */
export const FOOTER_MENU: MenuLeaf[] = [{ id: "feedback", label: "Góp ý kiến", icon: "feedback", href: "/feedback" }];

/** Các mục con của nút tài khoản ở chân sidebar. */
export const ACCOUNT_MENU: MenuLeaf[] = [
  { id: "change-password", label: "Đổi mật khẩu", icon: "key", action: "change-password" },
  { id: "sign-out", label: "Đăng xuất", icon: "sign-out", action: "sign-out" },
];

interface MenuNode {
  roles?: Role[];
  href?: string;
  children?: MenuNode[];
}

/** Bỏ mục không đúng role, và bỏ luôn nhóm không còn mục con nào. */
export function visibleMenu<T extends MenuNode>(items: T[], role: Role): T[] {
  return items.flatMap((item) => {
    if (item.roles && !item.roles.includes(role)) return [];
    if (!item.children) return [item];
    const children = visibleMenu(item.children, role);
    return children.length > 0 ? [{ ...item, children }] : [];
  });
}

/** Trang đang mở có nằm ở mục này (hoặc mục con của nó) không. */
export function containsPath(item: MenuNode, pathname: string): boolean {
  if (item.children) return item.children.some((child) => containsPath(child, pathname));
  if (!item.href) return false;
  return pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
}
