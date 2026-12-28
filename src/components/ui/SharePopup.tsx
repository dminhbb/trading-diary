"use client";

import { useId, useState } from "react";
import { ContentPopup } from "@/components/ui/ContentPopup";
import { FormError } from "@/components/ui/FormField";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { ShareUser } from "@/lib/sharing";

interface ShareProps {
  title: string;
  /** Câu giải thích người được chia sẻ xem được gì. */
  description: string;
  /** API chia sẻ của chức năng, ví dụ "/api/journal/shares". */
  endpoint: string;
  users: ShareUser[];
  viewers: ShareUser[];
  /** Tải lại tình trạng chia sẻ sau khi thay đổi. */
  onChanged: () => void;
  onClose: () => void;
}

export function SharePopup({ title, description, endpoint, users, viewers, onChanged, onClose }: ShareProps) {
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const selectId = useId();
  const candidates = users.filter((user) => !viewers.some((viewer) => viewer.id === user.id));

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      setSelected("");
      onChanged();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
  }

  return (
    <ContentPopup
      title={title}
      onClose={onClose}
      actions={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Đóng
        </button>
      }
    >
      <div className="space-y-4">
        <p className="text-muted">{description}</p>
        <div className="space-y-1">
          <label htmlFor={selectId} className="block font-medium">
            Chia sẻ cho
          </label>
          <div className="flex gap-2">
            <select
              id={selectId}
              className="control"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">{candidates.length > 0 ? "Chọn user" : "Không còn user để chọn"}</option>
              {candidates.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.username} — {user.fullName}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-primary shrink-0"
              disabled={busy || !selected}
              onClick={() =>
                run(() => apiFetch(endpoint, { method: "POST", body: { viewerId: Number(selected) } }))
              }
            >
              Chia sẻ
            </button>
          </div>
        </div>
        <FormError message={error} />
        <div>
          <p className="font-medium">Đang chia sẻ cho</p>
          {viewers.length === 0 && <p className="mt-1 text-muted">Chưa chia sẻ cho ai.</p>}
          <ul className="mt-1 divide-y divide-line">
            {viewers.map((viewer) => (
              <li key={viewer.id} className="flex items-center justify-between gap-2 py-2">
                <span>
                  {viewer.username} — {viewer.fullName}
                </span>
                <button
                  type="button"
                  className="table-action border-danger/40 text-danger hover:bg-danger/10"
                  disabled={busy}
                  onClick={() => run(() => apiFetch(`${endpoint}/${viewer.id}`, { method: "DELETE" }))}
                >
                  Thu hồi
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ContentPopup>
  );
}
