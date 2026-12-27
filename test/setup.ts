import { testDatabaseUrl } from "./test-database-url";

// Code ứng dụng đọc DATABASE_URL: trong test nó luôn trỏ vào database test.
process.env.DATABASE_URL = testDatabaseUrl();
