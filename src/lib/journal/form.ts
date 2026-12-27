/** Chuyển đổi giữa dữ liệu nhật ký và chữ trong ô nhập; chạy ở trình duyệt. */
import { type CatalogItem, JOURNAL_FIELDS, type JournalField, type JournalInput, NUMBER_LIMITS } from "./fields";
import { formatNumber, parseNumber } from "./number-format";

export type FormValues = Record<keyof JournalInput, string>;
export type FormErrors = Partial<Record<keyof JournalInput, string>>;

export function emptyForm(today: string): FormValues {
  const values = Object.fromEntries(JOURNAL_FIELDS.map((field) => [field.key, ""])) as FormValues;
  return { ...values, entryDate: today };
}

export function toForm(entry: JournalInput): FormValues {
  return Object.fromEntries(
    JOURNAL_FIELDS.map((field) => {
      const value = entry[field.key];
      if (value === null) return [field.key, ""];
      if (typeof value === "string" || field.kind === "select") return [field.key, String(value)];
      return [field.key, formatNumber(value, field.kind as "price" | "money" | "percent" | "r")];
    }),
  ) as FormValues;
}

/** Trả `input` khi mọi ô hợp lệ, ngược lại trả lỗi theo từng ô. */
export function fromForm(values: FormValues): { input: JournalInput } | { errors: FormErrors } {
  const input: Record<string, string | number | null> = {};
  const errors: FormErrors = {};

  for (const field of JOURNAL_FIELDS) {
    const text = values[field.key].trim();
    input[field.key] = null;
    if (text === "") {
      if (field.required) errors[field.key] = "Không được để trống.";
    } else if (field.kind === "select") {
      input[field.key] = Number(text);
    } else if (field.kind === "date" || field.kind === "text" || field.kind === "textarea") {
      input[field.key] = text;
    } else {
      const value = parseNumber(text) as number;
      const { min, max } = NUMBER_LIMITS[field.kind];
      if (Number.isNaN(value)) errors[field.key] = "Không phải là số.";
      else if (value < min || value > max) errors[field.key] = `Phải từ ${min} đến ${max}.`;
      else input[field.key] = value;
    }
  }

  return Object.keys(errors).length > 0 ? { errors } : { input: input as unknown as JournalInput };
}

/** yyyy-mm-dd → dd/mm/yyyy như file mẫu. */
export function displayDate(value: string): string {
  return value.split("-").reverse().join("/");
}

/** Chữ để hiển thị một trường; null nghĩa là chưa nhập. */
export function displayValue(field: JournalField, value: string | number | null, items: CatalogItem[]): string | null {
  if (value === null) return null;
  switch (field.kind) {
    case "date":
      return displayDate(String(value));
    case "select":
      return items.find((item) => item.id === value)?.name ?? null;
    case "text":
    case "textarea":
      return String(value);
    case "percent":
      return `${formatNumber(Number(value), "percent")}%`;
    default:
      return formatNumber(Number(value), field.kind);
  }
}
