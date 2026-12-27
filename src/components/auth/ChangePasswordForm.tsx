"use client";

import { type FormEvent, useState } from "react";
import { FormError, FormField } from "@/components/ui/FormField";
import { apiFetch, errorMessage, hardNavigate } from "@/lib/api-client";
import { PASSWORD_HINT } from "@/lib/auth/rules";

/** Trạng thái và thao tác đổi mật khẩu, dùng chung cho trang bắt buộc đổi và popup. */
export function useChangePassword(onSuccess: () => void) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (newPassword !== confirmation) {
      setError("Hai lần nhập mật khẩu mới không khớp.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
      onSuccess();
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return {
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmation,
    setConfirmation,
    error,
    busy,
    submit,
  };
}

interface FieldsProps {
  state: ReturnType<typeof useChangePassword>;
  /** Đang bắt buộc đổi mật khẩu tạm. */
  required?: boolean;
}

export function ChangePasswordFields({ state, required = false }: FieldsProps) {
  return (
    <>
      <FormField
        label={required ? "Mật khẩu tạm" : "Mật khẩu hiện tại"}
        type="password"
        autoComplete="current-password"
        autoFocus
        data-autofocus
        required
        value={state.currentPassword}
        onChange={(event) => state.setCurrentPassword(event.target.value)}
      />
      <FormField
        label="Mật khẩu mới"
        hint={PASSWORD_HINT}
        type="password"
        autoComplete="new-password"
        required
        value={state.newPassword}
        onChange={(event) => state.setNewPassword(event.target.value)}
      />
      <FormField
        label="Nhập lại mật khẩu mới"
        type="password"
        autoComplete="new-password"
        required
        value={state.confirmation}
        onChange={(event) => state.setConfirmation(event.target.value)}
      />
      <FormError message={state.error} />
    </>
  );
}

/** Form trên trang /change-password. */
export function ChangePasswordForm({ required }: { required: boolean }) {
  const state = useChangePassword(() => hardNavigate("/"));

  async function signOut() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    hardNavigate("/login");
  }

  return (
    <form onSubmit={state.submit} className="space-y-4">
      <ChangePasswordFields state={state} required={required} />
      <button type="submit" disabled={state.busy} className="btn btn-primary w-full">
        {state.busy ? "Đang lưu…" : "Đổi mật khẩu"}
      </button>
      <button
        type="button"
        className="btn btn-secondary w-full"
        onClick={required ? signOut : () => hardNavigate("/")}
      >
        {required ? "Đăng xuất" : "Quay lại"}
      </button>
    </form>
  );
}
