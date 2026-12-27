# 05 — Đăng nhập, phân quyền và quản lý user

> Lược từ BRD của một dự án khác cho phù hợp Trading Diary. Hai role và nguyên tắc phân quyền dữ liệu
> (mục 1, 2) được chủ sản phẩm chốt ngày 2026-12-27.
>
> **Đã làm** (`REQ-20261227-03`): mục 3, 5–7, 10 (trừ xử lý request), 11 (CRUD), 12. **Chưa làm:** mục 8, 9 và hai
> tab ở mục 11.

## 1. Role

| Role | Phạm vi |
|---|---|
| `ADMIN` | Quản lý user: tạo, sửa, kích hoạt/khoá, duyệt đăng ký, cấp lại mật khẩu |
| `USER` | Dùng ứng dụng với dữ liệu của chính mình |

## 2. Nguyên tắc phân quyền dữ liệu

- Mỗi user chỉ xem và sửa được nhật ký giao dịch của chính mình. Mọi API dữ liệu phải kiểm tra chủ sở hữu
  ở phía server.
- `ADMIN` quản lý tài khoản, không mặc nhiên được xem dữ liệu giao dịch của user khác.

## 3. Local authentication

Giai đoạn đầu dùng tài khoản local, đăng nhập bằng **username** (không dùng email).

- Username chỉ gồm `a-z`, `A-Z`, `0-9`, dài 3–32 ký tự; không phân biệt hoa thường.

- Hash mật khẩu bằng scrypt chi phí thấp (N=1024, r=8, p=1), salt riêng cho từng mật khẩu. Chủ sản phẩm chốt
  2026-12-27: đây là ứng dụng cá nhân, cần chạy được trong 10 ms CPU của Cloudflare Workers gói miễn phí; chấp nhận
  việc lộ database thì mật khẩu yếu dễ bị dò ra hơn. Hash bcrypt cũ được thay khi người đó đăng nhập đúng trên máy.
- Không lưu và không log mật khẩu plaintext.
- User có trạng thái active/inactive.
- Có audit log cho thao tác cấp lại mật khẩu.

## 4. Module hoá Authentication

Đăng nhập được thiết kế dạng provider để sau này thay được bằng SSO.

```ts
interface AuthProvider {
  login(username: string, password: string): Promise<AuthResult>;
  logout(sessionId: string): Promise<void>;
  getUserProfile(userId: string): Promise<AuthUserProfile>;
  changePassword?(userId: string, newPassword: string): Promise<void>;
}
```

Giai đoạn đầu chỉ có `LocalAuthProvider`.

## 5. Login form

- Username.
- Password.
- Checkbox `Ghi nhớ đăng nhập`, mặc định tick sẵn; không ghi chú thời gian giữ đăng nhập trên form (xem mục 6).
- Nút `Đăng nhập`.
- Link `Request change password`.
- Không hiển thị dòng phụ về authentication provider ở cuối form.

## 6. Session

| Ghi nhớ đăng nhập | Thời gian giữ đăng nhập |
|---|---:|
| Tick | 99 giờ |
| Không tick | 2 giờ |

- Session tự hết hạn sau thời gian tương ứng và được lưu trong database.
- Cookie session: `HttpOnly`, `SameSite=Lax`, `Secure` trên production.

## 7. Lỗi đăng nhập

Giao diện được phép báo riêng "sai username" hoặc "sai mật khẩu". Cách này cho phép dò ra username đã tồn tại,
nên bắt buộc rate limit đăng nhập. Nếu ứng dụng mở ra Internet, cân nhắc gộp thành một thông báo chung.

## 8. Request change password

Bấm `Request change password` mở popup gồm:

- Thông báo ngắn: hệ thống sẽ tạo yêu cầu cấp lại mật khẩu để Admin xử lý.
- CAPTCHA.
- Nút `Gửi` và `Hủy`.

Gửi với CAPTCHA hợp lệ thì hệ thống tạo password reset request. User không phải nhập thêm thông tin nào
ngoài username đã nhập ở màn đăng nhập.

## 9. Đăng ký và duyệt

- User tự đăng ký được tạo ở trạng thái inactive, chờ Admin duyệt.
- Duyệt là chuyển user sang active.

## 10. Cấp lại mật khẩu

Admin cấp lại mật khẩu trên màn hình User Management:

- Tạo mật khẩu mới, lưu hash vào database.
- Hiển thị mật khẩu tạm cho Admin và bắt user đổi ở lần đăng nhập kế tiếp.
- Ghi audit log.
- Đánh dấu password reset request đã xử lý.

## 11. User Management

Màn hình `/user-management` (menu Settings → Quản lý user) và API `/api/users`, chỉ dành cho `ADMIN`:

- Tạo, cập nhật user.
- Active/inactive user.
- Gán role.
- Cấp lại mật khẩu.
- Tab yêu cầu cấp lại mật khẩu và tab duyệt đăng ký mới, có badge số việc đang chờ.

## 12. API user hiện tại

`GET /api/auth/me` là nơi duy nhất để kiểm tra đăng nhập và lấy thông tin user hiện tại:

- Chưa đăng nhập: HTTP `401` `{ authenticated: false, error }`.
- Đã đăng nhập: HTTP `200` `{ authenticated: true, user }`, `user` gồm `id`, `username`, `fullName`, `role`,
  `isActive`, `mustChangePassword`, `lastLoginAt`, `createdAt`, `updatedAt`.
- Không bao giờ trả mật khẩu hay mật khẩu đã hash.
- Phía server dùng một hàm chung (`getCurrentUser` / `requireUser`), không tự query lại bảng `users`.

## 13. Acceptance criteria

```gherkin
Given user không chọn Ghi nhớ đăng nhập
When đăng nhập thành công
Then session hết hạn sau 2 giờ
```

```gherkin
Given user chọn Ghi nhớ đăng nhập
When đăng nhập thành công
Then session hết hạn sau 99 giờ
```

```gherkin
Given user click Request change password
When popup mở ra
Then popup chỉ yêu cầu CAPTCHA
And có nút Gửi và nút Hủy
```

```gherkin
Given user A đã đăng nhập
When user A truy cập bản ghi giao dịch của user B
Then API từ chối
```
