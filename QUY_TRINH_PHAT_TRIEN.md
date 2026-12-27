# Quy trình phát triển Trading Diary (bắt buộc)

Mọi yêu cầu thay đổi (tính năng mới, sửa lỗi, đổi cấu hình, đổi schema) phải đi đủ 9 bước dưới đây, theo
đúng thứ tự. Quy định này áp dụng cho mọi người và mọi agent làm việc trên repo (Claude Code, Codex,
Cursor, người làm tay...).

```text
1. Rà soát → 2. Phân tích → 3. Cập nhật traceability → 4. Chỉnh sửa contract (nếu có)
→ 5. Viết unit test → 6. Code → 7. Test thông luồng → 8. Run local → 9. Đẩy GitHub
```

Quy tắc chung:

- Chưa xong bước trước thì không làm bước sau. Nếu bước sau phát hiện sai ở bước trước, quay lại bước đó
  và cập nhật lại kết quả của nó (đặc biệt là traceability).
- Bước 5 và 6 làm theo TDD: lặp theo từng tiêu chí nghiệm thu (viết test → thấy test fail → code cho pass →
  dọn code), không cần viết hết mọi test rồi mới code. Không viết code xử lý khi chưa có test fail cho nó.
- Một bước được bỏ qua chỉ khi ghi rõ `N/A` kèm lý do trong traceability (ví dụ "không đổi API/schema" ở bước 4).
- Mỗi bước phải để lại bằng chứng (file, lệnh đã chạy, kết quả). Không có bằng chứng thì coi như chưa làm.
- Agent phải dừng và hỏi chủ sản phẩm khi: yêu cầu mơ hồ, thay đổi chạm dữ liệu thật (xoá, migrate,
  import lại), hoặc phát hiện phạm vi thực tế khác với yêu cầu ban đầu.
- Các quy định trong `AGENTS.md` vẫn giữ nguyên hiệu lực. File này quy định thứ tự làm việc; `AGENTS.md`
  quy định cách làm từng phần.

---

## Bước 1. Rà soát

Mục tiêu: biết chính xác hệ thống hiện đang làm gì ở chỗ cần sửa, trước khi nghĩ cách sửa.

Việc cần làm:

- Đọc các spec liên quan trong `docs/superpowers/specs/`, `docs/`.
- Tìm mọi nơi liên quan trong toàn bộ hệ thống, không chỉ một màn hình: UI (`src/app`, `src/components`),
  service (`src/lib`), API (`src/app/api`), DB (`db/migrations`), script (`scripts/`), cấu hình và nguồn
  dữ liệu bên ngoài (nếu có).
- Xác định dữ liệu đi qua những chặng nào, ví dụ: nhập liệu → API → DB → UI.
- Đọc mục ngày gần nhất trong `daily_change_log.md` và `git log` của các file liên quan.

Kết quả: danh sách thành phần bị ảnh hưởng (đường dẫn file, bảng DB, API, hệ thống ngoài) và hiện trạng của từng thành phần.

## Bước 2. Phân tích

Mục tiêu: chốt cách sửa và phạm vi trước khi đụng vào code.

Việc cần làm:

- Viết lại yêu cầu thành tiêu chí nghiệm thu đo được (Given/When/Then hoặc danh sách kiểm tra).
- Nếu có hơn một cách làm, so sánh theo độ đúng, độ đơn giản, khả năng rollback, ảnh hưởng dữ liệu cũ; chọn một và ghi lý do.
- Đánh giá tác động: dữ liệu đã có trong DB, phân quyền, hiệu năng, an toàn thông tin.
- Ghi rõ những gì KHÔNG làm trong lần này (ngoài phạm vi).
- Thay đổi lớn (nhiều module, đổi schema) phải có spec trong `docs/superpowers/specs/`.

Kết quả: tiêu chí nghiệm thu, phương án đã chọn, danh sách rủi ro. Được chủ sản phẩm xác nhận nếu phạm vi thay đổi so với yêu cầu.

## Bước 3. Cập nhật traceability

Mục tiêu: mỗi yêu cầu nối được tới spec, contract, code, test và commit.

Việc cần làm:

- Thêm một dòng vào `docs/traceability/TRACEABILITY.md` với mã yêu cầu `REQ-yyyymmdd-nn`.
- Điền nguồn yêu cầu (người yêu cầu, ngày), spec liên quan, tiêu chí nghiệm thu, các thành phần bị ảnh hưởng.
- Các cột contract, unit test, code, commit để trạng thái `Đang làm` và điền dần ở các bước sau.
- Nếu yêu cầu làm spec cũ lỗi thời, cập nhật spec đó ngay ở bước này.

Kết quả: dòng traceability ở trạng thái `Đã phân tích`.

## Bước 4. Chỉnh sửa contract (nếu có)

Contract là mọi giao diện mà phía khác đang dựa vào:

