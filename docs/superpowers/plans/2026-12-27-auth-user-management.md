# Đăng nhập và quản lý user — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Đăng nhập bằng username, trang chủ có sidebar, CRUD user tại `/user-management`.

**Architecture:** Service thuần nhận `Pool` làm tham số (`src/lib/auth`, `src/lib/users`); route handler mỏng đọc
cookie từ `Request` nên test được trực tiếp; trang server đọc session sau `<Suspense>` (Cache Components đang bật).

**Tech Stack:** Next.js 16.5.3, PostgreSQL 18, `pg`, `bcryptjs`, `zod`, Vitest, `@phosphor-icons/react`.

**Spec:** `docs/superpowers/specs/2026-12-27-auth-user-management-design.md`

## Global Constraints

- Username `^[A-Za-z0-9]{3,32}$`; mật khẩu 8–72 byte.
- Role `ADMIN` | `USER`. Session 99 giờ / 2 giờ. Khoá 15 phút sau 5 lần sai.
- SQL parameterized, không `SELECT *`; migration có `.down.sql`; không `any`.
- Không commit nếu chủ sản phẩm chưa yêu cầu.

## Review Focus

- Đoán mật khẩu song song: số lần thử được trừ nguyên tử trước khi so hash (task 3).
- Hai admin hạ role nhau cùng lúc: vẫn còn một admin (task 4).
- Username khác hoa thường (`Admin` / `admin`): coi là một (task 3, 4).
- Ô tìm kiếm có `%` hoặc `_`: tìm đúng ký tự đó (task 4).
- Body không phải JSON hoặc thiếu trường: trả 400, không phải 500 (task 5).

---

### Task 1: Công cụ test và database test
- [x] Cài `pg bcryptjs zod @phosphor-icons/react`; dev `@types/pg vitest`.
- [x] Tạo database `trading_diary_test` (owner `trading_diary`), thêm `TEST_DATABASE_URL`.
- [x] `vitest.config.mts`, script `npm test`; test setup từ chối chạy nếu tên DB không kết thúc bằng `_test`.

### Task 2: Migration
- Files: `db/migrations/20261227a_auth.sql` + `.down.sql`, `scripts/migrate.mjs`.
- Bảng: `users`, `sessions`, `audit_logs`; unique index `lower(username)`.
- [x] `npm run db:migrate`, chạy thử `--down` rồi up lại; làm tương tự với `--test`.

### Task 3: Quy tắc và xác thực
- Files: `src/lib/auth/{rules,password,service}.ts`, test trong `__tests__/`.
- Produces: `validateUsername(v: string): boolean`, `validatePassword(v: string): boolean`,
  `login(db, {username, password, remember}): Promise<{token, expiresAt, user}>`,
  `getUserByToken(db, token): Promise<AuthUser | null>`, `logout(db, token)`,
  `changePassword(db, {userId, token, currentPassword, newPassword})`, lỗi chung `AppError(code, status, message)`.
- [x] Viết test → fail → code → pass.

### Task 4: Quản lý user
- Files: `src/lib/users/service.ts`, test.
- Produces: `listUsers(db, q?)`, `createUser(db, {username, fullName, role}) → {user, temporaryPassword}`,
  `updateUser(db, actorId, id, patch)`, `deleteUser(db, actorId, id)`,
  `resetPassword(db, actorId, id) → {temporaryPassword}`.
- [x] Viết test → fail → code → pass.

### Task 5: Route handler
- Files: `src/lib/http.ts`, `src/app/api/**/route.ts`, test.
- [x] Test: 401 khi chưa đăng nhập, 403 khi là `USER`, 403 khi origin lạ, 400 khi body hỏng, cookie đúng cờ.

### Task 6: Giao diện
- Files: `src/app/login`, `src/app/change-password`, `src/app/(app)/{layout,page,loading}.tsx`,
  `src/app/(app)/user-management/page.tsx`, `src/components/{layout,ui,users,auth}`,
  `src/lib/table.ts` (+ test sắp xếp, phân trang).
- [x] `scripts/create-admin.mjs` (`npm run admin:create`) cho admin đầu tiên.

### Task 7: Kiểm tra và tài liệu
- [x] Chạy thử toàn luồng trong trình duyệt; `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, `npm audit`.
- [x] Cập nhật `brd/05`, `AGENTS.md`, change log, traceability.
