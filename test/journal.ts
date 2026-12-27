// Dữ liệu nhật ký giả lập cho test.
import type { Pool } from "pg";
import type { JournalInput } from "@/lib/journal/fields";

export async function catalogId(db: Pool, catalog: string, name: string): Promise<number> {
  const { rows } = await db.query<{ id: number }>("SELECT id FROM catalog_items WHERE catalog = $1 AND name = $2", [
    catalog,
    name,
  ]);
  if (rows.length === 0) throw new Error(`Chưa có mục ${catalog}/${name}`);
  return rows[0].id;
}

export async function sampleEntry(db: Pool, overrides: Partial<JournalInput> = {}): Promise<JournalInput> {
  return {
    entryDate: "2026-09-17",
    symbolId: await catalogId(db, "symbol", "BTCUSD"),
    timeframeId: await catalogId(db, "timeframe", "H4"),
    directionId: await catalogId(db, "direction", "Mua"),
    setupId: await catalogId(db, "setup", "Breakout"),
    trendId: null,
    pricePositionId: null,
    scenario: "Kịch bản mẫu: giá phá đường xu hướng giảm.",
    confirmation: null,
    entryPrice: 100.5,
    stopLoss: 95,
    takeProfit: 120,
    capital: 1000000,
    riskPercent: 1,
    resultR: null,
    planAdherenceId: null,
    decisionQualityId: null,
    mistakeGroupId: null,
    mistakeDetail: null,
    emotionId: null,
    lesson: null,
    insight: null,
    realization: null,
    nextAction: null,
    imageLink: null,
    ...overrides,
  };
}
