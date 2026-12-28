import { Fragment } from "react";
import {
  resultLabel,
  SCENARIO_KEYS,
  SCENARIO_TITLES,
  type ScenarioField,
  type ScenarioKey,
  SCORE_ROWS,
  SETUP_ROWS,
  type SheetInput,
  SYMBOL_MAX_LENGTH,
  TEXT_MAX_LENGTH,
  TEXT_ROWS,
  totalScore,
} from "@/lib/scorecard/template";
import { displayDate } from "@/lib/journal/form";
import { SelectCell, TextCell } from "./SheetCells";

interface SheetTableProps {
  values: SheetInput;
  readOnly: boolean;
  onChange: (values: SheetInput) => void;
}

/** Độ rộng cột B–G theo file Excel. */
const COLUMN_WIDTHS = ["8%", "20.5%", "21.5%", "14%", "21%", "15%"];
/** Căn lề các dòng 14–18 như file mẫu. */
const TEXT_STYLE: Record<(typeof TEXT_ROWS)[number]["key"], string> = {
  plan: "text-center font-bold",
  violation: "text-left",
  formula: "text-left",
  volume: "text-center",
  note: "text-left font-bold",
};

const CELL = "border border-ink/30 p-0 align-middle";
const PADDING = "px-[0.5em] py-[0.35em]";
const LABEL = `${CELL} ${PADDING} text-center`;
const INPUT = `${CELL} bg-sheet-input`;
/** Cả dòng Tổng điểm: nền trắng, chữ navy đậm. */
const TOTAL = `${LABEL} bg-panel font-bold text-nav`;

/** Bảng chấm điểm, bố trí như vùng B2:G18 của file mẫu. */
export function SheetTable({ values, readOnly, onChange }: SheetTableProps) {
  const set = (scenario: ScenarioKey, field: ScenarioField) => (value: string) =>
    onChange({ ...values, [scenario]: { ...values[scenario], [field]: value } });
  const cell = (scenario: ScenarioKey, field: ScenarioField, label: string) => ({
    label: `${label} – ${SCENARIO_TITLES[scenario]}`,
    value: values[scenario][field],
    readOnly,
    onChange: set(scenario, field),
  });

  return (
    <div className="card min-h-0 flex-1 p-3">
      <div className="h-full overflow-auto [container-type:size]">
      <table className="sheet-table">
        <colgroup>
          {COLUMN_WIDTHS.map((width, index) => (
            <col key={index} style={{ width }} />
          ))}
        </colgroup>
        <tbody>
          <tr className="bg-sheet-header">
            <th colSpan={2} scope="row" className={LABEL}>
              Mã giao dịch
            </th>
            <td colSpan={4} className={INPUT}>
              {readOnly ? (
                <p className={`${PADDING} text-center font-bold`}>{values.symbol}</p>
              ) : (
                <input
                  aria-label="Mã giao dịch"
                  className="sheet-cell font-bold"
                  required
                  maxLength={SYMBOL_MAX_LENGTH}
                  value={values.symbol}
                  onChange={(event) => onChange({ ...values, symbol: event.target.value })}
                />
              )}
            </td>
          </tr>
          <tr>
            <th colSpan={2} scope="row" className={LABEL}>
              Ngày
            </th>
            <td colSpan={4} className={INPUT}>
              {readOnly ? (
                <p className={`${PADDING} text-center font-bold`}>{displayDate(values.entryDate)}</p>
              ) : (
                // Ô ngày của trình duyệt hiển thị theo ngôn ngữ máy; khi không chọn thì phủ dd/mm/yyyy như file mẫu.
                <div className="relative">
                  <input
                    type="date"
                    aria-label="Ngày"
                    className="sheet-cell peer font-bold text-transparent focus:text-ink"
                    required
                    value={values.entryDate}
                    onChange={(event) => onChange({ ...values, entryDate: event.target.value })}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 grid place-items-center font-bold peer-focus:hidden"
                  >
                    {values.entryDate && displayDate(values.entryDate)}
                  </span>
                </div>
              )}
            </td>
          </tr>
          <tr>
            <th colSpan={2} scope="col" className={LABEL}>
              Tiêu chí
            </th>
            {SCENARIO_KEYS.map((key) => (
              <Fragment key={key}>
                <th scope="col" className={LABEL}>
                  Nội dung
                </th>
                <th scope="col" className={LABEL}>
                  {SCENARIO_TITLES[key]}
                </th>
              </Fragment>
            ))}
          </tr>

          {SCORE_ROWS.map((row) => (
            <tr key={row.key}>
              <th colSpan={2} scope="row" className={`${LABEL} font-normal`}>
                {row.label}
              </th>
              {SCENARIO_KEYS.map((key) => (
                <Fragment key={key}>
                  <td className={INPUT}>
                    <SelectCell {...cell(key, row.key, row.label)} options={row.options} />
                  </td>
                  <td className={INPUT}>
                    <SelectCell {...cell(key, `${row.key}Score`, `Điểm ${row.label}`)} options={row.scoreOptions[key]} />
                  </td>
                </Fragment>
              ))}
            </tr>
          ))}

          <tr>
            <th colSpan={2} scope="row" className={TOTAL}>
              Tổng điểm
            </th>
            {SCENARIO_KEYS.map((key) => {
              const total = totalScore(values[key]);
              return (
                <Fragment key={key}>
                  <td className={TOTAL} data-testid={`result-${key}`}>
                    {resultLabel(total)}
                  </td>
                  <td className={TOTAL} data-testid={`total-${key}`}>
                    {total}
                  </td>
                </Fragment>
              );
            })}
          </tr>

          {SETUP_ROWS.map((row) => (
            <tr key={row.key}>
              <th colSpan={2} scope="row" className={`${LABEL} font-normal`}>
                {row.label}
              </th>
              {SCENARIO_KEYS.map((key) => (
                <Fragment key={key}>
                  <td className={INPUT}>
                    <SelectCell {...cell(key, row.key, row.label)} options={row.options} />
                  </td>
                  <td className={INPUT}>
                    <TextCell
                      {...cell(key, `${row.key}Note`, `Ghi chú ${row.label}`)}
                      className="text-center"
                      maxLength={TEXT_MAX_LENGTH}
                    />
                  </td>
                </Fragment>
              ))}
            </tr>
          ))}

          {TEXT_ROWS.map((row, index) => (
            <tr key={row.key}>
              {/* B14:B17 gộp dọc; dòng cuối của file không có nhãn. */}
              {index === 0 && (
                <th rowSpan={TEXT_ROWS.length - 1} scope="rowgroup" className={`${LABEL} font-normal`}>
                  Diễn giải Kịch bản
                </th>
              )}
              {row.label ? (
                <th scope="row" className={`${LABEL} font-normal`}>
                  {row.label}
                </th>
              ) : (
                <td colSpan={2} className={CELL} />
              )}
              {SCENARIO_KEYS.map((key) => (
                <td key={key} colSpan={2} className={INPUT}>
                  <TextCell
                    {...cell(key, row.key, row.label || "Ghi chú lệnh")}
                    className={TEXT_STYLE[row.key]}
                    maxLength={TEXT_MAX_LENGTH}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
