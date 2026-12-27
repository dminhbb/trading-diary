import type { CSSProperties } from "react";
import { buildChart, PER_PERIOD, PERIOD, PERIODS, RISE, STEP } from "./chartData";
import styles from "./login.module.css";

const WIDTH = 1600;
const HEIGHT = 900;
const BODY_WIDTH = STEP * 0.5;
const { candles, pivots } = buildChart();
const pivotPath = pivots.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ");

// Đường giá mờ ở lớp xa hơn: một chu kỳ lặp lại theo chiều ngang.
const FAR = [380, 340, 362, 296, 318, 250, 300, 276, 352, 322];
const farPath = Array.from({ length: FAR.length * PERIODS + 1 }, (_, index) => {
  return `${index ? "L" : "M"}${index * (PERIOD / FAR.length)} ${FAR[index % FAR.length]}`;
}).join(" ");

/** Khoảng trễ âm theo vị trí trong chu kỳ, để nến thay thế nhau sau mỗi vòng cuộn vẫn đúng nhịp. */
const phase = (index: number, seconds: number): CSSProperties => ({
  animationDelay: `${-(index % PER_PERIOD) * seconds}s`,
});

/** Nền đồ thị chứng khoán trừu tượng, chỉ để trang trí. */
export function TradingBackdrop() {
  return (
    <svg
      className={styles.chart}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      style={{ "--period": `${-PERIOD}px`, "--rise": `${RISE}px` } as CSSProperties}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="td-volume" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b82f6" stopOpacity="0.75" />
          <stop offset="1" stopColor="#1d4ed8" stopOpacity="0.08" />
        </linearGradient>
        <radialGradient id="td-glow">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.25" stopColor="#7dd3fc" stopOpacity="0.9" />
          <stop offset="1" stopColor="#0866ff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className={styles.grid}>
        {Array.from({ length: 13 }, (_, index) => (
          <line key={`v${index}`} x1={index * 130 + 20} y1="0" x2={index * 130 + 20} y2={HEIGHT} />
        ))}
        {Array.from({ length: 8 }, (_, index) => (
          <line key={`h${index}`} x1="0" y1={index * 120 + 30} x2={WIDTH} y2={index * 120 + 30} />
        ))}
      </g>

      <g className={styles.farLayer}>
        <path d={farPath} />
      </g>

      <g className={styles.volumeLayer}>
        {candles.map((candle, index) => (
          <rect
            key={candle.x}
            className={styles.volume}
            style={phase(index, 0.45)}
            x={candle.x + 6}
            y={HEIGHT - candle.volume}
            width={STEP - 14}
            height={candle.volume}
            fill="url(#td-volume)"
          />
        ))}
      </g>

      <g className={styles.marketLayer}>
        {candles.map((candle, index) => {
          const up = candle.close < candle.open;
          const center = candle.x + STEP / 2;
          return (
            <g key={candle.x} className={up ? styles.up : styles.down}>
              <line x1={center} y1={candle.high} x2={center} y2={candle.low} />
              <rect
                className={styles.body}
                style={phase(index, 0.37)}
                x={center - BODY_WIDTH / 2}
                y={Math.min(candle.open, candle.close)}
                width={BODY_WIDTH}
                height={Math.max(Math.abs(candle.close - candle.open), 4)}
              />
            </g>
          );
        })}

        <path className={styles.trendLine} d={pivotPath} />
        <path className={styles.spark} d={pivotPath} pathLength={PERIODS * 1000} />
        {pivots.map((point, index) => (
          <circle
            key={point.x}
            className={styles.glow}
            style={{ animationDelay: `${-(index % ((pivots.length - 1) / PERIODS)) * 0.5}s` }}
            cx={point.x}
            cy={point.y}
            r="18"
            fill="url(#td-glow)"
          />
        ))}
      </g>
    </svg>
  );
}
