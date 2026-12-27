<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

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
| `npm test` | Vitest (cần PostgreSQL đang chạy và `TEST_DATABASE_URL`) |
| `npm run db:migrate` | Chạy migration; `-- --test` cho database test, `-- --down` rollback |
| `npm run admin:create` | Tạo tài khoản admin (gõ mật khẩu ẩn) |
| `npm run build` | Build production |
| `npm start` | Chạy bản đã build |

Test đặt ở `src/**/__tests__/*.test.ts`, chạy trên database riêng `trading_diary_test` (bị xoá dữ liệu mỗi lần test).

# Đồng bộ với remote trước khi code

Trước khi bắt đầu code, chạy `git fetch origin` và `git log --oneline HEAD..origin/main`. Nếu remote có
commit mà local chưa có, merge/pull trước rồi mới code — làm trên bản cũ là nguồn gốc của xung đột và mất code.

# Dữ liệu và secrets

- Không commit secrets (`.env*`, token, mật khẩu, connection string thật).
- Không đưa dữ liệu giao dịch thật vào repo (file export từ sàn/broker, database dump, CSV/Excel). Chỉ dùng
  dữ liệu mẫu giả lập hoặc đã che.

# Cơ sở dữ liệu

Biến `DB_MODE` trong `.env.local` (mẫu: `.env.example`) chọn database; `scripts/db-config.mjs` đọc nó cho cả
ứng dụng lẫn script:

- `local` (mặc định): PostgreSQL 18 portable ở `D:\PORTABLE\pgsql`, database `trading_diary`, role
  `trading_diary` (không phải superuser), biến `LOCAL_DATABASE_URL`.
- `supabase`: `SUPABASE_DATABASE_URL` (Session pooler), `SUPABASE_DB_PASSWORD`, `SUPABASE_CA_CERT`; luôn kiểm
  chứng chứng chỉ máy chủ. `npm run db:migrate` và `admin:create` cũng chạy lên Supabase khi ở chế độ này —
  chỉ làm khi chủ sản phẩm yêu cầu.

Đổi `DB_MODE` xong phải khởi động lại dev server. `npm test` luôn dùng `TEST_DATABASE_URL` ở localhost.
Mỗi bảng mới trong schema `public` phải bật Row Level Security (có test kiểm tra), vì Supabase mở schema này
qua Data API.

Cụm PostgreSQL này **dùng chung với các dự án khác**: chỉ đụng tới database `trading_diary`, không
`initdb` lại, không sửa `postgresql.conf` / `pg_hba.conf`.

Server không chạy sẵn khi mở máy. Kiểm tra và bật bằng PowerShell:

```powershell
D:\PORTABLE\pgsql\bin\pg_isready.exe -h localhost
D:\PORTABLE\pgsql\bin\pg_ctl.exe start -D D:\PORTABLE\pgsql\data -l D:\PORTABLE\pgsql\logfile
```

Mọi thay đổi schema đi qua migration trong `db/migrations/`, kèm file rollback `.down.sql`.

# Cấu trúc đăng nhập và phân quyền

- Nghiệp vụ ở `src/lib/auth` và `src/lib/users`; route handler chỉ kiểm tra quyền rồi gọi service.
- API dùng `requireUser` (`src/lib/http.ts`); trang server dùng `getSessionUser` (`src/lib/session.ts`).
  Mỗi trang và API mới phải tự kiểm tra quyền, không dựa vào việc menu bị ẩn.
- Trang cần đăng nhập đặt trong `src/app/(app)/`.

# Deploy lên Cloudflare Workers

Ứng dụng chạy ở https://trading-diary.dminhbb.workers.dev, build bằng Workers Builds từ nhánh `main` qua OpenNext
(`wrangler.jsonc`, `open-next.config.ts`). Trên dashboard: build `npx opennextjs-cloudflare build`, deploy
`npx opennextjs-cloudflare deploy`.

- **Không deploy từ máy local:** OpenNext nhúng giá trị trong `.env.local` (có mật khẩu database) vào bản build.
- **Không bật `cacheComponents`** (kéo theo `instant`, `partialPrefetching`, `"use cache"`): Workers bị treo, lỗi 1101.
- Trên Workers, database đi qua Hyperdrive (binding `HYPERDRIVE`), không dùng `DB_MODE` hay biến `SUPABASE_*`;
  mỗi request một pool riêng, dùng lại kết nối trong request (`src/lib/db.ts`). Không giữ kết nối hay promise ở cấp
  module giữa các request.
- Gói miễn phí chỉ cho 10 ms CPU mỗi request: mật khẩu băm bằng scrypt chi phí thấp (`src/lib/auth/password.ts`),
  không dùng bcrypt hay tham số nặng. Hash bcrypt cũ phải được đăng nhập một lần ở máy để tự chuyển.
- Migration vẫn chạy từ máy local với `DB_MODE=supabase`.

# Tài liệu nghiệp vụ

Yêu cầu nghiệp vụ và nguyên tắc thiết kế nằm trong `brd/`: đăng nhập, phân quyền, user
(`05-auth-rbac-user-management.md`) và UI/UX (`09-ui-ux-prototypes.md`). Đọc file liên quan trước khi viết spec.

# Daily change log

`daily_change_log.md` ở thư mục gốc giúp phiên làm việc sau (trên máy khác hoặc agent khác) nắm được
việc đã làm mà không phải đọc lại `git log`. Sau mỗi yêu cầu có đổi code, schema hoặc cấu hình:

- Thêm gạch đầu dòng dưới mục `## yyyy-mm-dd` của ngày hiện tại (ngày mới nhất nằm trên cùng; chưa có
  file hoặc mục thì tạo).
- Không sửa hay xoá các dòng đã ghi trước đó.
- Ghi ngắn gọn thay đổi gì và vì sao, kèm mã `REQ-...`, viết bằng tiếng Việt.
