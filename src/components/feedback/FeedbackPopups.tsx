"use client";

import { type FormEvent, useId, useState } from "react";
import { TrashIcon } from "@phosphor-icons/react";
import { ContentPopup } from "@/components/ui/ContentPopup";
import { confirmDialog } from "@/components/ui/dialogs";
import { FormError } from "@/components/ui/FormField";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { type Feedback, FEEDBACK_STATUSES, type FeedbackStatus } from "@/lib/feedback/fields";
import { ContentField } from "./ContentField";

interface PopupProps {
  onClose: () => void;
  /** Dữ liệu đã đổi: đóng popup và tải lại danh sách. */
  onSaved: () => void;
}

export function NewFeedbackPopup({ onClose, onSaved }: PopupProps) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await apiFetch("/api/feedback", { method: "POST", body: { content } });
      onSaved();
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <ContentPopup
      title="Gửi ý kiến"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={busy || !content.trim()}>
            Gửi
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-3">
        <ContentField value={content} onChange={setContent} />
        <FormError message={error} />
      </form>
    </ContentPopup>
  );
}

/** Xem đầy đủ một ý kiến, sửa nội dung và trạng thái ngay tại chỗ. */
export function FeedbackDetailPopup({ item, onClose, onSaved }: PopupProps & { item: Feedback }) {
  const [content, setContent] = useState(item.content);
  const [status, setStatus] = useState<FeedbackStatus>(item.status);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const formId = useId();
  const statusId = useId();

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      onSaved();
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(() => apiFetch(`/api/feedback/${item.id}`, { method: "PATCH", body: { content, status } }));
  }

  async function remove() {
    const confirmed = await confirmDialog({
      title: "Xoá ý kiến",
      message: "Xoá hẳn ý kiến này? Thao tác này không hoàn tác được.",
      confirmLabel: "Xoá",
      danger: true,
    });
    if (confirmed) await run(() => apiFetch(`/api/feedback/${item.id}`, { method: "DELETE" }));
  }

  return (
    <ContentPopup
      title="Chi tiết ý kiến"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn-secondary mr-auto text-danger" onClick={remove} disabled={busy}>
            <TrashIcon size={16} />
            Xoá
          </button>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
          <button type="submit" form={formId} className="btn btn-primary" disabled={busy || !content.trim()}>
            Lưu
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-3">
        <p>
          <span className="text-muted">Ngày gửi: </span>
          {new Date(item.createdAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}
        </p>
        <ContentField value={content} onChange={setContent} />
        <div className="space-y-1">
          <label htmlFor={statusId} className="block font-medium">
            Trạng thái
          </label>
          <select
            id={statusId}
            className="control"
            value={status}
            onChange={(event) => setStatus(event.target.value as FeedbackStatus)}
          >
            {FEEDBACK_STATUSES.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <FormError message={error} />
      </form>
    </ContentPopup>
  );
}
