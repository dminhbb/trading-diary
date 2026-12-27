/** Trả về URL database test; từ chối database không kết thúc bằng `_test` vì test xoá sạch dữ liệu. */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Thiếu TEST_DATABASE_URL trong .env.local (xem .env.example).");
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL phải trỏ tới database có tên kết thúc bằng _test.");
  }
  return url;
}
