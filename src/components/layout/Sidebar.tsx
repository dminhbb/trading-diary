"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useState, useSyncExternalStore } from "react";
import { ListIcon, SidebarSimpleIcon, UserCircleIcon, XIcon } from "@phosphor-icons/react";
import { ChangePasswordPopup } from "@/components/auth/ChangePasswordPopup";
import { AppLogo } from "@/components/ui/AppLogo";
import { apiFetch, hardNavigate } from "@/lib/api-client";
import type { AuthUser } from "@/lib/auth/user";
import { ACCOUNT_MENU, containsPath, FOOTER_MENU, MAIN_MENU, type MenuAction, visibleMenu } from "@/lib/menu";
import { itemClass, MenuItemIcon, MenuPopout } from "./SidebarMenu";

const EXPANDED_KEY = "trading-diary.sidebar-expanded";
const EXPANDED_EVENT = "trading-diary:sidebar";

function subscribeExpanded(listener: () => void) {
  window.addEventListener(EXPANDED_EVENT, listener);
  return () => window.removeEventListener(EXPANDED_EVENT, listener);
}

/** Trạng thái thu gọn/mở rộng được nhớ trong local storage; mặc định thu gọn. */
function useExpanded(): [boolean, (value: boolean) => void] {
  const expanded = useSyncExternalStore(
    subscribeExpanded,
    () => window.localStorage.getItem(EXPANDED_KEY) === "1",
    () => false,
  );
  const setExpanded = (value: boolean) => {
    window.localStorage.setItem(EXPANDED_KEY, value ? "1" : "0");
    window.dispatchEvent(new Event(EXPANDED_EVENT));
  };
  return [expanded, setExpanded];
}

interface MenuProps {
  user: AuthUser;
  expanded: boolean;
  variant: "floating" | "inline";
  onAction: (action: MenuAction) => void;
  onNavigate: () => void;
}

/** Cấp 1 của menu, kèm nút tài khoản ở chân. Cấp 2 và 3 nằm trong panel của từng nút. */
function Menu({ user, expanded, variant, onAction, onNavigate }: MenuProps) {
  const pathname = usePathname();
  const [openId, setOpenId] = useState<string | null>(null);
  const closePanel = useCallback(() => setOpenId(null), []);
  const label = (text: ReactNode) => (expanded ? <span>{text}</span> : <span className="sr-only">{text}</span>);

  function select(action?: MenuAction) {
    closePanel();
    onNavigate();
    if (action) onAction(action);
  }

  const popoutProps = (id: string) => ({
    open: openId === id,
    onOpenChange: (open: boolean) => (open ? setOpenId(id) : closePanel()),
    variant,
    showCaret: expanded,
    pathname,
    onSelect: select,
  });

  return (
    <>
      <nav className="flex-1 space-y-1 p-3" aria-label="Menu chính">
        {visibleMenu(MAIN_MENU, user.role).map((item) =>
          item.children ? (
            <MenuPopout
              key={item.id}
              {...popoutProps(item.id)}
              label={item.label}
              items={item.children}
              active={containsPath(item, pathname)}
              trigger={
                <>
                  <MenuItemIcon icon={item.icon} size={20} />
                  {label(item.label)}
                </>
              }
            />
          ) : item.href !== undefined ? (
            <Link
              key={item.id}
              href={item.href}
              title={item.label}
              onClick={() => select()}
              aria-current={containsPath(item, pathname) ? "page" : undefined}
              className={itemClass(containsPath(item, pathname))}
            >
              <MenuItemIcon icon={item.icon} size={20} />
              {label(item.label)}
            </Link>
          ) : null,
        )}
      </nav>

      <div className="space-y-1 border-t border-white/10 p-3">
        {visibleMenu(FOOTER_MENU, user.role).map(
          (item) =>
            item.href !== undefined && (
              <Link
                key={item.id}
                href={item.href}
                title={item.label}
                onClick={() => select()}
                aria-current={containsPath(item, pathname) ? "page" : undefined}
                className={itemClass(containsPath(item, pathname))}
              >
                <MenuItemIcon icon={item.icon} size={20} />
                {label(item.label)}
              </Link>
            ),
        )}
        <MenuPopout
          {...popoutProps("account")}
          label={user.fullName}
          items={visibleMenu(ACCOUNT_MENU, user.role)}
          active={false}
          align="bottom"
          trigger={
            <>
              <UserCircleIcon size={22} />
              {label(user.fullName)}
            </>
          }
        />
      </div>
    </>
  );
}

export function Sidebar({ user }: { user: AuthUser }) {
  const [expanded, setExpanded] = useExpanded();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const panel = "flex flex-col bg-linear-to-b from-nav to-nav-deep text-slate-100";

  async function runAction(action: MenuAction) {
    if (action === "change-password") {
      setChangingPassword(true);
      return;
    }
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    hardNavigate("/login");
  }

  return (
    <>
      {/* Desktop */}
      <aside className={`${panel} sticky top-0 z-20 hidden h-screen shrink-0 lg:flex ${expanded ? "w-64" : "w-[72px]"}`}>
        <p
          className={`flex h-14 items-center gap-2 text-sm font-bold whitespace-nowrap ${expanded ? "px-6" : "justify-center"}`}
        >
          <AppLogo size={26} />
          <span className={expanded ? undefined : "sr-only"}>Trading Diary</span>
        </p>
        <Menu user={user} expanded={expanded} variant="floating" onAction={runAction} onNavigate={() => {}} />
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={() => setExpanded(!expanded)}
            aria-label={expanded ? "Thu gọn menu" : "Mở rộng menu"}
            title={expanded ? "Thu gọn menu" : "Mở rộng menu"}
            className={itemClass(false)}
          >
            <SidebarSimpleIcon size={20} />
          </button>
        </div>
      </aside>

      {/* Màn hình nhỏ: drawer */}
      <div className="fixed inset-x-0 top-0 z-20 flex h-12 items-center gap-3 bg-nav px-3 text-white lg:hidden">
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Mở menu" className="grid size-10 place-items-center focus-visible:outline-white">
          <ListIcon size={22} />
        </button>
        <AppLogo size={24} />
        <span className="font-bold">Trading Diary</span>
      </div>
      {drawerOpen && (
        <div className="fixed inset-0 z-30 flex lg:hidden">
          <aside className={`${panel} h-full w-64 overflow-y-auto`}>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Đóng menu"
              className="m-2 grid size-10 place-items-center self-end focus-visible:outline-white"
            >
              <XIcon size={20} />
            </button>
            <Menu user={user} expanded variant="inline" onAction={runAction} onNavigate={() => setDrawerOpen(false)} />
          </aside>
          <button type="button" aria-label="Đóng menu" className="flex-1 bg-slate-900/60" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {changingPassword && <ChangePasswordPopup onClose={() => setChangingPassword(false)} />}
    </>
  );
}
