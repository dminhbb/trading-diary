// Dùng: npm run db:migrate            (database chính: local hoặc Supabase theo DB_MODE)
//       npm run db:migrate -- --test  (database test, luôn ở máy này)
//       thêm --down để rollback migration mới nhất
import { databaseConfig } from "./db-config.mjs";
import { migrateDown, migrateUp } from "./migrate-lib.mjs";

const args = process.argv.slice(2);

function resolveTarget() {
  if (args.includes("--test")) {
    const connectionString = process.env.TEST_DATABASE_URL;
    if (!connectionString) throw new Error("Thiếu biến môi trường TEST_DATABASE_URL (xem .env.example).");
    return { mode: "test", connectionString };
  }
  return databaseConfig();
}

let target;
try {
  target = resolveTarget();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const { mode, ...connection } = target;
console.log(`Database: ${mode} (${new URL(connection.connectionString).host})`);

if (args.includes("--down")) {
  const name = await migrateDown(connection);
  console.log(name ? `Đã rollback ${name}` : "Không có migration nào để rollback.");
} else {
  const names = await migrateUp(connection);
  console.log(names.length > 0 ? `Đã chạy: ${names.join(", ")}` : "Database đã mới nhất.");
}
