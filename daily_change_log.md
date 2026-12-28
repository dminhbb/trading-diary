# Daily change log

## 2026-12-28

- **Form chấm điểm** (`REQ-20261228-02`): bảng co giãn vừa cửa sổ trình duyệt (chỉ cuộn khi cửa sổ quá nhỏ), ô nhập nền xám nhạt, dòng Tổng điểm nền trắng chữ navy đậm. Chưa commit.
- **Bảng chấm điểm** (`REQ-20261228-01`): trang `/bangchamdiem` theo file mẫu B2:G18 (ô vàng nhập, ô xanh tự tính, Đạt khi tổng ≥ 7), mã đợt 5 ký tự, chia sẻ chỉ xem như nhật ký (phần chia sẻ chuyển sang dùng chung ở `lib/sharing.ts`). Chưa có chức năng xoá đợt. Migration `20261228a` đã chạy trên database local và Supabase (theo yêu cầu của chủ sản phẩm); chưa commit.

## 2026-12-27

- Đã chạy migration `20261227e` (`REQ-20261227-18`, bảng `feedback`) lên Supabase theo yêu cầu của chủ sản phẩm; code đã được commit và push (`4652dfa`).
- **Góp ý kiến** (`REQ-20261227-18`): icon trên nút tài khoản mở `/feedback`. User gửi ý kiến (tối đa 1000 ký tự); admin xem bảng, sửa nội dung và trạng thái trong popup, xoá hẳn có xác nhận. Không lưu người gửi. Migration `20261227e` mới chạy trên database local, chưa chạy trên Supabase: phải chạy trước khi push.
- **Phản hồi giao diện** (`REQ-20261227-17`): khung chờ có vệt sáng ở form, popup chi tiết, Danh mục; trang 404 riêng; nút "Hoàn tác" sau khi chuyển nhật ký vào Thùng rác. Ý tưởng chuyển thể từ Fragma UI (MIT), viết lại theo token và icon của ứng dụng, không thêm thư viện. Không đổi API hay schema.
- **Nhật ký giao dịch** (`REQ-20261227-16`): CRUD nhật ký theo file mẫu (form 4 section, popup chi tiết), 10 danh mục dropdown kèm màn quản lý cho admin, chia sẻ toàn bộ nhật ký ở chế độ chỉ xem, thùng rác. Migration `20261227c`, `20261227d` đã chạy trên database local và Supabase; code chưa commit, chưa push.
- **Sửa lỗi bước deploy trên Cloudflare** (`REQ-20261227-15`): thêm `localConnectionString` giả cho Hyperdrive trong `wrangler.jsonc`, vì lệnh deploy của OpenNext dựng thử binding và báo lỗi khi không có.
- **Giảm CPU cho Cloudflare gói miễn phí** (`REQ-20261227-14`): băm mật khẩu bằng scrypt chi phí thấp thay bcrypt cost 12 (khoảng 280 ms xuống 2 ms), hash cũ tự chuyển khi đăng nhập đúng; trên Workers các truy vấn trong một request dùng lại kết nối.
- **Sửa lỗi 1101 trên Cloudflare** (`REQ-20261227-13`): tắt `cacheComponents` (làm Worker treo), nối database qua Hyperdrive với mỗi request một kết nối, thêm `wrangler.jsonc`, `open-next.config.ts`, chép đủ `pg-cloudflare` vào bản build. Đã chạy được trên runtime Workers ở máy; chưa deploy.
- **Đưa dữ liệu lên Supabase** (`REQ-20261227-12`): chạy migration `20261227a`, `20261227b` trên Supabase và chép 3 user từ DB local (`audit_logs` trống, không chép `sessions`). Kết nối qua Session pooler vì địa chỉ kết nối trực tiếp chỉ có IPv6. Bản deploy trên Cloudflare còn lỗi 500, chưa sửa.
- **Chọn database** (`REQ-20261227-11`): `DB_MODE=local|supabase` trong `.env.local`; `DATABASE_URL` đổi tên thành `LOCAL_DATABASE_URL`. Migration `20261227b` bật Row Level Security cho mọi bảng để Data API của Supabase không đọc được. Test chỉ chạy trên database ở localhost. Chưa kết nối Supabase, chờ thông số.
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
