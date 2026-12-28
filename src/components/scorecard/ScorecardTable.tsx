"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowCounterClockwiseIcon, CaretDownIcon, CaretUpIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { displayDate } from "@/lib/journal/form";
import { isPassed, resultLabel, type SheetRow } from "@/lib/scorecard/template";
import { paginate, type SortDirection, sortRows } from "@/lib/table";

const PAGE_SIZE = 20;

const time = (iso: string) => new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
const score = (total: number) => `${total} · ${resultLabel(total)}`;
const points = (total: number) => String(total).padStart(2, "0");

const COLUMNS = [
  { key: "date", label: "Ngày", value: (row: SheetRow) => `${row.entryDate} ${row.createdAt}` },
  { key: "time", label: "Giờ", value: (row: SheetRow) => time(row.createdAt) },
  { key: "code", label: "Mã đợt", value: (row: SheetRow) => row.code },
  { key: "symbol", label: "Mã giao dịch", value: (row: SheetRow) => row.symbol },
  { key: "kb1", label: "KB1", value: (row: SheetRow) => points(row.totals.kb1) },
  { key: "kb2", label: "KB2", value: (row: SheetRow) => points(row.totals.kb2) },
] as const;

type SortKey = (typeof COLUMNS)[number]["key"];

interface ScorecardTableProps {
  /** null = đang tải. */
  rows: SheetRow[] | null;
  emptyTitle: string;
  emptyHint: string;
}

export function ScorecardTable({ rows, emptyTitle, emptyHint }: ScorecardTableProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection } | null>(null);
  const [page, setPage] = useState(1);

  const needle = query.trim().toLocaleLowerCase("vi");
  const matched = (rows ?? []).filter((row) =>
    [displayDate(row.entryDate), row.code, row.symbol].join(" ").toLocaleLowerCase("vi").includes(needle),
  );
  const column = COLUMNS.find((item) => item.key === sort?.key);
  const sorted = sort && column ? sortRows(matched, column.value, sort.direction) : matched;
  const visible = paginate(sorted, page, PAGE_SIZE);

  const badge = (total: number) => (
    <span className={`badge ${isPassed(total) ? "bg-success/15 text-success" : "bg-danger/10 text-danger"}`}>
      {score(total)}
    </span>
  );

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line p-3">
        <div className="relative w-full max-w-xs">
          <MagnifyingGlassIcon size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            aria-label="Tìm đợt chấm"
            placeholder="Tìm theo ngày, mã đợt, mã giao dịch"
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

      <div className="max-h-[calc(100vh-19rem)] overflow-auto">
        <table className="w-full border-collapse whitespace-nowrap">
          <thead className="sticky top-0 bg-table-head">
            <tr>
              {COLUMNS.map((item) => (
                <th
                  key={item.key}
                  scope="col"
                  className="h-10 px-3 font-normal"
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
            {visible.rows.map((row) => (
              <tr
                key={row.id}
                className="h-12 cursor-pointer text-center even:bg-zebra hover:bg-surface-hover"
                onClick={() => router.push(`/bangchamdiem/${row.id}`)}
              >
                <td className="px-3">{displayDate(row.entryDate)}</td>
                <td className="px-3">{time(row.createdAt)}</td>
                <td className="px-3">
                  {/* Liên kết để mở được bằng bàn phím. */}
                  <Link
                    href={`/bangchamdiem/${row.id}`}
                    className="font-bold text-accent-strong"
                    onClick={(event) => event.stopPropagation()}
                  >
                    {row.code}
                  </Link>
                </td>
                <td className="px-3">{row.symbol}</td>
                <td className="px-3">{badge(row.totals.kb1)}</td>
                <td className="px-3">{badge(row.totals.kb2)}</td>
              </tr>
            ))}
            {rows === null &&
              [0, 1, 2].map((row) => (
                <tr key={row} className="h-12" aria-hidden="true">
                  <td colSpan={COLUMNS.length} className="px-3">
                    <div className="skeleton h-4" />
                  </td>
                </tr>
              ))}
            {rows !== null && visible.rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="p-8 text-center whitespace-normal">
                  <p className="font-bold">{rows.length === 0 ? emptyTitle : "Không tìm thấy đợt chấm"}</p>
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
          {rows === null ? "Đang tải…" : `${matched.length} đợt chấm`}
        </span>
        <button type="button" className="btn btn-secondary" disabled={visible.page <= 1} onClick={() => setPage(visible.page - 1)}>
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
