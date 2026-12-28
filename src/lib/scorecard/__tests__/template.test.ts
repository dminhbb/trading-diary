import { describe, expect, it } from "vitest";
import { emptySheet, isPassed, SCORE_ROWS, SETUP_ROWS, totalScore } from "@/lib/scorecard/template";
import { sampleSheet } from "../../../../test/scorecard";

const row = (key: string) => [...SCORE_ROWS, ...SETUP_ROWS].find((item) => item.key === key)!;

describe("ô tính như file mẫu", () => {
  it("tổng điểm là tổng bốn ô điểm, ô trống tính 0", () => {
    const sheet = sampleSheet();
    expect(totalScore(sheet.kb1)).toBe(8);
    expect(totalScore(sheet.kb2)).toBe(5);
    expect(totalScore(emptySheet("2026-10-26").kb1)).toBe(0);
    expect(totalScore({ ...sheet.kb1, timeScore: "" })).toBe(6);
  });

  it("Đạt khi tổng từ 7 trở lên", () => {
    expect([6, 7, 12].map(isPassed)).toEqual([false, true, true]);
  });
});

describe("dropdown giống file mẫu", () => {
  it("các mục đúng thứ tự, tách theo dấu phẩy như Excel", () => {
    expect(row("trend").options).toEqual([
      "Đồng pha 3 cấp độ",
      "Đồng pha 2 cấp độ",
      "Chưa xác nhận đồng pha",
      "nhưng có dấu hiệu đảo chiều",
      "Không đồng pha",
    ]);
    expect(row("mainTrend").options).toEqual(["Lên", "Xuống", "Vùng điều chỉnh"]);
    expect(row("chart").options).toEqual(["15'", "1H", "4H", "Daily", "Weekly"]);
    expect(row("opportunity").options).toHaveLength(11);
    expect(row("signal").options).toContain("kiếm");
  });

  it("ô điểm KB1 của Biên độ, Sóng, Thời gian không có 0", () => {
    const scores = Object.fromEntries(SCORE_ROWS.map((item) => [item.key, item.scoreOptions]));
    expect(scores.trend).toEqual({ kb1: ["1", "2", "3", "0"], kb2: ["1", "2", "3", "0"] });
    for (const key of ["range", "wave", "time"]) {
      expect(scores[key]).toEqual({ kb1: ["1", "2", "3"], kb2: ["1", "2", "3", "0"] });
    }
  });

  it("form mới: Mã giao dịch là VN30, mọi ô chấm để trống", () => {
    const sheet = emptySheet("2026-12-28");
    expect(sheet).toMatchObject({ symbol: "VN30", entryDate: "2026-12-28" });
    expect(Object.values(sheet.kb1).every((value) => value === "")).toBe(true);
    expect(sheet.kb1).not.toBe(sheet.kb2);
  });
});
