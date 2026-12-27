"use client";

import { type FormEvent, useEffect, useId, useState } from "react";
import { EyeIcon, EyeSlashIcon, PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { ContentPopup } from "@/components/ui/ContentPopup";
import { confirmDialog } from "@/components/ui/dialogs";
import { FormError, FormField } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { CardsSkeleton } from "@/components/ui/Skeleton";
import { TableAction } from "@/components/ui/TableAction";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { CATALOG_NAME_MAX_LENGTH, CATALOGS, type CatalogItem } from "@/lib/journal/fields";

function RenamePopup({ item, onClose, onSaved }: { item: CatalogItem; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(item.name);
  const [error, setError] = useState("");
  const formId = useId();

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await apiFetch(`/api/catalogs/${item.id}`, { method: "PATCH", body: { name } });
      onSaved();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <ContentPopup
      title="Đổi tên mục"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" form={formId} className="btn btn-primary">
            Lưu
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-4">
        <FormField
          label="Tên"
          hint="Nhật ký đã dùng mục này sẽ hiện tên mới."
          maxLength={CATALOG_NAME_MAX_LENGTH}
          required
          data-autofocus
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <FormError message={error} />
      </form>
    </ContentPopup>
  );
}

interface CardProps {
  label: string;
  items: CatalogItem[];
  onAdd: (name: string) => Promise<boolean>;
  onRename: (item: CatalogItem) => void;
  onToggle: (item: CatalogItem) => void;
  onRemove: (item: CatalogItem) => void;
}

function CatalogCard({ label, items, onAdd, onRename, onToggle, onRemove }: CardProps) {
  const [name, setName] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (name.trim() && (await onAdd(name))) setName("");
  }

  return (
    <section className="card flex flex-col">
      <h2 className="rounded-t-lg border-b border-line bg-table-head px-3 py-2.5 font-bold">{label}</h2>
      <ul className="flex-1 divide-y divide-line px-3">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-2 py-1.5">
            <span className={`min-w-0 flex-1 break-words ${item.isActive ? "" : "text-muted line-through"}`}>
              {item.name}
            </span>
            <TableAction
              tone="info"
              label={`Đổi tên ${item.name}`}
              tooltip="Đổi tên"
              icon={<PencilSimpleIcon size={14} />}
              onClick={() => onRename(item)}
            />
            <TableAction
              tone="warning"
              label={`${item.isActive ? "Ngừng dùng" : "Dùng lại"} ${item.name}`}
              tooltip={item.isActive ? "Ngừng dùng" : "Dùng lại"}
              icon={item.isActive ? <EyeSlashIcon size={14} /> : <EyeIcon size={14} />}
              onClick={() => onToggle(item)}
            />
            <TableAction
              tone="danger"
              label={`Xoá ${item.name}`}
              tooltip="Xoá"
              icon={<TrashIcon size={14} />}
              onClick={() => onRemove(item)}
            />
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="flex gap-2 border-t border-line p-3">
        <input
          className="control"
          aria-label={`Mục mới cho ${label}`}
          placeholder="Thêm mục"
          maxLength={CATALOG_NAME_MAX_LENGTH}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" className="btn btn-secondary shrink-0" aria-label={`Thêm vào ${label}`}>
          <PlusIcon size={16} />
        </button>
      </form>
    </section>
  );
}

export function CatalogManagement() {
  const [items, setItems] = useState<CatalogItem[] | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [renaming, setRenaming] = useState<CatalogItem | null>(null);
  const reload = () => setVersion((value) => value + 1);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ items: CatalogItem[] }>("/api/catalogs")
      .then((result) => !cancelled && setItems(result.items))
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [version]);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError("");
    try {
      await action();
      reload();
      return true;
    } catch (caught) {
      setError(errorMessage(caught));
      reload();
      return false;
    }
  }

  async function remove(item: CatalogItem) {
    const confirmed = await confirmDialog({
      title: "Xoá mục danh mục",
      message: `Xoá hẳn “${item.name}”? Mục đang được nhật ký dùng sẽ không xoá được.`,
      confirmLabel: "Xoá",
      danger: true,
    });
    if (confirmed) await run(() => apiFetch(`/api/catalogs/${item.id}`, { method: "DELETE" }));
  }

  return (
    <>
      <PageHeader title="Danh mục" />
      <FormError message={error} />
      {items === null && !error && (
        <CardsSkeleton cards={6} rows={4} className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3" rowsClassName="grid-cols-1" />
      )}
      {items && (
        <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {CATALOGS.map(({ code, label }) => (
            <CatalogCard
              key={code}
              label={label}
              items={items.filter((item) => item.catalog === code)}
              onAdd={(name) => run(() => apiFetch("/api/catalogs", { method: "POST", body: { catalog: code, name } }))}
              onRename={setRenaming}
              onToggle={(item) =>
                run(() => apiFetch(`/api/catalogs/${item.id}`, { method: "PATCH", body: { isActive: !item.isActive } }))
              }
              onRemove={remove}
            />
          ))}
        </div>
      )}
      {renaming && (
        <RenamePopup
          item={renaming}
          onClose={() => setRenaming(null)}
          onSaved={() => {
            setRenaming(null);
            reload();
          }}
        />
      )}
    </>
  );
}
