"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PencilSimpleIcon, TrashIcon } from "@phosphor-icons/react";
import { ContentPopup } from "@/components/ui/ContentPopup";
import { confirmDialog } from "@/components/ui/dialogs";
import { FormError } from "@/components/ui/FormField";
import { CardsSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, errorMessage } from "@/lib/api-client";
import {
  type CatalogItem,
  JOURNAL_SECTIONS,
  type JournalEntry,
  type JournalField,
  type JournalRow,
  tradeOutcome,
} from "@/lib/journal/fields";
import { displayDate, displayValue } from "@/lib/journal/form";

interface DetailProps {
  row: JournalRow;
  /** Chỉ chủ nhật ký có nút Sửa, Xoá. */
  editable: boolean;
  onClose: () => void;
  onDeleted: () => void;
}

function Item({ field, entry, items }: { field: JournalField; entry: JournalEntry; items: CatalogItem[] }) {
  const text = displayValue(field, entry[field.key], items);
  const wide = field.kind === "textarea" || field.kind === "text";
  const link = field.key === "imageLink" && text && /^https?:\/\//i.test(text);

  return (
    <div className={wide ? "col-span-full" : undefined}>
      <dt className="text-muted">{field.label}</dt>
      <dd className="mt-0.5 break-words whitespace-pre-wrap">
        {link ? (
          <a href={text} target="_blank" rel="noopener noreferrer" className="text-accent underline">
            {text}
          </a>
        ) : (
          (text ?? <span className="text-muted">—</span>)
        )}
      </dd>
    </div>
  );
}

export function JournalDetailPopup({ row, editable, onClose, onDeleted }: DetailProps) {
  const [data, setData] = useState<{ entry: JournalEntry; items: CatalogItem[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<{ entry: JournalEntry }>(`/api/journal/${row.id}`),
      apiFetch<{ items: CatalogItem[] }>("/api/catalogs"),
    ])
      .then(([{ entry }, { items }]) => !cancelled && setData({ entry, items }))
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [row.id]);

  async function remove() {
    const confirmed = await confirmDialog({
      title: "Xoá nhật ký",
      message: `Chuyển nhật ký ${row.symbol} ngày ${displayDate(row.entryDate)} vào Thùng rác? Bạn khôi phục lại được.`,
      confirmLabel: "Xoá",
      danger: true,
    });
    if (!confirmed) return;
    try {
      await apiFetch(`/api/journal/${row.id}`, { method: "DELETE" });
      onDeleted();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <ContentPopup
      wide
      title={`${row.symbol} · ${row.direction} · ${displayDate(row.entryDate)}`}
      onClose={onClose}
      actions={
        <>
          {editable && (
            <>
              <button type="button" className="btn btn-secondary mr-auto text-danger" onClick={remove}>
                <TrashIcon size={16} />
                Xoá
              </button>
              <Link href={`/journal/${row.id}/edit`} className="btn btn-primary">
                <PencilSimpleIcon size={16} />
                Sửa
              </Link>
            </>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </>
      }
    >
      <FormError message={error} />
      {!data && !error && <CardsSkeleton cards={3} rows={6} />}
      {data && (
        <div className="space-y-5">
          {JOURNAL_SECTIONS.map((section) => (
            <section key={section.title} className="rounded-lg border border-line">
              <h3 className="border-b border-line bg-table-head px-3 py-2 font-bold">{section.title}</h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-3 sm:grid-cols-3">
                {section.fields.map((field) => (
                  <Item key={field.key} field={field} entry={data.entry} items={data.items} />
                ))}
                {section.fields.some((field) => field.key === "resultR") && (
                  <div>
                    <dt className="text-muted">Kết quả lệnh</dt>
                    <dd className="mt-0.5">{tradeOutcome(data.entry.resultR)}</dd>
                  </div>
                )}
              </dl>
            </section>
          ))}
        </div>
      )}
    </ContentPopup>
  );
}
