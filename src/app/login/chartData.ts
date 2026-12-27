// Dữ liệu giả lập cho đồ thị trang trí ở trang đăng nhập (không phải giá thật).
// Toạ độ theo viewBox SVG, trục y hướng xuống. Đồ thị có xu hướng đi lên và lặp theo chu kỳ, nên khi cuộn
// sang trái một PERIOD đồng thời hạ xuống một RISE thì khung nhìn trùng khít với lúc đầu.

export const STEP = 40;
export const PER_PERIOD = 20;
export const PERIOD = STEP * PER_PERIOD;
/** Số chu kỳ được vẽ: đủ phủ khung 1600 cộng thêm một chu kỳ đang cuộn. */
export const PERIODS = 3;
export const RISE = 224;
const BASE = 690;

// Độ lệch giá đóng cửa so với đường xu hướng (âm là cao hơn).
const CLOSE = [0, 34, 52, 18, -6, 26, 44, 10, -38, -52, -30, -8, 22, 40, 6, -24, -46, -18, 8, -4];
const WICK_UP = [14, 30, 10, 22, 46, 12, 18, 34, 16, 26, 12, 54, 20, 14, 38, 10, 28, 16, 44, 18];
const WICK_DOWN = [24, 12, 36, 16, 10, 40, 14, 20, 30, 12, 48, 16, 10, 32, 18, 26, 12, 42, 14, 22];
const VOLUME = [150, 110, 84, 62, 76, 112, 142, 96, 66, 54, 70, 102, 128, 160, 134, 90, 72, 104, 168, 196];
// [vị trí nến trong chu kỳ, khoảng cách bên dưới đường xu hướng]: xen kẽ đáy và đỉnh.
const PIVOTS = [
  [0, 130],
  [3, 200],
  [5, 110],
  [8, 165],
  [11, 60],
  [14, 180],
  [16, 100],
  [18, 140],
] as const;

export interface Candle {
  x: number;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
}

const trend = (x: number) => BASE - (RISE / PERIOD) * x;

function closeAt(index: number): number {
  return trend(index * STEP) + CLOSE[((index % PER_PERIOD) + PER_PERIOD) % PER_PERIOD];
}

export function buildChart(): { candles: Candle[]; pivots: { x: number; y: number }[] } {
  const candles = Array.from({ length: PER_PERIOD * PERIODS }, (_, index) => {
    const slot = index % PER_PERIOD;
    const open = closeAt(index - 1);
    const close = closeAt(index);
    return {
      x: index * STEP,
      open,
      close,
      high: Math.min(open, close) - WICK_UP[slot],
      low: Math.max(open, close) + WICK_DOWN[slot],
      volume: VOLUME[slot],
    };
  });

  const pivot = (x: number, offset: number) => ({ x, y: trend(x) + offset });
  const pivots = Array.from({ length: PERIODS }, (_, period) =>
    PIVOTS.map(([slot, offset]) => pivot(period * PERIOD + slot * STEP, offset)),
  ).flat();
  pivots.push(pivot(PERIODS * PERIOD, PIVOTS[0][1]));

  return { candles, pivots };
}
