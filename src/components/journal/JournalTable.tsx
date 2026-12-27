"use client";

import { type ReactNode, useState } from "react";
import { ArrowCounterClockwiseIcon, CaretDownIcon, CaretUpIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import type { JournalRow } from "@/lib/journal/fields";
import { displayDate } from "@/lib/journal/form";
import { paginate, type SortDirection, sortRows } from "@/lib/table";

const PAGE_SIZE = 20;

const COLUMNS = [
  { key: "entryDate", label: "Ngày" },
  { key: "symbol", label: "Mã" },
  { key: "direction", label: "Hướng" },
  { key: "title", label: "Tiêu đề" },
] as const;

type SortKey = (typeof COLUMNS)[number]["key"];

interface JournalTableProps {
  /** null = đang tải. */
  rows: JournalRow[] | null;
  emptyTitle: string;
  emptyHint: string;
  onOpen?: (row: JournalRow) => void;
  renderActions?: (row: JournalRow) => ReactNode;
}

/** Bảng nhật ký: tìm kiếm, sắp xếp, phân trang. Mặc định giữ thứ tự mới nhất trước của server. */
export function JournalTable({ rows, emptyTitle, emptyHint, onOpen, renderActions }: JournalTableProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection } | null>(null);
  const [page, setPage] = useState(1);

  const needle = query.trim().toLocaleLowerCase("vi");
  const matched = (rows ?? []).filter((row) =>
    [displayDate(row.entryDate), row.symbol, row.direction, row.title ?? ""]
      .join(" ")
      .toLocaleLowerCase("vi")
      .includes(needle),
  );
  const sorted = sort ? sortRows(matched, (row) => row[sort.key] ?? "", sort.direction) : matched;
  const visible = paginate(sorted, page, PAGE_SIZE);
  const columnCount = COLUMNS.length + (renderActions ? 1 : 0);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line p-3">
        <div className="relative w-full max-w-xs">
          <MagnifyingGlassIcon size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Tìm trong nhật ký"
            placeholder="Tìm theo ngày, mã, hướng, tiêu đề"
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
              {COLUMNS.map((item) => (
                <th
                  key={item.key}
                  scope="col"
                  className="h-10 px-2 font-normal"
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
              {renderActions && (
                <th scope="col" className="px-2 font-normal">
                  Thao tác
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {visible.rows.map((row) => (
              <tr
                key={row.id}
                className={`h-12 even:bg-zebra hover:bg-surface-hover ${onOpen ? "cursor-pointer" : ""}`}
                onClick={onOpen && (() => onOpen(row))}
              >
                <td className="w-px px-3">{displayDate(row.entryDate)}</td>
                <td className="w-px px-3 font-medium">{row.symbol}</td>
                <td className="w-px px-3">
                  <span className="badge bg-line/50 text-ink">{row.direction}</span>
                </td>
                <td className="max-w-0 px-3">
                  {onOpen ? (
                    // Nút để mở được bằng bàn phím; bấm vào nó thì sự kiện nổi lên dòng.
                    <button type="button" className="block w-full cursor-pointer truncate text-left">
                      {row.title ?? <span className="text-muted">(chưa có kịch bản)</span>}
                    </button>
                  ) : (
                    <span className="block truncate">
                      {row.title ?? <span className="text-muted">(chưa có kịch bản)</span>}
                    </span>
                  )}
                </td>
                {renderActions && (
                  <td className="w-px px-3">
                    <div className="flex justify-end gap-1.5">{renderActions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
            {rows === null &&
              [0, 1, 2].map((row) => (
                <tr key={row} className="h-12" aria-hidden="true">
                  <td colSpan={columnCount} className="px-2">
                    <div className="h-4 animate-pulse rounded bg-line/60 motion-reduce:animate-none" />
                  </td>
                </tr>
              ))}
            {rows !== null && visible.rows.length === 0 && (
              <tr>
                <td colSpan={columnCount} className="p-8 text-center whitespace-normal">
                  <p className="font-bold">{rows.length === 0 ? emptyTitle : "Không tìm thấy dòng nào"}</p>
                  <p className="mt-1 text-muted">
                    {rows.length === 0 ? emptyHint : "Thử từ khoá khác hoặc bấm nút đặt lại."}
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-line p-3">
        <span className="mr-auto text-muted" role="status">
          {rows === null ? "Đang tải…" : `${matched.length} dòng`}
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
  );
}
