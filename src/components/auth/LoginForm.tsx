"use client";

import { type FormEvent, useState } from "react";
import { FormError, FormField } from "@/components/ui/FormField";
import { apiFetch, errorMessage, hardNavigate } from "@/lib/api-client";

export function LoginForm() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/login", {
        method: "POST",
        body: { username, password, remember },
        handleUnauthorized: true,
      });
      hardNavigate("/");
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <FormField
        label="Username"
        name="username"
        autoComplete="username"
        autoFocus
        required
        value={username}
        onChange={(event) => setUsername(event.target.value)}
      />
      <FormField
        label="Mật khẩu"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
        Ghi nhớ đăng nhập
      </label>
      <FormError message={error} />
      <button type="submit" disabled={busy} className="btn btn-primary w-full">
        {busy ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
