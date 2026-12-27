"use client";

import { type FormEvent, useId, useState } from "react";
import { FormError, FormField } from "@/components/ui/FormField";
import { ContentPopup } from "@/components/ui/ContentPopup";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { FULL_NAME_MAX_LENGTH, type Role, ROLES, USERNAME_HINT } from "@/lib/auth/rules";
import type { AuthUser } from "@/lib/auth/user";

export interface Credentials {
  username: string;
  temporaryPassword: string;
}

interface UserFormModalProps {
  /** null = tạo mới. */
  user: AuthUser | null;
  isSelf: boolean;
  onClose: () => void;
  onSaved: (created: Credentials | null) => void;
}

export function UserFormModal({ user, isSelf, onClose, onSaved }: UserFormModalProps) {
  const [username, setUsername] = useState(user?.username ?? "");
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "USER");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (user) {
        await apiFetch(`/api/users/${user.id}`, { method: "PATCH", body: { username, fullName, role } });
        onSaved(null);
      } else {
        const created = await apiFetch<{ temporaryPassword: string }>("/api/users", {
          method: "POST",
          body: { username, fullName, role },
        });
        onSaved({ username, temporaryPassword: created.temporaryPassword });
      }
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <ContentPopup
      title={user ? "Sửa user" : "Thêm user"}
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" form={formId} disabled={busy} className="btn btn-primary">
            {busy ? "Đang lưu…" : "Lưu"}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        <FormField
          label="Username"
          hint={USERNAME_HINT}
          autoComplete="off"
          data-autofocus
          required
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />
        <FormField
          label="Họ tên"
          maxLength={FULL_NAME_MAX_LENGTH}
          autoComplete="off"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />
        <label className="block space-y-1 font-medium">
          Role
          <select
            className="control font-normal"
            disabled={isSelf}
            value={role}
            onChange={(event) => setRole(event.target.value as Role)}
          >
            {ROLES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        {!user && <p className="text-muted">Hệ thống sẽ sinh mật khẩu tạm và hiển thị sau khi lưu.</p>}
        <FormError message={error} />
      </form>
    </ContentPopup>
  );
}
