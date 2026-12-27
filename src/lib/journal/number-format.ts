/** Đọc và hiển thị số kiểu Việt Nam: `.` ngăn nghìn, `,` thập phân. */

export type NumberKind = "price" | "money" | "percent" | "r";

// Ô giá và tiền theo định dạng #,##0.00 của file mẫu; % và R chỉ hiện số lẻ khi có.
const FRACTION_DIGITS: Record<NumberKind, [number, number]> = {
  price: [2, 8],
  money: [2, 2],
  percent: [0, 3],
  r: [0, 4],
};

const THOUSANDS = /^-?[1-9]\d{0,2}(\.\d{3})+$/;
const WITH_COMMA = /^-?(\d+|[1-9]\d{0,2}(\.\d{3})+),\d*$/;
const PLAIN = /^-?(\d+(\.\d*)?|\.\d+)$/;

/**
 * Trả null khi để trống, NaN khi không phải số. Không có dấu `,` thì một dấu `.` không chia thành nhóm 3 chữ số
 * (1.0856, 2350.5, 0.786) là dấu thập phân, để giá chép từ sàn vẫn đúng.
 */
export function parseNumber(text: string): number | null {
  const value = text.replace(/\s/g, "");
  if (value === "") return null;
  if (value.includes(",")) {
    return WITH_COMMA.test(value) ? Number(value.replace(/\./g, "").replace(",", ".")) : Number.NaN;
  }
  if (THOUSANDS.test(value)) return Number(value.replace(/\./g, ""));
  return PLAIN.test(value) ? Number(value) : Number.NaN;
}

export function formatNumber(value: number, kind: NumberKind): string {
  const [minimumFractionDigits, maximumFractionDigits] = FRACTION_DIGITS[kind];
  return new Intl.NumberFormat("vi-VN", { minimumFractionDigits, maximumFractionDigits }).format(value);
}
