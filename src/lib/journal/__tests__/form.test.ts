import { describe, expect, it } from "vitest";
import { type CatalogItem, JOURNAL_FIELDS } from "@/lib/journal/fields";
import { displayDate, displayValue, emptyForm, type FormValues, fromForm, toForm } from "@/lib/journal/form";

const field = (key: string) => JOURNAL_FIELDS.find((item) => item.key === key)!;
const items: CatalogItem[] = [{ id: 7, catalog: "symbol", name: "BTCUSD", isActive: false }];

const filled = (values: Partial<FormValues> = {}): FormValues => ({
  ...emptyForm("2026-12-27"),
  symbolId: "7",
  directionId: "8",
  ...values,
});

describe("form nhật ký", () => {
  it("form mới có sẵn ngày hôm nay, các ô khác trống", () => {
    const form = emptyForm("2026-12-27");

    expect(form.entryDate).toBe("2026-12-27");
    expect(Object.values(form).filter(Boolean)).toEqual(["2026-12-27"]);
  });

  it("đổi chữ trong ô thành dữ liệu gửi lên: số kiểu Việt Nam, ô trống là null", () => {
    const result = fromForm(filled({ entryPrice: "79.277", capital: "100.000.000", riskPercent: "0,5", scenario: "  " }));

    expect(result).toMatchObject({
      input: {
        entryDate: "2026-12-27",
        symbolId: 7,
        directionId: 8,
        entryPrice: 79277,
        capital: 100000000,
        riskPercent: 0.5,
        stopLoss: null,
        scenario: null,
        setupId: null,
      },
    });
  });

  it("báo lỗi theo từng ô", () => {
    const result = fromForm(filled({ symbolId: "", entryPrice: "abc", riskPercent: "6", resultR: "-21" }));

    expect(result).toEqual({
      errors: {
        symbolId: "Không được để trống.",
        entryPrice: "Không phải là số.",
        riskPercent: "Phải từ 0 đến 5.",
        resultR: "Phải từ -20 đến 20.",
      },
    });
  });

  it("mở để sửa rồi lưu lại không làm đổi giá trị", () => {
    const first = fromForm(filled({ entryPrice: "1,08567", capital: "1.000.000", resultR: "-1,25", lesson: "A" }));
    if (!("input" in first)) throw new Error("form mẫu phải hợp lệ");

    expect(toForm(first.input).capital).toBe("1.000.000,00");
    expect(fromForm(toForm(first.input))).toEqual(first);
  });

  it("hiển thị giá trị như file mẫu", () => {
    const entry = { entryDate: "2026-09-17", symbolId: 7, capital: 100000000, riskPercent: 1, stopLoss: null };
    const show = (key: string) => displayValue(field(key), entry[key as keyof typeof entry] ?? null, items);

    expect(show("entryDate")).toBe("17/09/2026");
    expect(show("symbolId")).toBe("BTCUSD");
    expect(show("capital")).toBe("100.000.000,00");
    expect(show("riskPercent")).toBe("1%");
    expect(show("stopLoss")).toBeNull();
    expect(displayDate("2026-01-05")).toBe("05/01/2026");
  });
});
