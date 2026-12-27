"use client";

import { useEffect, useState } from "react";
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CaretUpIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { FormError } from "@/components/ui/FormField";
import { PageHeader } from "@/components/ui/PageHeader";
import { apiFetch, errorMessage } from "@/lib/api-client";
import { type Feedback, FEEDBACK_STATUSES, type FeedbackStatus } from "@/lib/feedback/fields";
import { paginate, type SortDirection, sortRows } from "@/lib/table";
import { FeedbackDetailPopup, NewFeedbackPopup } from "./FeedbackPopups";

const PAGE_SIZE = 20;

const STATUS_STYLE: Record<FeedbackStatus, string> = {
  "TO DO": "bg-line/50 text-ink",
  "IN PROGRESS": "bg-accent/10 text-accent-strong",
  WAITING: "bg-warning/15 text-warning",
  CANCELLED: "bg-danger/10 text-danger",
  DONE: "bg-success/15 text-success",
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

const COLUMNS = [
  { key: "createdAt", label: "Ngày gửi", value: (item: Feedback) => item.createdAt },
  { key: "content", label: "Ý kiến", value: (item: Feedback) => item.content },
  // Sắp theo thứ tự xử lý, không theo bảng chữ cái.
  { key: "status", label: "Trạng thái", value: (item: Feedback) => String(FEEDBACK_STATUSES.indexOf(item.status)) },
] as const;

type SortKey = (typeof COLUMNS)[number]["key"];

/** Màn hình của admin: danh sách chung mọi ý kiến. */
export function FeedbackManagement() {
  const [items, setItems] = useState<Feedback[] | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection } | null>(null);
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<Feedback | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ items: Feedback[] }>("/api/feedback")
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setError("");
      })
      .catch((caught) => !cancelled && setError(errorMessage(caught)));
    return () => {
      cancelled = true;
    };
  }, [version]);

  function saved() {
    setOpened(null);
    setAdding(false);
    setVersion((value) => value + 1);
  }

  const needle = query.trim().toLocaleLowerCase("vi");
  const matched = (items ?? []).filter((item) =>
    [formatDate(item.createdAt), item.content, item.status].join(" ").toLocaleLowerCase("vi").includes(needle),
  );
  const column = COLUMNS.find((item) => item.key === sort?.key);
  const sorted = sort && column ? sortRows(matched, column.value, sort.direction) : matched;
  const visible = paginate(sorted, page, PAGE_SIZE);

  return (
    <>
      <PageHeader
        title="Góp ý kiến"
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <PlusIcon size={16} />
            Gửi ý kiến
          </button>
        }
      />
      <FormError message={error} />

      <div className="card mt-3 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-line p-3">
          <div className="relative w-full max-w-xs">
            <MagnifyingGlassIcon size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              type="search"
              aria-label="Tìm ý kiến"
              placeholder="Tìm theo ngày, nội dung, trạng thái"
              className="control pl-9"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </div>
          <button
            type="button"
            className="btn btn-secondary w-[38px] shrink-0 px-0 pointer-coarse:w-11"
            aria-label="Đặt lại"
            title="Đặt lại"
            onClick={() => {
              setQuery("");
              setSort(null);
              setPage(1);
            }}
          >
            <ArrowCounterClockwiseIcon size={16} />
          </button>
        </div>

        <div className="max-h-[calc(100vh-17rem)] overflow-auto">
          <table className="w-full border-collapse whitespace-nowrap">
            <thead className="sticky top-0 bg-table-head">
              <tr>
                <th scope="col" className="h-10 px-1 font-normal sm:px-2">
                  STT
                </th>
                {COLUMNS.map((item) => (
                  <th
                    key={item.key}
                    scope="col"
                    className="px-1 font-normal sm:px-2"
                    aria-sort={sort?.key === item.key ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
                  >
                    <button
                      type="button"
                      className="inline-flex cursor-pointer items-center gap-1"
                      onClick={() =>
                        setSort({
                          key: item.key,
                          direction: sort?.key === item.key && sort.direction === "asc" ? "desc" : "asc",
                        })
                      }
                    >
                      {item.label}
                      {sort?.key === item.key &&
                        (sort.direction === "asc" ? <CaretUpIcon size={11} /> : <CaretDownIcon size={11} />)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.rows.map((item, index) => (
                <tr
                  key={item.id}
                  className="h-12 cursor-pointer even:bg-zebra hover:bg-surface-hover"
                  onClick={() => setOpened(item)}
                >
                  <td className="w-px px-2 text-right sm:px-3">{(visible.page - 1) * PAGE_SIZE + index + 1}</td>
                  <td className="w-px px-2 sm:px-3">{formatDate(item.createdAt)}</td>
                  <td className="w-full max-w-0 px-2 sm:px-3">
                    {/* Nút để mở được bằng bàn phím; bấm vào nó thì sự kiện nổi lên dòng. */}
                    <button type="button" className="block w-full cursor-pointer truncate text-left">
                      {item.content}
                    </button>
                  </td>
                  <td className="w-px px-2 sm:px-3">
                    <span className={`badge max-sm:px-2 ${STATUS_STYLE[item.status]}`}>{item.status}</span>
                  </td>
                </tr>
              ))}
              {items === null &&
                !error &&
                [0, 1, 2].map((row) => (
                  <tr key={row} className="h-12" aria-hidden="true">
                    <td colSpan={4} className="px-3">
                      <div className="skeleton h-4" />
                    </td>
                  </tr>
                ))}
              {items !== null && visible.rows.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center whitespace-normal">
                    <p className="font-bold">{items.length === 0 ? "Chưa có ý kiến nào" : "Không tìm thấy ý kiến"}</p>
                    <p className="mt-1 text-muted">
                      {items.length === 0 ? "Ý kiến user gửi sẽ hiện ở đây." : "Thử từ khoá khác hoặc bấm nút đặt lại."}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line p-3">
          <span className="mr-auto text-muted" role="status">
            {items === null ? "Đang tải…" : `${matched.length} ý kiến`}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={visible.page <= 1}
            onClick={() => setPage(visible.page - 1)}
          >
            Trước
          </button>
          <span>
            Trang {visible.page}/{visible.pageCount}
          </span>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={visible.page >= visible.pageCount}
            onClick={() => setPage(visible.page + 1)}
          >
            Sau
          </button>
        </div>
      </div>

      {opened && <FeedbackDetailPopup item={opened} onClose={() => setOpened(null)} onSaved={saved} />}
      {adding && <NewFeedbackPopup onClose={() => setAdding(false)} onSaved={saved} />}
    </>
  );
}
