"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeftIcon, ArrowUUpLeftIcon, TrashIcon } from "@phosphor-icons/react";
import { confirmDialog } from "@/components/ui/dialogs";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { TableAction } from "@/components/ui/TableAction";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { JournalRow } from "@/lib/journal/fields";
import { displayDate } from "@/lib/journal/form";
import { JournalTable } from "./JournalTable";

export function TrashList() {
  const [rows, setRows] = useState<JournalRow[] | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ entries: JournalRow[] }>("/api/journal/trash")
      .then(({ entries }) => !cancelled && setRows(entries))
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setVersion((value) => value + 1);
  }

  async function empty() {
    const confirmed = await confirmDialog({
      title: "Xoá thùng rác",
      message: `Xoá hẳn ${rows?.length ?? 0} dòng trong Thùng rác? Thao tác này không hoàn tác được.`,
      confirmLabel: "Xoá hẳn",
      danger: true,
    });
    if (confirmed) await run(() => apiFetch("/api/journal/trash", { method: "DELETE" }));
  }

  return (
    <>
      <PageHeader
        title="Thùng rác"
        actions={
          <>
            <Link href="/journal" className="btn btn-secondary">
              <ArrowLeftIcon size={16} />
              Về nhật ký
            </Link>
            <button type="button" className="btn btn-danger" onClick={empty} disabled={!rows?.length}>
              <TrashIcon size={16} />
              Xoá thùng rác
            </button>
          </>
        }
      />
      <FormError message={error} />
      <div className="mt-3">
        <JournalTable
          rows={rows}
          emptyTitle="Thùng rác trống"
          emptyHint="Dòng nhật ký bị xoá sẽ nằm ở đây cho tới khi bạn xoá thùng rác."
          renderActions={(row) => (
            <TableAction
              tone="info"
              label={`Khôi phục ${row.symbol} ngày ${displayDate(row.entryDate)}`}
              tooltip="Khôi phục"
              icon={<ArrowUUpLeftIcon size={14} />}
              onClick={() => run(() => apiFetch(`/api/journal/${row.id}/restore`, { method: "POST" }))}
            />
          )}
        />
      </div>
    </>
  );
}
