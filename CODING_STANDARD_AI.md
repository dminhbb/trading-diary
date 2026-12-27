# Hướng dẫn Coding Standard cho AI Agent (TypeScript/Next.js + SQL + An toàn thông tin)

> Context chuẩn khi nhờ AI viết code cho dự án này: web app TypeScript (Next.js, React, Node) và SQL.
> Phạm vi áp dụng: ứng dụng quy mô nhỏ (< 100 người dùng, < 50 người truy cập đồng thời).
> Mục tiêu: code chạy đúng, build/deploy thành công ngay lần đầu, không phát sinh lỗi type, lỗi lint,
> và không mắc các lỗi bảo mật phổ biến (theo OWASP Top 10) ở mức cơ bản phù hợp với quy mô ứng dụng nhỏ.

---

## 1. Quy định chung

1. **Không hardcode secrets/credentials** (API key, password, connection string...) — luôn đọc từ biến môi trường (`process.env`, `.env`) và báo cho người dùng nếu phát sinh biến mới.
2. **Xử lý lỗi rõ ràng, không nuốt lỗi âm thầm** — dùng `try/catch` có mục đích cụ thể, không để `catch (e) {}` trống rỗng.
3. **Validate dữ liệu đầu vào** — mọi dữ liệu từ user, API, request body, query param, hoặc DB đều phải được kiểm tra/validate trước khi dùng.
4. **Không dùng magic number/string** — định nghĩa hằng số (`const`, `enum`) có tên rõ nghĩa thay vì số/chuỗi rời rạc trong logic.
5. **Đặt tên rõ ràng, nhất quán**, không viết tắt tùy tiện.
6. **Tuân thủ nguyên tắc DRY & Single Responsibility** — không copy-paste logic giữa nhiều nơi; mỗi hàm/module chỉ làm một việc.
7. **Không log dữ liệu nhạy cảm** (mật khẩu, token, thông tin cá nhân) ra console/log file.
8. **Nhất quán với codebase hiện có** — trước khi viết mới, đọc pattern/convention đã dùng trong dự án và làm theo, không tự ý đổi phong cách.
9. **Format code theo cấu hình của dự án** trước khi bàn giao.
10. **Viết comment cho phần logic phức tạp**, không comment những gì đã quá hiển nhiên từ tên biến/hàm.
11. **Không tự ý thêm dependency mới** nếu không cần thiết — nếu thêm, phải nêu rõ lý do và cập nhật `package.json`.

---

## 2. Tiêu chuẩn theo ngôn ngữ

### 2.1. TypeScript (Strict Mode)

#### 2.1.1. Không bao giờ để tham số hàm bị implicit `any`
❌ **Sai:**
```ts
users.map((user) => user.name)
```
Nếu `users` không có kiểu rõ ràng, `user` sẽ bị lỗi `Parameter 'user' implicitly has an 'any' type`.

✅ **Đúng:**
```ts
const users: User[] = await getUsers();
users.map((user) => user.name) // TS tự suy luận đúng, không cần khai báo lại
```
Áp dụng cho mọi hàm mảng: `map`, `filter`, `reduce`, `forEach`... — đặc biệt khi mảng nguồn có kiểu điều kiện hoặc suy luận, phải khai báo type tường minh cho callback.

#### 2.1.2. Tuyệt đối không dùng `any` để "cho qua" lỗi
- Thay `function handleData(data: any)` bằng `function handleData(data: UserData)`.
- Nếu chưa biết kiểu chính xác, dùng `unknown` rồi kiểm tra kiểu (type narrowing) trước khi dùng.
- Chỉ chấp nhận `any` khi bị ép buộc bởi type của thư viện bên thứ ba.

#### 2.1.3. Luôn định nghĩa `interface`/`type` rõ ràng cho:
- Props của component
- Dữ liệu trả về từ API / database
- Tham số của mọi hàm (callback, event handler, arrow function...)
- State (`useState<Type>(...)`)
- Các object dùng trong code

