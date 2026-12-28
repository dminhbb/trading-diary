/** Cấu trúc file "Mau cham diem.xlsx" (B2:G18): ô nhập, dropdown và công thức. Dùng ở cả server lẫn trình duyệt. */

export const SCENARIO_KEYS = ["kb1", "kb2"] as const;
export type ScenarioKey = (typeof SCENARIO_KEYS)[number];

export const SCENARIO_TITLES: Record<ScenarioKey, string> = {
  kb1: "KB1 - Đánh xuống 1H",
  kb2: "KB2 - Đánh lên 1H",
};

const ONE_TO_THREE = ["1", "2", "3"];
const WITH_ZERO = ["1", "2", "3", "0"];

/** Dòng 5–8: một ô chọn nội dung và một ô chọn điểm cho mỗi kịch bản. */
export const SCORE_ROWS = [
  {
    key: "trend",
    label: "Xu hướng",
    // Tách theo dấu phẩy đúng như Excel đang hiển thị.
    options: [
      "Đồng pha 3 cấp độ",
      "Đồng pha 2 cấp độ",
      "Chưa xác nhận đồng pha",
      "nhưng có dấu hiệu đảo chiều",
      "Không đồng pha",
    ],
    scoreOptions: { kb1: WITH_ZERO, kb2: WITH_ZERO },
  },
  {
    key: "range",
    label: "Biên độ",
    options: ["Đầu Biên độ", "Giữa Biên độ", "Cuối Biên độ"],
    scoreOptions: { kb1: ONE_TO_THREE, kb2: WITH_ZERO },
  },
  {
    key: "wave",
    label: "Sóng",
    options: ["Nhịp 1 Sóng chính", "Nhịp 2 Sóng chính", "Nhịp 3 Sóng chính", "Nhịp 4 Sóng chính", "Sóng điều chỉnh"],
    scoreOptions: { kb1: ONE_TO_THREE, kb2: WITH_ZERO },
  },
  {
    key: "time",
    label: "Thời gian",
    options: ["Fibo 0.382", "Fibo 0.618", "Fibo 0.5", "Fibo 1"],
    scoreOptions: { kb1: ONE_TO_THREE, kb2: WITH_ZERO },
  },
] as const;

/** Dòng 10–13: một ô chọn và một ô ghi thêm cho mỗi kịch bản. */
export const SETUP_ROWS = [
  { key: "mainTrend", label: "Xu hướng chính", options: ["Lên", "Xuống", "Vùng điều chỉnh"] },
  { key: "chart", label: "Chart quan sát cơ hội", options: ["15'", "1H", "4H", "Daily", "Weekly"] },
  {
    key: "opportunity",
    label: "Cơ hội",
    options: [
      "Đánh lên pha Daily",
      "Đánh lên pha H4",
      "Đánh lên pha Week",
      "Đánh xuống pha H4",
      "Đánh xuống pha Daily",
      "Đánh xuống pha Week",
      "Đánh lên pha Tháng",
      "Đánh xuống pha Tháng",
      "Đánh xuống pha H1 đồng pha H4",
      "Đánh lên pha H1 đồng pha H4 D",
      "Đánh Xuống H4 đồng pha D",
    ],
  },
  {
    key: "signal",
    label: "Tín hiệu giao dịch",
    options: ["Sto dài", "ngắn", "Ma10", "Kênh", "kiếm", "Bộ nến đảo chiều", "Sóng (ending", "leading", "...)"],
  },
] as const;

/** Dòng 14–18: ô chữ, mỗi kịch bản một ô. */
export const TEXT_ROWS = [
  { key: "plan", label: "Kịch bản" },
  { key: "violation", label: "ĐK vi phạm" },
  { key: "formula", label: "Công thức giao dịch" },
  { key: "volume", label: "Khối lượng giao dịch" },
  { key: "note", label: "" },
] as const;

export type ScoreKey = (typeof SCORE_ROWS)[number]["key"];
export type SetupKey = (typeof SETUP_ROWS)[number]["key"];
export type ScenarioField =
  | ScoreKey
  | `${ScoreKey}Score`
  | SetupKey
  | `${SetupKey}Note`
  | (typeof TEXT_ROWS)[number]["key"];

/** Mọi ô đều là chữ; chuỗi rỗng là chưa nhập. */
export type Scenario = Record<ScenarioField, string>;

export const SCENARIO_FIELDS: ScenarioField[] = [
  ...SCORE_ROWS.flatMap((row) => [row.key, `${row.key}Score` as const]),
  ...SETUP_ROWS.flatMap((row) => [row.key, `${row.key}Note` as const]),
  ...TEXT_ROWS.map((row) => row.key),
];

export interface SheetInput {
  symbol: string;
  /** yyyy-mm-dd */
  entryDate: string;
  kb1: Scenario;
  kb2: Scenario;
}

export interface Sheet extends SheetInput {
  id: number;
  ownerId: number;
  code: string;
  /** ISO */
  createdAt: string;
}

export interface SheetRow {
  id: number;
  code: string;
  entryDate: string;
  createdAt: string;
  symbol: string;
  totals: Record<ScenarioKey, number>;
}

export const DEFAULT_SYMBOL = "VN30";
export const SYMBOL_MAX_LENGTH = 30;
export const TEXT_MAX_LENGTH = 500;
export const PASS_SCORE = 7;

/** Ô E9, G9: =SUM(…5:…8). */
export function totalScore(scenario: Scenario): number {
  return SCORE_ROWS.reduce((sum, row) => sum + Number(scenario[`${row.key}Score`] || 0), 0);
}

/** Ô D9, F9: =IF(tổng>=7,"Đạt","Không đạt"). */
export function isPassed(total: number): boolean {
  return total >= PASS_SCORE;
}

export const resultLabel = (total: number) => (isPassed(total) ? "Đạt" : "Không đạt");

const emptyScenario = () => Object.fromEntries(SCENARIO_FIELDS.map((key) => [key, ""])) as Scenario;

export function emptySheet(today: string): SheetInput {
  return { symbol: DEFAULT_SYMBOL, entryDate: today, kb1: emptyScenario(), kb2: emptyScenario() };
}
