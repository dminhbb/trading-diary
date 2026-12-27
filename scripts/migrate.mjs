// Dùng: npm run db:migrate            (database chính)
//       npm run db:migrate -- --test  (database test)
//       thêm --down để rollback migration mới nhất
import { migrateDown, migrateUp } from "./migrate-lib.mjs";

const args = process.argv.slice(2);
const variable = args.includes("--test") ? "TEST_DATABASE_URL" : "DATABASE_URL";
const connectionString = process.env[variable];

if (!connectionString) {
  console.error(`Thiếu biến môi trường ${variable} (xem .env.example).`);
  process.exit(1);
}

if (args.includes("--down")) {
  const name = await migrateDown(connectionString);
  console.log(name ? `Đã rollback ${name}` : "Không có migration nào để rollback.");
} else {
  const names = await migrateUp(connectionString);
  console.log(names.length > 0 ? `Đã chạy: ${names.join(", ")}` : "Database đã mới nhất.");
}
