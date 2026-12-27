import type { ReactNode } from "react";

const TONES = {
  neutral: "border-line hover:bg-surface-hover",
  info: "border-accent/40 text-accent hover:bg-accent/10",
  warning: "border-warning/40 text-warning hover:bg-warning/10",
  danger: "border-danger/40 text-danger hover:bg-danger/10",
};

interface TableActionProps {
  /** Tên đầy đủ cho trình đọc màn hình, gồm cả đối tượng: "Xoá tranb". */
  label: string;
  /** Chữ hiện khi rê chuột: "Xoá". */
  tooltip: string;
  tone?: keyof typeof TONES;
  icon: ReactNode;
  onClick: () => void;
}

/** Nút thao tác chỉ có icon trong một dòng của bảng. */
export function TableAction({ label, tooltip, tone = "neutral", icon, onClick }: TableActionProps) {
  return (
    <button type="button" className={`table-action ${TONES[tone]}`} onClick={onClick} aria-label={label} title={tooltip}>
      {icon}
    </button>
  );
}