| Loại contract | Vị trí |
|---|---|
| API HTTP (request, response, mã lỗi, quyền) | `src/app/api/**/route.ts` và type dùng chung |
| Schema DB | `db/migrations/*.sql` (kèm file `.down.sql`) |
| Định dạng dữ liệu import | Code đọc file/dữ liệu nhập vào |

Việc cần làm:

- Sửa contract trước khi sửa phần cài đặt. Ưu tiên thay đổi tương thích ngược (thêm trường, không đổi nghĩa trường cũ).
- Thay đổi không tương thích phải liệt kê bên bị ảnh hưởng và cách chuyển đổi.
- Migration mới phải chạy lại được nhiều lần (`IF NOT EXISTS`) và có file rollback `.down.sql`.
- Không có contract nào đổi thì ghi `N/A – không đổi contract` vào traceability.

Kết quả: contract đã cập nhật, ghi vào cột Contract của traceability.

## Bước 5. Viết unit test (trước khi code)

Việc cần làm:

- Mỗi tiêu chí nghiệm thu có ít nhất một test. Sửa lỗi thì phải có test tái hiện lỗi đó.
- Test đặt cạnh code theo quy ước `src/**/__tests__/*.test.ts`.
- Chạy `npm test` và xác nhận test mới **fail đúng lý do** (thiếu hành vi cần làm, không phải lỗi cú pháp
  hay cấu hình test). Test pass ngay từ đầu thì chưa kiểm tra được gì, phải viết lại.

Kết quả: tên test và kết quả fail, ghi tên test vào cột Unit test của traceability.

## Bước 6. Code

Việc cần làm:

- Viết lượng code tối thiểu để test ở bước 5 pass, sau đó mới dọn code (test vẫn phải pass).
- Tuân theo `CODING_STANDARD_AI.md` và `AGENTS.md`.
- Chỉ sửa trong phạm vi đã chốt ở bước 2. Không refactor ngoài phạm vi; muốn refactor thì tách yêu cầu riêng.
- Không đưa secret, dữ liệu thật hay file dữ liệu (CSV export...) vào repo.
- Code chết sau khi bỏ một chức năng phải được xoá cùng lúc (code, cấu hình, tài liệu nhắc tới nó).
- Chạy toàn bộ: `npm test`. Không được tắt, skip hay nới test để cho qua; nếu test cũ sai theo yêu cầu mới
  thì sửa và ghi lý do.

Kết quả: `npm test` và `npm run lint` đều pass, ghi danh sách file đã sửa vào cột Code của traceability.

## Bước 7. Test thông luồng

Mục tiêu: kiểm tra cả chặng dữ liệu đã xác định ở bước 1, từ đầu vào tới màn hình, trên máy local (`npm run dev`).

Việc cần làm:

- Đi hết luồng nghiệp vụ: nhập dữ liệu → gọi API → xem trên màn hình.
- Nếu có phân quyền, kiểm tra theo từng vai trò bị ảnh hưởng.
- Kiểm tra các trường hợp biên: không có dữ liệu, dữ liệu lỗi, không có quyền.
- Ghi lại kịch bản đã chạy và kết quả (ảnh chụp hoặc output API).

Kết quả: kịch bản và kết quả ghi vào cột Test thông luồng của traceability.

## Bước 8. Run local

Mục tiêu: chắc chắn bản build production chạy được, không chỉ chạy ở chế độ dev.

Việc cần làm:

- `npm run build` thành công, không lỗi type.
- `npm start`, đi nhanh lại các màn hình đã sửa.
- Thêm mục vào `daily_change_log.md` theo `AGENTS.md`.

Kết quả: build pass, smoke test pass.

## Bước 9. Đẩy GitHub

Việc cần làm:

- `git status` sạch những file không thuộc yêu cầu. Kiểm tra lại không có `.env*`, CSV, dữ liệu thật hay secret trong diff.
- Commit theo dạng `type(scope): mô tả` (ví dụ `fix(import): ...`, `feat(journal): ...`), nhắc mã `REQ-...` trong nội dung commit.
- Agent phải hỏi chủ sản phẩm trước khi push.
- Nếu repo có tự động deploy, mở địa chỉ môi trường đích và kiểm tra lại các tiêu chí nghiệm thu.

Kết quả: điền commit, trạng thái `Đã push` / `Đã deploy` vào traceability.

---

## Checklist trước khi báo "xong"

- [ ] Có dòng traceability đầy đủ, mọi cột đã điền hoặc ghi `N/A` kèm lý do.
- [ ] Contract và spec khớp với code.
- [ ] `npm run lint`, `npm test`, `npm run build` đều pass.
- [ ] Đã chạy test thông luồng và có ghi lại kết quả.
- [ ] Migration (nếu có) có `.down.sql` và đã chạy lên DB.
- [ ] `daily_change_log.md` đã cập nhật.
- [ ] Đã push (khi được chủ sản phẩm yêu cầu push).
