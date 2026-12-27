import { describe, expect, it } from "vitest";
import { tradeOutcome } from "@/lib/journal/fields";
import { formatNumber, parseNumber } from "@/lib/journal/number-format";

describe("parseNumber (kiểu Việt Nam)", () => {
  it.each([
    ["", null],
    ["  ", null],
    ["79277", 79277],
    ["79.277", 79277],
    ["79.277,00", 79277],
    ["100.000.000", 100000000],
    ["1,0856", 1.0856],
    ["1.0856", 1.0856],
    ["2350.5", 2350.5],
    ["0.786", 0.786],
    ["0,5", 0.5],
    ["-1,5", -1.5],
    ["-1.000,25", -1000.25],
  ])("%j → %s", (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });

  it.each(["abc", "1,2,3", "1.00,5", "12..5", "1e5", "-", ","])("%j không phải số", (text) => {
    expect(parseNumber(text)).toBeNaN();
  });
});

describe("formatNumber", () => {
  it("giá và tiền hiện tối thiểu 2 số lẻ, không làm mất số lẻ của giá", () => {
    expect(formatNumber(79277, "price")).toBe("79.277,00");
    expect(formatNumber(1.08567, "price")).toBe("1,08567");
    expect(formatNumber(100000000, "money")).toBe("100.000.000,00");
  });

  it("% và R chỉ hiện số lẻ khi có", () => {
    expect(formatNumber(1, "percent")).toBe("1");
    expect(formatNumber(0.5, "percent")).toBe("0,5");
    expect(formatNumber(-1.25, "r")).toBe("-1,25");
  });

  it("định dạng rồi đọc lại ra đúng số cũ", () => {
    for (const value of [1085, 1.085, 0.00001234, 93099.5]) {
      expect(parseNumber(formatNumber(value, "price"))).toBe(value);
    }
  });
});

describe("tradeOutcome (công thức cột Kết quả lệnh)", () => {
  it.each([
    [null, "Đang mở/Chờ"],
    [2.5, "Thắng"],
    [-1, "Thua"],
    [0, "Hòa"],
  ])("R = %s → %s", (result, expected) => {
    expect(tradeOutcome(result)).toBe(expected);
  });
});
