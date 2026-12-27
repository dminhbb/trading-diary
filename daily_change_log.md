# Daily change log

## 2026-12-27

- **Chuẩn hoá giao diện** (`REQ-20261227-10`): cài skill `design-taste-frontend` bản chỉ có hướng dẫn (bỏ hook, script, ảnh) vào `.claude/skills/`; màu chuyển hết về token, thêm `PageHeader` và `TableAction`, một kiểu vòng focus, nút cao 44px trên màn hình cảm ứng, liên kết "Bỏ qua menu", nhãn "Password" thành "Mật khẩu".
- **Cỡ chữ và logo** (`REQ-20261227-09`): `--text-app` từ 11.5px lên 12.5px; logo và favicon là icon Phosphor `CurrencyCircleDollar`.
- **Font** (`REQ-20261227-08`): toàn ứng dụng dùng Segoe UI (font hệ thống) thay Geist.
- **Nền trang đăng nhập** (`REQ-20261227-07`): mesh gradient đen và xanh blue, đồ thị chứng khoán trừu tượng chuyển động chậm thay các hình khối màu.
- **Menu và popup** (`REQ-20261227-06`): menu tối đa 3 cấp, cấp 2–3 nằm trong popout panel; tách `ContentPopup` và `MessagePopup`; đổi mật khẩu mở trong popup.
- **Giao diện đăng nhập** (`REQ-20261227-05`): nền mesh gradient có hình khối chuyển động chậm, form trong thẻ kính mờ, ô nhập đổi màu khi focus (`login.module.css`); ghi ngoại lệ vào `brd/09`. Sửa lỗi thẻ tràn màn hình điện thoại ở `/login` và `/change-password`.
- **Form đăng nhập** (`REQ-20261227-04`): ô ghi nhớ chỉ còn chữ "Ghi nhớ đăng nhập", bỏ ghi chú thời gian; thời gian giữ phiên không đổi. Tạo tài khoản `admin` (ADMIN) trên database local.
- **Tài liệu BRD** (`REQ-20261227-02`): thêm `brd/05-auth-rbac-user-management.md` và `brd/09-ui-ux-prototypes.md`, lược từ dự án khác; các mục ghi "(đề xuất)" còn chờ xác nhận.
- **Cơ sở dữ liệu** (`REQ-20261227-02`): tạo database và role `trading_diary` trên PostgreSQL portable; kết nối qua `DATABASE_URL`, mẫu ở `.env.example`. Chưa có bảng.
- **Chốt role** (`REQ-20261227-02`): chỉ có `ADMIN` và `USER`; `ADMIN` quản lý tài khoản, không xem dữ liệu giao dịch của người khác. Các mục "(đề xuất)" trong `brd/05` đã được xác nhận.
- **Đăng nhập và quản lý user** (`REQ-20261227-03`): đăng nhập bằng username, đổi mật khẩu tạm, trang chủ có sidebar Settings, CRUD user tại `/user-management`; bảng `users`/`sessions`/`audit_logs`; thêm Vitest, `npm run db:migrate`, `npm run admin:create` và security header.
- **Khởi tạo dự án** (`REQ-20261227-01`): tạo khung Next.js (App Router, TypeScript, Tailwind CSS, ESLint) và cấu hình chạy dev server `.claude/launch.json`.
- **Quy trình phát triển** (`REQ-20261227-01`): thêm `AGENTS.md`, `CODING_STANDARD_AI.md`, `QUY_TRINH_PHAT_TRIEN.md`, lược từ dự án khác cho phù hợp và chuyển sang TDD (viết test trước khi code).
