/** Mô tả các trường của nhật ký giao dịch; form, popup chi tiết và kiểm tra ở server cùng dùng. */
import type { NumberKind } from "./number-format";

export const CATALOGS = [
  { code: "symbol", label: "Mã" },
  { code: "timeframe", label: "Khung" },
  { code: "direction", label: "Hướng" },
  { code: "setup", label: "Setup" },
  { code: "trend", label: "Xu hướng chính" },
  { code: "price_position", label: "Vị trí giá" },
  { code: "plan_adherence", label: "Tuân thủ kế hoạch" },
  { code: "decision_quality", label: "Chất lượng quyết định" },
  { code: "mistake_group", label: "Nhóm lỗi chính" },
  { code: "emotion", label: "Cảm xúc" },
] as const;

export type CatalogCode = (typeof CATALOGS)[number]["code"];

export const CATALOG_NAME_MAX_LENGTH = 100;

export interface CatalogItem {
  id: number;
  catalog: CatalogCode;
  name: string;
  isActive: boolean;
}

export interface JournalInput {
  entryDate: string; // yyyy-mm-dd
  symbolId: number;
  timeframeId: number | null;
  directionId: number;
  setupId: number | null;
  trendId: number | null;
  pricePositionId: number | null;
  scenario: string | null;
  confirmation: string | null;
  entryPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  capital: number | null;
  riskPercent: number | null; // 1 nghĩa là 1%
  resultR: number | null;
  planAdherenceId: number | null;
  decisionQualityId: number | null;
  mistakeGroupId: number | null;
  mistakeDetail: string | null;
  emotionId: number | null;
  lesson: string | null;
  insight: string | null;
  realization: string | null;
  nextAction: string | null;
  imageLink: string | null;
}

export interface JournalEntry extends JournalInput {
  id: number;
  ownerId: number;
}

/** Một dòng của bảng danh sách. */
export interface JournalRow {
  id: number;
  entryDate: string;
  symbol: string;
  direction: string;
  title: string | null;
}

export interface ShareUser {
  id: number;
  username: string;
  fullName: string;
}

export type JournalField = { key: keyof JournalInput; label: string; required?: boolean } & (
  | { kind: "select"; catalog: CatalogCode }
  | { kind: "date" | "text" | "textarea" }
  | { kind: NumberKind }
);

export const JOURNAL_SECTIONS: { title: string; fields: JournalField[] }[] = [
  {
    title: "1. Nhận diện",
    fields: [
      { key: "entryDate", label: "Ngày", kind: "date", required: true },
      { key: "symbolId", label: "Mã", kind: "select", catalog: "symbol", required: true },
      { key: "timeframeId", label: "Khung", kind: "select", catalog: "timeframe" },
      { key: "directionId", label: "Hướng", kind: "select", catalog: "direction", required: true },
      { key: "setupId", label: "Setup", kind: "select", catalog: "setup" },
    ],
  },
  {
    title: "2. Phân tích và kế hoạch",
    fields: [
      { key: "trendId", label: "Xu hướng chính", kind: "select", catalog: "trend" },
      { key: "pricePositionId", label: "Vị trí giá", kind: "select", catalog: "price_position" },
      { key: "scenario", label: "Kịch bản và lý do", kind: "textarea" },
      { key: "confirmation", label: "Điều kiện xác nhận", kind: "textarea" },
      { key: "entryPrice", label: "Entry", kind: "price" },
      { key: "stopLoss", label: "SL", kind: "price" },
      { key: "takeProfit", label: "TP", kind: "price" },
      { key: "capital", label: "Vốn trước lệnh", kind: "money" },
      { key: "riskPercent", label: "Rủi ro %", kind: "percent" },
    ],
  },
  {
    title: "3. Quản trị và thực thi",
    fields: [
      { key: "resultR", label: "Kết quả (R)", kind: "r" },
      { key: "planAdherenceId", label: "Tuân thủ kế hoạch", kind: "select", catalog: "plan_adherence" },
      { key: "decisionQualityId", label: "Chất lượng quyết định", kind: "select", catalog: "decision_quality" },
    ],
  },
  {
    title: "4. Đánh giá và rút kinh nghiệm",
    fields: [
      { key: "mistakeGroupId", label: "Nhóm lỗi chính", kind: "select", catalog: "mistake_group" },
      { key: "emotionId", label: "Cảm xúc", kind: "select", catalog: "emotion" },
      { key: "mistakeDetail", label: "Lỗi cụ thể", kind: "textarea" },
      { key: "lesson", label: "Bài học", kind: "textarea" },
      { key: "insight", label: "Tâm đắc", kind: "textarea" },
      { key: "realization", label: "Ngộ ra", kind: "textarea" },
      { key: "nextAction", label: "Hành động lần sau", kind: "textarea" },
      { key: "imageLink", label: "Link ảnh", kind: "text" },
    ],
  },
];

export const JOURNAL_FIELDS: JournalField[] = JOURNAL_SECTIONS.flatMap((section) => section.fields);

export const TEXT_MAX_LENGTH = { textarea: 5000, text: 1000 } as const;

/** Khoảng giá trị hợp lệ; % và R lấy theo ràng buộc của file mẫu. */
export const NUMBER_LIMITS: Record<NumberKind, { min: number; max: number }> = {
  price: { min: 0, max: 1e11 },
  money: { min: 0, max: 1e15 },
  percent: { min: 0, max: 5 },
  r: { min: -20, max: 20 },
};

/** Cột "Kết quả lệnh" của file mẫu: tính từ Kết quả (R), không lưu. */
export function tradeOutcome(resultR: number | null): "Đang mở/Chờ" | "Thắng" | "Thua" | "Hòa" {
  if (resultR === null) return "Đang mở/Chờ";
  if (resultR > 0) return "Thắng";
  return resultR < 0 ? "Thua" : "Hòa";
}
