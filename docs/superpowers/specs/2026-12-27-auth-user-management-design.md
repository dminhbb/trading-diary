# Đăng nhập và quản lý user — thiết kế (REQ-20261227-03)

Chủ sản phẩm duyệt ngày 2026-12-27, với điều chỉnh: **đăng nhập bằng username, không dùng email**.

## Mục tiêu

Đăng nhập, vào trang chủ có left panel (Settings → Quản lý user), và CRUD user tại `/user-management`.
Nền tảng theo `brd/05` và `brd/09`.

## Phương án

| Phương án | Đánh đổi | Kết luận |
|---|---|---|
| `pg`, migration SQL, tự quản session trong DB | Có `.down.sql`, ít phụ thuộc; viết SQL tay | **Chọn** |
| Drizzle ORM | Query có type; không tự sinh rollback | Bỏ |
| Auth.js | Credentials không hỗ trợ session lưu DB | Bỏ |

## Đường dẫn

| Trang | Ai vào được |
|---|---|
| `/login` | Mọi người |
| `/change-password` | Đã đăng nhập (bắt buộc khi dùng mật khẩu tạm) |
| `/` | Đã đăng nhập |
| `/user-management` | `ADMIN` |

API: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`,
`GET|POST /api/users`, `PATCH|DELETE /api/users/{id}`, `POST /api/users/{id}/reset-password`.

## Quy tắc

- Username: chỉ `a-z A-Z 0-9`, 3–32 ký tự; không phân biệt hoa thường khi đăng nhập và khi kiểm tra trùng.
- Mật khẩu: 8–72 byte, hash bcrypt (cost 12).
- Session: token ngẫu nhiên trong cookie `td_session` (`HttpOnly`, `SameSite=Lax`, `Secure` ở production),
  DB chỉ lưu SHA-256 của token. Tick "Ghi nhớ" giữ 99 giờ, không tick 2 giờ.
- Sai mật khẩu 5 lần liên tiếp thì khoá tài khoản 15 phút. Thêm giới hạn 20 lần sai / 15 phút theo địa chỉ
  client (lưu trong bộ nhớ).
- Báo riêng "Sai username" và "Sai mật khẩu" (theo `brd/05` mục 7).
- User mới và user được cấp lại mật khẩu nhận mật khẩu tạm do hệ thống sinh, hiển thị một lần, và phải đổi
  ở lần đăng nhập kế tiếp.
- `ADMIN` không tự xoá, khoá, hạ role hay cấp lại mật khẩu của mình; luôn còn ít nhất một admin active.
- Khoá user hoặc cấp lại mật khẩu thì xoá mọi session của user đó. Đổi mật khẩu thì xoá các session khác.
- Cấp lại mật khẩu có ghi audit log.
- Xoá user là xoá hẳn, có hộp thoại xác nhận.
- Request thay đổi dữ liệu từ origin khác bị từ chối.
- `USER` không thấy menu Settings → Quản lý user và bị từ chối ở server.

## Giao diện

Theo `brd/09`, chỉ Light: sidebar thu gọn 72px (mặc định) / mở rộng 256px, drawer dưới `lg`; bảng có tìm
kiếm, reset, sắp xếp, phân trang; popup dùng chung một khung, không dùng `confirm()` của trình duyệt.

## Ngoài phạm vi

Tự đăng ký và duyệt, yêu cầu cấp lại mật khẩu có CAPTCHA, chế độ Dark, trang Thông tin cá nhân.
