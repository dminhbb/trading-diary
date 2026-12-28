import { z } from "zod";
import { SCENARIO_FIELDS, type ScenarioField } from "./template";

// Chỉ chặn hình dạng và độ lớn; luật từng ô nằm ở service.
const cell = z.string().max(2000);
const scenario = z.strictObject(
  Object.fromEntries(SCENARIO_FIELDS.map((key) => [key, cell])) as Record<ScenarioField, typeof cell>,
);

export const sheetInput = z.strictObject({ symbol: cell, entryDate: cell, kb1: scenario, kb2: scenario });
