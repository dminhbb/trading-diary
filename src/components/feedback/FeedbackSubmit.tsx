"use client";

import { type FormEvent, useState } from "react";
import { PaperPlaneTiltIcon } from "@phosphor-icons/react";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { ContentField } from "./ContentField";

/** Màn hình của user thường: chỉ gửi ý kiến. */
export function FeedbackSubmit() {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/feedback", { method: "POST", body: { content } });
      setContent("");
      setSent(true);
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setBusy(false);
  }

  return (
    <>
      <PageHeader title="Góp ý kiến" />
      <form onSubmit={submit} className="card mt-3 max-w-2xl space-y-3 p-4">
        <ContentField
          value={content}
          onChange={(value) => {
            setContent(value);
            setSent(false);
          }}
        />
        <FormError message={error} />
        <div role="status" className="text-success">
          {sent && "Đã gửi ý kiến. Cảm ơn bạn."}
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary" disabled={busy || !content.trim()}>
            <PaperPlaneTiltIcon size={16} />
            {busy ? "Đang gửi…" : "Gửi"}
          </button>
        </div>
      </form>
    </>
  );
}
