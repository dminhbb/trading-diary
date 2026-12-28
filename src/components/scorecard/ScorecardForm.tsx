"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { ArrowLeftIcon, FloppyDiskIcon } from "@phosphor-icons/react";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { CardsSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { emptySheet, type Sheet, type SheetInput } from "@/lib/scorecard/template";
import { SheetTable } from "./SheetTable";

/** `sheetId` null là đợt chấm mới. */
export function ScorecardForm({ sheetId, userId }: { sheetId: number | null; userId: number }) {
  const router = useRouter();
  const [values, setValues] = useState<SheetInput | null>(null);
  const [saved, setSaved] = useState<{ code: string; ownerId: number } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load =
      sheetId === null
        ? // Ngày hôm nay theo máy người dùng nên chỉ đặt ở trình duyệt.
          Promise.resolve(null)
        : apiFetch<{ sheet: Sheet }>(`/api/scorecards/${sheetId}`);
    load
      .then((result) => {
        if (cancelled) return;
        if (result === null) {
          setValues(emptySheet(new Date().toLocaleDateString("sv-SE")));
          return;
        }
        const { symbol, entryDate, kb1, kb2, code, ownerId } = result.sheet;
        setValues({ symbol, entryDate, kb1, kb2 });
        setSaved({ code, ownerId });
      })
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [sheetId]);

  const readOnly = saved !== null && saved.ownerId !== userId;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiFetch(sheetId === null ? "/api/scorecards" : `/api/scorecards/${sheetId}`, {
        method: sheetId === null ? "POST" : "PUT",
        body: values,
      });
      router.push("/bangchamdiem");
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    // Cao đúng bằng khung nhìn (trừ lề của <main>) để bảng tự co giãn vừa; cửa sổ quá thấp thì cuộn.
    <form onSubmit={submit} className="flex h-[calc(100dvh-5rem)] min-h-[18rem] flex-col lg:h-[calc(100dvh-3rem)]">
      <PageHeader
        title={sheetId === null ? "Chấm điểm mới" : saved ? `Đợt chấm ${saved.code}` : "Đợt chấm"}
        actions={
          <>
            <Link href="/bangchamdiem" className="btn btn-secondary">
              <ArrowLeftIcon size={16} />
              Quay lại
            </Link>
            {!readOnly && (
              <button type="submit" className="btn btn-primary" disabled={busy || !values}>
                <FloppyDiskIcon size={16} />
                {busy ? "Đang lưu…" : "Lưu"}
              </button>
            )}
          </>
        }
      />
      {readOnly && <p className="mb-3 text-muted">Đợt chấm được chia sẻ cho bạn, chỉ xem.</p>}
      <FormError message={error} />
      {values ? (
        <SheetTable values={values} readOnly={readOnly} onChange={setValues} />
      ) : (
        !error && <CardsSkeleton cards={1} rows={12} rowsClassName="grid-cols-1" />
      )}
    </form>
  );
}
