"use client";

import { useEffect, useState } from "react";
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CaretUpIcon,
  KeyIcon,
  LockIcon,
  LockOpenIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { confirmDialog } from "@/components/ui/dialogs";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableAction } from "@/components/ui/TableAction";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { AuthUser } from "@/lib/auth/user";
import { paginate, type SortDirection, sortRows } from "@/lib/table";
import { TemporaryPasswordModal } from "./TemporaryPasswordModal";
import { type Credentials, UserFormModal } from "./UserFormModal";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 250;

const COLUMNS = [
  { key: "username", label: "Username", value: (user: AuthUser) => user.username },
  { key: "fullName", label: "Họ tên", value: (user: AuthUser) => user.fullName },
  { key: "role", label: "Role", value: (user: AuthUser) => user.role },
  { key: "status", label: "Trạng thái", value: (user: AuthUser) => (user.isActive ? "1" : "0") },
  { key: "lastLogin", label: "Đăng nhập gần nhất", value: (user: AuthUser) => user.lastLoginAt ?? "" },
] as const;

type SortKey = (typeof COLUMNS)[number]["key"];

const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function UserManagement({ currentUserId }: { currentUserId: number }) {
  const [users, setUsers] = useState<AuthUser[] | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "username",
    direction: "asc",
  });
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ user: AuthUser | null } | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);

  const reload = () => setVersion((value) => value + 1);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await apiFetch<{ users: AuthUser[] }>(`/api/users?q=${encodeURIComponent(query)}`);
        if (!cancelled) setUsers(data.users);
      } catch (caught) {
        if (!cancelled) setError(errorMessage(caught));
      }
    }, SEARCH_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, version]);

  async function run(action: () => Promise<void>) {
    setError("");
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    reload();
  }

  async function toggleActive(user: AuthUser) {
    const lock = user.isActive;
    const confirmed = await confirmDialog({
      title: lock ? "Khoá user" : "Mở khoá user",
      message: lock
        ? `Khoá ${user.username}? User sẽ bị đăng xuất ngay.`
        : `Cho phép ${user.username} đăng nhập trở lại?`,
      confirmLabel: lock ? "Khoá" : "Mở khoá",
      danger: lock,
    });
    if (!confirmed) return;
    await run(async () => {
      await apiFetch(`/api/users/${user.id}`, { method: "PATCH", body: { isActive: !lock } });
    });
  }

  async function reset(user: AuthUser) {
    const confirmed = await confirmDialog({
      title: "Cấp lại mật khẩu",
      message: `Cấp mật khẩu tạm mới cho ${user.username}? Mật khẩu cũ sẽ hết hiệu lực.`,
      confirmLabel: "Cấp lại",
    });
    if (!confirmed) return;
    await run(async () => {
      const { temporaryPassword } = await apiFetch<{ temporaryPassword: string }>(
        `/api/users/${user.id}/reset-password`,
        { method: "POST" },
      );
      setCredentials({ username: user.username, temporaryPassword });
    });
  }

  async function remove(user: AuthUser) {
    const confirmed = await confirmDialog({
      title: "Xoá user",
      message: `Xoá hẳn ${user.username}, gồm cả nhật ký giao dịch của user này? Thao tác này không hoàn tác được.`,
      confirmLabel: "Xoá",
      danger: true,
    });
    if (!confirmed) return;
    await run(async () => {
      await apiFetch(`/api/users/${user.id}`, { method: "DELETE" });
    });
  }

  const column = COLUMNS.find((item) => item.key === sort.key) ?? COLUMNS[0];
  const visible = paginate(sortRows(users ?? [], column.value, sort.direction), page, PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Quản lý user"
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setEditing({ user: null })}>
            <PlusIcon size={16} />
            Thêm user
          </button>
        }
      />

      <FormError message={error} />

      <div className="card mt-3 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line p-3">
          <div className="relative w-full max-w-xs">
            <MagnifyingGlassIcon size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label="Tìm theo username hoặc họ tên"
              placeholder="Tìm theo username hoặc họ tên"
              className="control pl-9"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary w-[38px] shrink-0 px-0 pointer-coarse:w-11"
            aria-label="Đặt lại"
            title="Đặt lại"
            onClick={() => {
              setQuery("");
              setSort({ key: "username", direction: "asc" });
              setPage(1);
              setError("");
              reload();
            }}
          >
            <ArrowCounterClockwiseIcon size={16} />
          </button>
        </div>

        <div className="max-h-[calc(100vh-15rem)] overflow-auto">
          <table className="w-full border-collapse whitespace-nowrap">
            <thead className="sticky top-0 bg-table-head">
              <tr>
                {COLUMNS.map((item) => (
                  <th
                    key={item.key}
                    scope="col"
                    className="h-10 px-2 font-normal"
                    aria-sort={
                      sort.key === item.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"
                    }
                  >
                    <button
                      type="button"
                      className="inline-flex cursor-pointer items-center gap-1"
                      onClick={() =>
                        setSort({
                          key: item.key,
                          direction: sort.key === item.key && sort.direction === "asc" ? "desc" : "asc",
                        })
                      }
                    >
                      {item.label}
                      {sort.key === item.key &&
                        (sort.direction === "asc" ? <CaretUpIcon size={11} /> : <CaretDownIcon size={11} />)}
                    </button>
                  </th>
                ))}
                <th scope="col" className="px-2 font-normal">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.rows.map((user) => (
                <tr key={user.id} className="h-12 even:bg-zebra hover:bg-surface-hover">
                  <td className="px-2 font-medium">{user.username}</td>
                  <td className="px-2">{user.fullName}</td>
                  <td className="px-2">
                    <span
                      className={`badge ${user.role === "ADMIN" ? "bg-accent/10 text-accent" : "bg-line/50 text-ink"}`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-2">
                    <span
                      className={`badge ${user.isActive ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}
                    >
                      {user.isActive ? "Hoạt động" : "Đã khoá"}
                    </span>
                  </td>
                  <td className="px-2">{user.lastLoginAt ? dateTime.format(new Date(user.lastLoginAt)) : "—"}</td>
                  <td className="px-2">
                    <div className="flex justify-end gap-1.5">
                      <TableAction
                        tone="info"
                        label={`Sửa ${user.username}`}
                        tooltip="Sửa"
                        icon={<PencilSimpleIcon size={14} />}
                        onClick={() => setEditing({ user })}
                      />
                      {user.id !== currentUserId && (
                        <>
                          <TableAction
                            label={`Cấp lại mật khẩu cho ${user.username}`}
                            tooltip="Cấp lại mật khẩu"
                            icon={<KeyIcon size={14} />}
                            onClick={() => reset(user)}
                          />
                          <TableAction
                            tone="warning"
                            label={`${user.isActive ? "Khoá" : "Mở khoá"} ${user.username}`}
                            tooltip={user.isActive ? "Khoá" : "Mở khoá"}
                            icon={user.isActive ? <LockIcon size={14} /> : <LockOpenIcon size={14} />}
                            onClick={() => toggleActive(user)}
                          />
                          <TableAction
                            tone="danger"
                            label={`Xoá ${user.username}`}
                            tooltip="Xoá"
                            icon={<TrashIcon size={14} />}
                            onClick={() => remove(user)}
                          />
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users === null &&
                !error &&
                [0, 1, 2].map((row) => (
                  <tr key={row} className="h-12" aria-hidden="true">
                    <td colSpan={COLUMNS.length + 1} className="px-2">
                      <div className="h-4 animate-pulse rounded bg-line/60 motion-reduce:animate-none" />
                    </td>
                  </tr>
                ))}
              {users !== null && visible.rows.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="p-8 text-center">
                    <p className="font-bold">Không tìm thấy user nào</p>
                    <p className="mt-1 text-muted">Thử từ khoá khác hoặc bấm nút đặt lại.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line p-3">
          <span className="mr-auto text-muted" role="status">
            {users === null ? "Đang tải…" : `${users.length} user`}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={visible.page <= 1}
            onClick={() => setPage(visible.page - 1)}
          >
            Trước
          </button>
          <span>
            Trang {visible.page}/{visible.pageCount}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={visible.page >= visible.pageCount}
            onClick={() => setPage(visible.page + 1)}
          >
            Sau
          </button>
        </div>
      </div>

      {editing && (
        <UserFormModal
          user={editing.user}
          isSelf={editing.user?.id === currentUserId}
          onClose={() => setEditing(null)}
          onSaved={(created) => {
            const self = editing.user?.id === currentUserId;
            setEditing(null);
            if (created) setCredentials(created);
            // Sửa chính mình thì tải lại để sidebar hiện tên mới.
            if (self) window.location.reload();
            else reload();
          }}
        />
      )}
      {credentials && <TemporaryPasswordModal credentials={credentials} onClose={() => setCredentials(null)} />}
    </>
  );
}