Type dùng chung gom vào `src/types.ts` hoặc `src/types/` và import từ một nơi duy nhất:
```ts
import type { User, Account } from "@/types";
```

#### 2.1.4. Không khai báo biến khởi tạo rỗng mà thiếu kiểu
Khi giá trị ban đầu là `[]`, `{}`, `null`, hoặc một `Promise` rỗng, phải khai báo kiểu tường minh để tránh TS suy luận thành `any[]`:
```ts
// ❌ Sai
return Promise.resolve([]);

// ✅ Đúng
return Promise.resolve<Bank[]>([]);
```
Nếu một giá trị được trả về từ nhiều nhánh, mọi nhánh phải resolve về cùng một kiểu dữ liệu.

#### 2.1.5. Xử lý giá trị có thể `null` / `undefined`
```ts
function getName(user: User): string {
  return user.profile?.name ?? "Unknown";
}
```
Mọi giá trị có khả năng `null`/`undefined` phải được xử lý bằng `?.`, `??`, hoặc kiểm tra `if` rõ ràng.

#### 2.1.6. Định nghĩa kiểu trả về cho hàm phức tạp
```ts
function calculateTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

#### 2.1.7. Component React — luôn khai báo Props type
```tsx
interface AccountsListProps {
  accounts: Account[];
  onSelect: (id: string) => void;
}

export function AccountsList({ accounts, onSelect }: AccountsListProps) {
  ...
}
```

#### 2.1.8. Event handler — luôn dùng đúng type của React
```tsx
function handleChange(e: React.ChangeEvent<HTMLInputElement>) { ... }
function handleClick(e: React.MouseEvent<HTMLButtonElement>) { ... }
```

#### 2.1.9. Dữ liệu từ API — luôn ép kiểu rõ ràng, nên validate bằng zod
```ts
interface ApiResponse {
  data: User[];
  total: number;
}

const res = await fetch("/api/users");
const json: ApiResponse = await res.json();
```

#### 2.1.10. Thận trọng với type từ ORM (ví dụ Prisma)
Tránh import trực tiếp model type từ root exports của `@prisma/client` cho code build-critical. Ưu tiên type suy diễn từ chính lệnh gọi client:
```ts
type Bank = Awaited<ReturnType<typeof prisma.bank.findMany>>[number];
```

#### 2.1.11. Quy ước JavaScript chung
- Dùng `const`/`let`, không dùng `var`; dùng `===`/`!==`.
- Dùng `async/await` thay vì callback lồng nhau hoặc chuỗi `.then()` dài.
- Không mutate trực tiếp state/props trong React.

#### 2.1.12. Lint & ràng buộc riêng của Next.js
- Chạy `npm run lint` trước khi hoàn tất (Next.js 16 đã bỏ lệnh `next lint`).
- File `middleware` đã đổi tên thành `proxy` (`src/proxy.ts`).
- Không để các ký tự như `'`, `"`, `<`, `>` đứng trơ trọi trong JSX. Phải bọc trong `{'...'}` hoặc dùng HTML entity.
- Không dùng thẻ `<img>` thuần; dùng component `<Image />`.
- Tên file/component được import phải đúng chính xác chữ hoa/thường — Linux (Vercel) phân biệt hoa/thường, Windows thì không, nên lỗi này chỉ lộ khi build trên server.
- Với route động, kiểu tham số phải khớp typing của Next.js.

---

### 2.2. SQL (truy vấn, schema, migration)

- **Không dùng `SELECT *`** trong code production — chỉ định rõ danh sách cột.
- **Luôn dùng parameterized query / prepared statement**, không nối chuỗi giá trị vào câu SQL:
  ```sql
  SELECT id, name, email FROM users WHERE email = $1
  ```
