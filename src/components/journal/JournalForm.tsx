"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useState } from "react";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { CardsSkeleton } from "@/components/ui/Skeleton";
import { apiFetch, errorMessage } from "@/lib/api-client";
import {
  type CatalogItem,
  JOURNAL_FIELDS,
  JOURNAL_SECTIONS,
  type JournalEntry,
  type JournalField,
  TEXT_MAX_LENGTH,
  tradeOutcome,
} from "@/lib/journal/fields";
import { emptyForm, type FormErrors, type FormValues, fromForm, toForm } from "@/lib/journal/form";
import { formatNumber, parseNumber } from "@/lib/journal/number-format";

interface ControlProps {
  field: JournalField;
  value: string;
  error?: string;
  items: CatalogItem[];
  onChange: (value: string) => void;
}

function Control({ field, value, error, items, onChange }: ControlProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const shared = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };

  let control;
  if (field.kind === "select") {
    // Mục đã ngừng dùng chỉ hiện khi dòng này đang chọn nó.
    const options = items.filter(
      (item) => item.catalog === field.catalog && (item.isActive || String(item.id) === value),
    );
    control = (
      <select className="control" {...shared}>
        <option value="">— Chọn —</option>
        {options.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
            {item.isActive ? "" : " (ngừng dùng)"}
          </option>
        ))}
      </select>
    );
  } else if (field.kind === "textarea") {
    control = (
      <textarea className="control h-auto min-h-24 py-2" rows={4} maxLength={TEXT_MAX_LENGTH.textarea} {...shared} />
    );
  } else if (field.kind === "date" || field.kind === "text") {
    control = (
      <input
        type={field.kind}
        className="control"
        maxLength={field.kind === "text" ? TEXT_MAX_LENGTH.text : undefined}
        {...shared}
      />
    );
  } else {
    const kind = field.kind;
    control = (
      <div className="relative">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={`control text-right ${kind === "percent" ? "pr-8" : ""}`}
          // Rời ô thì viết lại theo định dạng chuẩn để thấy ứng dụng hiểu số thế nào.
          onBlur={() => {
            const number = parseNumber(value);
            if (number !== null && !Number.isNaN(number)) onChange(formatNumber(number, kind));
          }}
          {...shared}
        />
        {kind === "percent" && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-muted">%</span>}
      </div>
    );
  }

  const wide = field.kind === "textarea" || field.kind === "text";
  return (
    <div className={`space-y-1 ${wide ? "col-span-full" : ""}`}>
      <label htmlFor={id} className="block font-medium">
        {field.label}
        {field.required && <span className="text-danger"> *</span>}
      </label>
      {control}
      {error && (
        <p id={errorId} className="text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

interface JournalFormProps {
  /** null = thêm mới. */
  entryId: number | null;
  userId: number;
}

export function JournalForm({ entryId, userId }: JournalFormProps) {
  const router = useRouter();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [values, setValues] = useState<FormValues | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<{ items: CatalogItem[] }>("/api/catalogs"),
      entryId === null ? null : apiFetch<{ entry: JournalEntry }>(`/api/journal/${entryId}`),
    ])
      .then(([catalogs, detail]) => {
        if (cancelled) return;
        if (detail && detail.entry.ownerId !== userId) {
          setError("Bạn chỉ được xem, không được sửa nhật ký này.");
          return;
        }
        setItems(catalogs.items);
        // sv-SE cho ra yyyy-mm-dd theo giờ của máy người dùng.
        setValues(detail ? toForm(detail.entry) : emptyForm(new Date().toLocaleDateString("sv-SE")));
      })
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [entryId, userId]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!values) return;
    const result = fromForm(values);
    if ("errors" in result) {
      setErrors(result.errors);
      const first = JOURNAL_FIELDS.find((field) => result.errors[field.key]);
      setError(`Kiểm tra lại: ${first?.label}.`);
      return;
    }
    setErrors({});
    setError("");
    setBusy(true);
    try {
      await apiFetch(entryId === null ? "/api/journal" : `/api/journal/${entryId}`, {
        method: entryId === null ? "POST" : "PUT",
        body: result.input,
      });
      router.push("/journal");
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  const resultR = values ? parseNumber(values.resultR) : null;

  return (
    <>
      <PageHeader title={entryId === null ? "Thêm nhật ký" : "Sửa nhật ký"} />
      {!values && !error && (
        <CardsSkeleton
          cards={2}
          rows={6}
          className="mx-auto max-w-5xl space-y-4"
          rowsClassName="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        />
      )}
      {!values && error && (
        <div className="space-y-3">
          <FormError message={error} />
          <Link href="/journal" className="btn btn-secondary">
            Về nhật ký
          </Link>
        </div>
      )}
      {values && (
        <form onSubmit={submit} noValidate className="mx-auto max-w-5xl space-y-4">
          {JOURNAL_SECTIONS.map((section) => (
            <section key={section.title} className="card">
              <h2 className="rounded-t-lg border-b border-line bg-table-head px-4 py-2.5 font-bold">{section.title}</h2>
              <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                {section.fields.map((field) => (
                  <Control
                    key={field.key}
                    field={field}
                    items={items}
                    value={values[field.key]}
                    error={errors[field.key]}
                    onChange={(value) => {
                      setValues((current) => current && { ...current, [field.key]: value });
                      // Đã sửa ô thì bỏ báo lỗi cũ của ô đó; lần bấm Lưu sau kiểm tra lại.
                      if (errors[field.key]) {
                        setErrors((current) => ({ ...current, [field.key]: undefined }));
                        setError("");
                      }
                    }}
                  />
                ))}
                {section.fields.some((field) => field.key === "resultR") && (
                  <div className="space-y-1">
                    <p className="font-medium">Kết quả lệnh</p>
                    <p className="flex h-[38px] items-center rounded-lg bg-zebra px-3" aria-live="polite">
                      {Number.isNaN(resultR) ? "—" : tradeOutcome(resultR)}
                    </p>
                  </div>
                )}
              </div>
            </section>
          ))}
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-canvas py-3">
            <div className="mr-auto">
              <FormError message={error} />
            </div>
            <Link href="/journal" className="btn btn-secondary">
              Hủy
            </Link>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Đang lưu…" : "Lưu"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}
