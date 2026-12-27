import { migrateUp } from "../scripts/migrate-lib.mjs";
import { testDatabaseUrl } from "./test-database-url";

export default async function setup(): Promise<void> {
  await migrateUp(testDatabaseUrl());
}
