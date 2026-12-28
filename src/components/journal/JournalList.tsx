"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PlusIcon, ShareNetworkIcon, TrashIcon } from "@phosphor-icons/react";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { SharePopup } from "@/components/ui/SharePopup";
import { UndoNotice } from "@/components/ui/UndoNotice";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { JournalRow, ShareUser } from "@/lib/journal/fields";
import { displayDate } from "@/lib/journal/form";
import { JournalDetailPopup } from "./JournalDetailPopup";
import { JournalTable } from "./JournalTable";

interface Sharing {
  users: ShareUser[];
  viewers: ShareUser[];
  owners: { id: number; username: string }[];
}

export function JournalList() {
  const [sharing, setSharing] = useState<Sharing | null>(null);
  /** null = nhật ký của mình; số = id người đã chia sẻ cho mình. */
  const [ownerId, setOwnerId] = useState<number | null>(null);
  const [data, setData] = useState<{ ownerId: number | null; rows: JournalRow[] } | null>(null);
  const [version, setVersion] = useState(0);
  const [sharingVersion, setSharingVersion] = useState(0);
  const [error, setError] = useState("");
  const [opened, setOpened] = useState<JournalRow | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  /** Dòng vừa chuyển vào Thùng rác, còn hoàn tác được. */
  const [deleted, setDeleted] = useState<JournalRow | null>(null);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Sharing>("/api/journal/shares")
      .then((result) => !cancelled && setSharing(result))
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [sharingVersion]);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ entries: JournalRow[] }>(ownerId === null ? "/api/journal" : `/api/journal?owner=${ownerId}`)
      .then(({ entries }) => {
        if (cancelled) return;
        setData({ ownerId, rows: entries });
        setError("");
      })
      .catch((caught) => {
        if (cancelled) return;
        setData({ ownerId, rows: [] });
        setError(errorMessage(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [ownerId, version]);

  async function undoDelete(row: JournalRow) {
    setRestoring(true);
    try {
      await apiFetch(`/api/journal/${row.id}/restore`, { method: "POST" });
      setVersion((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    }
    setDeleted(null);
    setRestoring(false);
  }

  const own = ownerId === null;
  const tabs = [{ id: null, label: "Của tôi" }, ...(sharing?.owners ?? []).map((o) => ({ id: o.id, label: o.username }))];

  return (
    <>
      <PageHeader
        title="Nhật ký giao dịch"
        actions={
          own ? (
            <>
              <Link href="/journal/trash" className="btn btn-secondary">
                <TrashIcon size={16} />
                Thùng rác
              </Link>
              <button type="button" className="btn btn-secondary" onClick={() => setShareOpen(true)} disabled={!sharing}>
                <ShareNetworkIcon size={16} />
                Chia sẻ
              </button>
              <Link href="/journal/new" className="btn btn-primary">
                <PlusIcon size={16} />
                Thêm nhật ký
              </Link>
            </>
          ) : undefined
        }
      />

      <FormError message={error} />

      <UndoNotice
        message={
          own && deleted
            ? `Đã chuyển nhật ký ${deleted.symbol} ngày ${displayDate(deleted.entryDate)} vào Thùng rác.`
            : null
        }
        busy={restoring}
        onUndo={() => deleted && undoDelete(deleted)}
        onClose={() => setDeleted(null)}
      />

      {tabs.length > 1 && (
        <div role="tablist" aria-label="Nhật ký của" className="mt-3 flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map((tab) => (
            <button
              key={tab.id ?? "own"}
              type="button"
              role="tab"
              aria-selected={ownerId === tab.id}
              className={`h-10 shrink-0 cursor-pointer border-b-2 px-4 font-medium pointer-coarse:h-11 ${
                ownerId === tab.id ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"
              }`}
              onClick={() => setOwnerId(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3">
        <JournalTable
          // Đổi tab thì ô tìm kiếm và trang bắt đầu lại.
          key={ownerId ?? "own"}
          rows={data && data.ownerId === ownerId ? data.rows : null}
          emptyTitle={own ? "Chưa có nhật ký nào" : "Người này chưa có nhật ký nào"}
          emptyHint={own ? "Bấm “Thêm nhật ký” để ghi lệnh đầu tiên." : "Các dòng mới của họ sẽ hiện ở đây."}
          onOpen={setOpened}
        />
      </div>

      {opened && (
        <JournalDetailPopup
          row={opened}
          editable={own}
          onClose={() => setOpened(null)}
          onDeleted={() => {
            setDeleted(opened);
            setOpened(null);
            setVersion((value) => value + 1);
          }}
        />
      )}
      {shareOpen && sharing && (
        <SharePopup
          title="Chia sẻ nhật ký"
          description="Người được chia sẻ xem được toàn bộ nhật ký của bạn, kể cả các dòng thêm sau này. Họ chỉ xem, không sửa hay xoá được."
          endpoint="/api/journal/shares"
          users={sharing.users}
          viewers={sharing.viewers}
          onChanged={() => setSharingVersion((value) => value + 1)}
          onClose={() => setShareOpen(false)}
        />
      )}
    </>
  );
}