- Đặt tên bảng/cột nhất quán (thường là `snake_case`), tên bảng số nhiều (`users`, `orders`).
- Thêm **index** cho các cột thường dùng trong `WHERE`, `JOIN`, `ORDER BY` — đặc biệt khóa ngoại.
- Mỗi **migration** phải có cả `up` và `down`; không sửa migration đã chạy production, luôn tạo migration mới.
- Dùng **transaction** cho thao tác gồm nhiều câu lệnh ghi liên quan nhau.
- Tránh **N+1 query** — dùng `JOIN` hoặc `include`/`select` của ORM thay vì query trong vòng lặp.
- Khi dùng ORM, ưu tiên query type-safe của ORM; nếu buộc phải dùng raw SQL vẫn phải qua parameter binding.
- Ràng buộc dữ liệu (NOT NULL, UNIQUE, FOREIGN KEY, CHECK) định nghĩa ở tầng database, không chỉ ở ứng dụng.

---

## 3. Tiêu chuẩn An toàn thông tin — mức cơ bản cho ứng dụng nhỏ

> Không yêu cầu hạ tầng phức tạp (WAF, SOC2, pentest định kỳ...), nhưng bắt buộc chặn được các lỗi phổ biến
> nhất theo **OWASP Top 10**, vì bot quét lỗ hổng hàng loạt không phân biệt quy mô.

### 3.1. Chống Injection
- Không nối chuỗi input của user vào câu lệnh SQL, shell, hay query NoSQL (xem mục 2.2).
- Không dùng `eval()`, `child_process.exec()` với dữ liệu có nguồn gốc từ user.
- Nếu cần chạy lệnh hệ thống, dùng `execFile` với mảng tham số tách rời.

### 3.2. Chống XSS
- Không dùng `dangerouslySetInnerHTML` hoặc render HTML thô từ input user; nếu bắt buộc, sanitize bằng `DOMPurify`.
- Không tự ý bypass cơ chế escape mặc định của React/Next.js.
- API trả dữ liệu phải khai báo đúng `Content-Type` (`application/json`).

### 3.3. Chống CSRF
- Với action thay đổi dữ liệu (POST/PUT/PATCH/DELETE), xác thực request đến từ đúng nguồn (CSRF token hoặc cookie `SameSite=Lax`/`Strict`).
- Cookie-based session luôn đặt `SameSite` tường minh.

### 3.4. Xác thực & Phân quyền
- Không tự viết thuật toán mã hoá mật khẩu — dùng `bcrypt` hoặc `argon2` (không dùng MD5/SHA1).
- Mật khẩu, token phải được hash trước khi lưu DB; không lưu plaintext.
- Mọi endpoint xử lý dữ liệu riêng tư phải kiểm tra cả authentication **và** authorization đúng chủ sở hữu tài nguyên (chống **IDOR**: user A không được sửa bản ghi của user B chỉ vì đã đăng nhập).
- Session/JWT có thời hạn hợp lý, có cơ chế refresh hoặc logout thu hồi được.
- Giới hạn số lần đăng nhập sai để chống brute-force.

### 3.5. Secrets & Cấu hình
- Không commit `.env`, API key, private key; `.env` luôn nằm trong `.gitignore`.
- Biến `NEXT_PUBLIC_*` là **public**; secrets chỉ dùng phía server.
- Code mẫu/test dùng giá trị giả (`YOUR_API_KEY_HERE`).

### 3.6. Bảo vệ dữ liệu & Database
- **Least privilege**: ứng dụng không kết nối bằng tài khoản admin/root.
- Với dữ liệu nhạy cảm, hạn chế field trả về API, cân nhắc mã hoá ở tầng lưu trữ.
- Có backup định kỳ cho database (tối thiểu dùng backup tự động của nhà cung cấp).

### 3.7. Rate Limiting & Chống lạm dụng
- Giới hạn cơ bản cho endpoint dễ bị lạm dụng (login, form liên hệ, gửi email, upload file).
- Giới hạn kích thước request body.

### 3.8. Upload file (nếu có)
- Whitelist định dạng theo MIME type thực tế, không chỉ dựa vào đuôi file; giới hạn dung lượng.
- Không lưu vào thư mục thực thi code; ưu tiên storage riêng (S3, Vercel Blob, Supabase Storage...).
- Đổi tên file khi lưu để tránh path traversal.

