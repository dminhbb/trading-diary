<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# BẮT BUỘC — đọc QUY_TRINH_PHAT_TRIEN.md trước khi làm bất kỳ thay đổi nào

Mọi thay đổi code/schema/config trên repo này phải đi theo **9 bước bắt buộc** trong
[`QUY_TRINH_PHAT_TRIEN.md`](QUY_TRINH_PHAT_TRIEN.md) (Rà soát → Phân tích → **Traceability** →
Contract → Viết unit test → Code → Test thông luồng → Run local → Push GitHub), đúng thứ tự. File này
quy định *cách làm từng phần*; QUY_TRINH quy định *thứ tự*. Unit test và code làm theo TDD: viết test,
thấy nó fail, rồi mới code cho pass.
[`CODING_STANDARD_AI.md`](CODING_STANDARD_AI.md) quy định cách viết code.

- **Traceability** của mỗi yêu cầu được lưu tại **`docs/traceability/TRACEABILITY.md`** (ma trận nối
  `REQ-yyyymmdd-nn` với spec, contract, test, code, commit). Bước 3 tạo dòng, các bước sau điền
  dần. Chưa có file thì tạo ở yêu cầu đầu tiên.
- Checklist trước khi báo "xong" nằm ở cuối QUY_TRINH; traceability là bằng chứng bắt buộc.
- Nếu một bước không áp dụng, ghi rõ `N/A – lý do` trong traceability (không bỏ trống).

# Dự án

`trading-diary` — nhật ký giao dịch, viết bằng Next.js (App Router) + React + TypeScript + Tailwind CSS.
Mã nguồn ở `src/`, quản lý gói bằng npm, repo GitHub `dminhbb/trading-diary`.

| Lệnh | Việc |
|---|---|
| `npm run dev` | Chạy dev server (http://localhost:3000) |
| `npm run lint` | ESLint |
| `npm run build` | Build production |
| `npm start` | Chạy bản đã build |

Chưa cài công cụ unit test (chưa có `npm test`); cài trước bước 5 của tính năng đầu tiên.

# Đồng bộ với remote trước khi code

Trước khi bắt đầu code, chạy `git fetch origin` và `git log --oneline HEAD..origin/main`. Nếu remote có
commit mà local chưa có, merge/pull trước rồi mới code — làm trên bản cũ là nguồn gốc của xung đột và mất code.

# Dữ liệu và secrets

- Không commit secrets (`.env*`, token, mật khẩu, connection string thật).
- Không đưa dữ liệu giao dịch thật vào repo (file export từ sàn/broker, database dump, CSV/Excel). Chỉ dùng
  dữ liệu mẫu giả lập hoặc đã che.

# Cơ sở dữ liệu

Chưa chọn cơ sở dữ liệu. Khi chọn, ghi vào mục này: loại DB, biến môi trường, lệnh migrate. Mọi thay đổi
schema đi qua migration trong `db/migrations/`, kèm file rollback `.down.sql`.

# Daily change log

`daily_change_log.md` ở thư mục gốc giúp phiên làm việc sau (trên máy khác hoặc agent khác) nắm được
việc đã làm mà không phải đọc lại `git log`. Sau mỗi yêu cầu có đổi code, schema hoặc cấu hình:

- Thêm gạch đầu dòng dưới mục `## yyyy-mm-dd` của ngày hiện tại (ngày mới nhất nằm trên cùng; chưa có
  file hoặc mục thì tạo).
- Không sửa hay xoá các dòng đã ghi trước đó.
- Ghi ngắn gọn thay đổi gì và vì sao, kèm mã `REQ-...`, viết bằng tiếng Việt.
