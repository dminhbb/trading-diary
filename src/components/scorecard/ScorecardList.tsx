"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PlusIcon, ShareNetworkIcon } from "@phosphor-icons/react";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { SharePopup } from "@/components/ui/SharePopup";
import { apiFetch, errorMessage } from "@/lib/api-client";
import type { SheetRow } from "@/lib/scorecard/template";
import type { ShareUser } from "@/lib/sharing";
import { ScorecardTable } from "./ScorecardTable";

interface Sharing {
  users: ShareUser[];
  viewers: ShareUser[];
  owners: { id: number; username: string }[];
}

export function ScorecardList() {
  const [sharing, setSharing] = useState<Sharing | null>(null);
  /** null = của mình; số = id người đã chia sẻ cho mình. */
  const [ownerId, setOwnerId] = useState<number | null>(null);
  const [data, setData] = useState<{ ownerId: number | null; rows: SheetRow[] } | null>(null);
  const [sharingVersion, setSharingVersion] = useState(0);
  const [error, setError] = useState("");
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<Sharing>("/api/scorecards/shares")
      .then((result) => !cancelled && setSharing(result))
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [sharingVersion]);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ sheets: SheetRow[] }>(ownerId === null ? "/api/scorecards" : `/api/scorecards?owner=${ownerId}`)
      .then(({ sheets }) => {
        if (cancelled) return;
        setData({ ownerId, rows: sheets });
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
  }, [ownerId]);

  const own = ownerId === null;
  const tabs = [{ id: null, label: "Của tôi" }, ...(sharing?.owners ?? []).map((o) => ({ id: o.id, label: o.username }))];

  return (
    <>
      <PageHeader
        title="Bảng chấm điểm"
        actions={
          own ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShareOpen(true)} disabled={!sharing}>
                <ShareNetworkIcon size={16} />
                Chia sẻ
              </button>
              <Link href="/bangchamdiem/new" className="btn btn-primary">
                <PlusIcon size={16} />
                Thêm mới
              </Link>
            </>
          ) : undefined
        }
      />

      <FormError message={error} />

      {tabs.length > 1 && (
        <div role="tablist" aria-label="Bảng chấm điểm của" className="mt-3 flex gap-1 overflow-x-auto border-b border-line">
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
        <ScorecardTable
          // Đổi tab thì ô tìm kiếm và trang bắt đầu lại.
          key={ownerId ?? "own"}
          rows={data && data.ownerId === ownerId ? data.rows : null}
          emptyTitle={own ? "Chưa có đợt chấm nào" : "Người này chưa có đợt chấm nào"}
          emptyHint={own ? "Bấm “Thêm mới” để chấm điểm đợt đầu tiên." : "Các đợt mới của họ sẽ hiện ở đây."}
        />
      </div>

      {shareOpen && sharing && (
        <SharePopup
          title="Chia sẻ bảng chấm điểm"
          description="Người được chia sẻ xem được toàn bộ bảng chấm điểm của bạn, kể cả các đợt thêm sau này. Họ chỉ xem, không sửa được."
          endpoint="/api/scorecards/shares"
          users={sharing.users}
          viewers={sharing.viewers}
          onChanged={() => setSharingVersion((value) => value + 1)}
          onClose={() => setShareOpen(false)}
        />
      )}
    </>
  );
}