### 3.9. HTTPS & Security Headers
- Toàn bộ traffic chạy qua HTTPS, không gọi API/link qua `http://`.
- Thêm security header cơ bản (qua `next.config.ts` hoặc `proxy.ts`): `Content-Security-Policy`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `X-Frame-Options: DENY` (hoặc CSP `frame-ancestors`).

### 3.10. Lỗi & Logging an toàn
- Production không trả stack trace, câu SQL, đường dẫn nội bộ cho client; chi tiết chỉ log ở server.
- Log đủ để điều tra (thời gian, endpoint, user id) nhưng không log mật khẩu/token/dữ liệu cá nhân.

### 3.11. Quản lý Dependency
- Định kỳ chạy `npm audit`; cập nhật sớm lỗ hổng `high`/`critical`.
- Không dùng package không rõ nguồn gốc cho chức năng nhạy cảm (auth, thanh toán, mã hoá).

---

## 4. Biến môi trường

- Mọi biến `process.env` code dùng phải tồn tại (file `.env` local hoặc được mock khi test).
- Nếu phát sinh biến mới, báo ngay cho người dùng để thêm vào nơi quản lý secrets của môi trường deploy.

---

## 5. Checklist tự kiểm tra trước khi trả code

**Chung:**
- [ ] Không hardcode secrets; biến môi trường mới đã được báo cho người dùng.
- [ ] Không có khối `catch` rỗng.
- [ ] Dữ liệu đầu vào từ user/API/DB đều được validate.
- [ ] Không có magic number/string; tên rõ ràng, nhất quán với codebase.

**TypeScript:**
- [ ] Không có implicit `any` hay `any` (trừ khi thư viện bên thứ ba ép buộc).
- [ ] Mọi Props của component đều có `interface`/`type`.
- [ ] Giá trị `null`/`undefined` đều được xử lý.
- [ ] Dữ liệu từ API/database được ép kiểu hoặc validate.
- [ ] Không có biến/mảng/Promise khởi tạo rỗng mà thiếu kiểu.
- [ ] Không có ký tự trơ trọi trong JSX; dùng `<Image />` thay `<img>`.
- [ ] Tên import khớp hoa/thường với tên file.
- [ ] Đã chạy `npx tsc --noEmit` và `npm run lint`.

**SQL:**
- [ ] Không `SELECT *`, không nối chuỗi giá trị vào SQL.
- [ ] Migration có cả `up` và `down`.
- [ ] Có transaction cho thao tác ghi nhiều bước.
- [ ] Đã kiểm tra index cho cột dùng trong `WHERE`/`JOIN`.

**An toàn thông tin:**
- [ ] Chống injection và XSS (mục 3.1, 3.2).
- [ ] Endpoint thay đổi dữ liệu có kiểm tra CSRF/SameSite.
- [ ] Mật khẩu được hash bằng `bcrypt`/`argon2`.
- [ ] Endpoint dữ liệu riêng tư kiểm tra cả authentication và authorization.
- [ ] Không có secrets trong code client hoặc trong Git.
- [ ] Endpoint nhạy cảm có giới hạn tần suất; upload (nếu có) được kiểm tra.
- [ ] Lỗi ở production không lộ chi tiết hệ thống; đã cân nhắc security header.

---

## 6. Kiểm tra trước khi deploy

1. `npm run build` pass ở local.
2. Lỗi type phải sửa tận gốc — **không** tắt `strict` trong `tsconfig.json`.
3. `npx tsc --noEmit` và `npm run lint` không lỗi.
4. `npm audit` để rà soát dependency.
5. Thay đổi schema DB: chạy thử migration `up` và `down` trước khi merge.
6. Cân nhắc tự động hoá: kiểm tra type/lint trong CI (GitHub Actions), `husky` + `lint-staged` chặn commit lỗi.
