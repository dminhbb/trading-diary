"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useId, useRef } from "react";
import {
  CaretDownIcon,
  CaretRightIcon,
  GearIcon,
  HouseIcon,
  KeyIcon,
  ChatCircleTextIcon,
  ExamIcon,
  ListBulletsIcon,
  NotebookIcon,
  SignOutIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import {
  containsPath,
  type MenuAction,
  type MenuIcon,
  type MenuLeaf,
  type MenuLevel2,
} from "@/lib/menu";

const ICONS: Record<MenuIcon, typeof HouseIcon> = {
  home: HouseIcon,
  journal: NotebookIcon,
  catalogs: ListBulletsIcon,
  feedback: ChatCircleTextIcon,
  scorecard: ExamIcon,
  settings: GearIcon,
  users: UsersIcon,
  key: KeyIcon,
  "sign-out": SignOutIcon,
};

const ITEM_CLASS =
  "flex h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 whitespace-nowrap " +
  "pointer-coarse:h-11 focus-visible:outline-white";

export function itemClass(active: boolean): string {
  return `${ITEM_CLASS} ${active ? "bg-nav-active text-white" : "hover:bg-white/10"}`;
}

export function MenuItemIcon({ icon, size = 18 }: { icon?: MenuIcon; size?: number }) {
  if (!icon) return null;
  const Icon = ICONS[icon];
  return <Icon size={size} />;
}

interface LeafProps {
  item: MenuLeaf;
  pathname: string;
  onSelect: (action?: MenuAction) => void;
}

/** Một mục bấm được: đi tới trang (có slug) hoặc chạy một chức năng. */
export function MenuLink({ item, pathname, onSelect }: LeafProps) {
  const content = (
    <>
      <MenuItemIcon icon={item.icon} />
      {item.label}
    </>
  );

  return item.href !== undefined ? (
    <Link
      href={item.href}
      onClick={() => onSelect()}
      aria-current={containsPath(item, pathname) ? "page" : undefined}
      className={itemClass(containsPath(item, pathname))}
    >
      {content}
    </Link>
  ) : (
    <button type="button" onClick={() => onSelect(item.action)} className={itemClass(false)}>
      {content}
    </button>
  );
}

interface PopoutProps {
  label: string;
  trigger: ReactNode;
  /** Trang đang mở nằm trong nhóm này. */
  active: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "floating": bật ra cạnh sidebar; "inline": xổ ngay dưới nút (drawer trên màn hình nhỏ). */
  variant: "floating" | "inline";
  /** Nút nằm sát đáy sidebar thì panel canh đáy và mở ngược lên. */
  align?: "top" | "bottom";
  showCaret: boolean;
  items: MenuLevel2[];
  pathname: string;
  onSelect: (action?: MenuAction) => void;
}

/** Mục cấp 1 có mục con: nút trên sidebar và panel chứa cấp 2, cấp 3. */
export function MenuPopout(props: PopoutProps) {
  const { label, trigger, active, open, onOpenChange, variant, align = "top", showCaret, items } = props;
  const { pathname, onSelect } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const floating = variant === "floating";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onOpenChange(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onOpenChange(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const panelClass = floating
    ? `absolute left-full z-30 ml-5 w-60 rounded-lg border border-white/10 bg-nav p-2 text-slate-100 shadow-2xl ${
        align === "bottom" ? "bottom-0" : "top-0"
      }`
    : "mt-1 rounded-lg bg-white/5 p-1";

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        title={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => onOpenChange(!open)}
        className={`${itemClass(active)} ${open && !active ? "bg-white/10" : ""}`}
      >
        {trigger}
        {showCaret && <span className="ml-auto">{open ? <CaretDownIcon size={14} /> : <CaretRightIcon size={14} />}</span>}
      </button>

      {open && (
        <div id={panelId} role="group" aria-label={label} className={panelClass}>
          {floating && <p className="px-3 pt-1 pb-2 font-bold text-slate-300">{label}</p>}
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.id}>
                {item.children ? (
                  <>
                    <p className="flex items-center gap-3 px-3 pt-2 pb-1 font-bold text-slate-300">
                      <MenuItemIcon icon={item.icon} />
                      {item.label}
                    </p>
                    <ul className="ml-4 space-y-1 border-l border-white/15 pl-2">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <MenuLink item={child} pathname={pathname} onSelect={onSelect} />
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <MenuLink item={item} pathname={pathname} onSelect={onSelect} />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
