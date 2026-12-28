import { CaretDownIcon } from "@phosphor-icons/react";

interface CellProps {
  /** Tên ô cho trình đọc màn hình, vì trong bảng không có nhãn riêng. */
  label: string;
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}

export function SelectCell({ label, value, readOnly, onChange, options }: CellProps & { options: readonly string[] }) {
  if (readOnly) return <p className="px-[0.5em] py-[0.35em] text-center">{value}</p>;

  return (
    <div className="relative">
      <select aria-label={label} className="sheet-cell peer" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="" />
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
      <CaretDownIcon
        size="0.8em"
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2 opacity-0 peer-focus:opacity-100"
      />
    </div>
  );
}

/** Ô chữ tự cao theo nội dung: một bản sao ẩn nằm cùng chỗ quyết định chiều cao. */
export function TextCell({ label, value, readOnly, onChange, className = "", maxLength }: CellProps & {
  className?: string;
  maxLength: number;
}) {
  const shape = `whitespace-pre-wrap break-words [grid-area:1/1] ${className}`;
  if (readOnly) return <p className={`grid min-h-[2em] content-center px-[0.5em] py-[0.35em] ${shape}`}>{value}</p>;

  return (
    <div className="grid">
      <span aria-hidden="true" className={`invisible px-[0.5em] py-[0.35em] ${shape}`}>
        {`${value} `}
      </span>
      <textarea
        aria-label={label}
        rows={1}
        maxLength={maxLength}
        className={`sheet-cell h-full resize-none overflow-hidden ${shape}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
