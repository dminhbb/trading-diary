// Đợt chấm điểm giả lập cho test.
import { emptySheet, type SheetInput } from "@/lib/scorecard/template";

/** KB1 được 8 điểm, KB2 được 5 điểm, giống file mẫu. */
export function sampleSheet(overrides: Partial<SheetInput> = {}): SheetInput {
  const sheet = emptySheet("2026-10-26");
  Object.assign(sheet.kb1, { trendScore: "2", rangeScore: "2", waveScore: "2", timeScore: "2" });
  Object.assign(sheet.kb2, { trendScore: "0", rangeScore: "2", waveScore: "0", timeScore: "3" });
  Object.assign(sheet.kb1, { trend: "Đồng pha 3 cấp độ", plan: "Kịch bản mẫu:\nđánh xuống nhịp 2." });
  return { ...sheet, ...overrides };
}
