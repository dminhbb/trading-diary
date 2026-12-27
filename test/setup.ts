import { testDatabaseUrl } from "./test-database-url";

// Trong test, ứng dụng luôn trỏ vào database test ở máy này, kể cả khi .env.local đang đặt DB_MODE=supabase.
process.env.DB_MODE = "local";
process.env.LOCAL_DATABASE_URL = testDatabaseUrl();
