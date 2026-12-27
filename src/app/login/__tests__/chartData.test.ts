import { describe, expect, it } from "vitest";
import { buildChart, PER_PERIOD, PERIOD, PERIODS, RISE } from "../chartData";

// Đồ thị cuộn lặp vô hạn: sau một chu kỳ, mọi thứ phải trùng khít với vị trí cũ, nếu không sẽ thấy giật.
const chart = buildChart();

describe("buildChart", () => {
  it("nến sau một chu kỳ là nến cũ dời sang phải PERIOD và lên RISE", () => {
    expect(chart.candles.length).toBeGreaterThan(PER_PERIOD * (PERIODS - 1));
    chart.candles.slice(PER_PERIOD).forEach((candle, index) => {
      const earlier = chart.candles[index];
      expect(candle.x).toBeCloseTo(earlier.x + PERIOD);
      for (const key of ["open", "close", "high", "low"] as const) {
        expect(candle[key]).toBeCloseTo(earlier[key] - RISE);
      }
      expect(candle.volume).toBe(earlier.volume);
    });
  });

  it("bấc nến luôn bao trọn thân nến (trục y hướng xuống)", () => {
    for (const { open, close, high, low } of chart.candles) {
      expect(high).toBeLessThan(Math.min(open, close));
      expect(low).toBeGreaterThan(Math.max(open, close));
    }
  });

  it("có cả nến tăng và nến giảm", () => {
    const rising = chart.candles.filter((candle) => candle.close < candle.open).length;
    expect(rising).toBeGreaterThan(0);
    expect(rising).toBeLessThan(chart.candles.length);
  });

  it("đường nối đỉnh đáy lặp đúng chu kỳ và kéo dài hết vùng cuộn", () => {
    const perPeriod = (chart.pivots.length - 1) / PERIODS;
    expect(Number.isInteger(perPeriod)).toBe(true);
    chart.pivots.slice(perPeriod).forEach((point, index) => {
      expect(point.x).toBeCloseTo(chart.pivots[index].x + PERIOD);
      expect(point.y).toBeCloseTo(chart.pivots[index].y - RISE);
    });
    expect(chart.pivots.at(-1)?.x).toBe(PERIOD * PERIODS);
  });
});
