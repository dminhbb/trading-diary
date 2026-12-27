# Nhật ký giao dịch (REQ-20261227-16)

Nguồn: chủ sản phẩm, 2026-12-27, kèm file `form nhap.xlsx` (sheet "NHẬT KÝ"). File Excel không đưa vào repo.

## Phạm vi

Trường trên form lấy từ các cột có tiêu đề (dòng 5) màu Green, **thêm "Rủi ro %"** (chủ sản phẩm chốt khi được hỏi).
Nhóm ở dòng 4 thành các section.

| Section | Trường (kiểu nhập) |
|---|---|
| 1. Nhận diện | Ngày (lịch), Mã, Khung, Hướng, Setup (dropdown) |
| 2. Phân tích và kế hoạch | Xu hướng chính, Vị trí giá (dropdown); Kịch bản và lý do, Điều kiện xác nhận (đoạn văn); Entry, SL, TP (số); Vốn trước lệnh (tiền); Rủi ro % (0–5%) |
| 3. Quản trị và thực thi | Kết quả (R) (số, −20 đến 20); Kết quả lệnh (tự tính); Tuân thủ kế hoạch, Chất lượng quyết định (dropdown) |
| 4. Đánh giá và rút kinh nghiệm | Nhóm lỗi chính, Cảm xúc (dropdown); Lỗi cụ thể, Bài học, Tâm đắc, Ngộ ra, Hành động lần sau (đoạn văn); Link ảnh (chữ) |

- **Kết quả lệnh** theo công thức trong Excel: chưa có R thì "Đang mở/Chờ"; R > 0 "Thắng"; R < 0 "Thua"; R = 0 "Hòa".
  Không lưu vào database.
- Bắt buộc: Ngày, Mã, Hướng. Các trường khác nhập dần được.
- Số nhập và hiển thị theo kiểu Việt Nam: `.` ngăn nghìn, `,` thập phân. Một dấu `.` không chia thành nhóm 3 chữ số
  (`1.0856`, `2350.5`, `0.786`) được hiểu là dấu thập phân. Ô giá và tiền hiện tối thiểu 2 số lẻ như Excel
  (`#,##0.00`) để người nhập thấy ứng dụng hiểu số thế nào.

**Chưa làm:** STT, Rủi ro tiền, R:R kế hoạch (cột không phải Green); nhập/xuất Excel; tải ảnh lên (Link ảnh chỉ là
chữ).

## Danh mục

Mười dropdown lấy từ bảng `catalog_items`, phân biệt bằng cột `catalog`. Seed đúng danh sách dropdown của dòng 6.
Admin quản lý ở `/catalogs`: thêm, đổi tên, ngừng dùng/dùng lại, xoá.

- Nhật ký lưu id của mục, nên đổi tên thì nhật ký cũ đổi theo.
- Mục đang được nhật ký dùng thì không xoá được, chỉ ngừng dùng. Mục đã ngừng không chọn mới được, nhưng dòng cũ đang
  dùng nó vẫn hiện và lưu lại được.

## Màn hình

| Đường dẫn | Nội dung |
|---|---|
| `/journal` | Bảng: Ngày, Mã, Hướng, Tiêu đề (rút gọn từ Kịch bản và lý do). Tìm kiếm, sắp xếp, phân trang. Bấm dòng mở popup chi tiết chia section |
| `/journal/new`, `/journal/[id]/edit` | Form theo section |
| `/journal/trash` | Thùng rác: khôi phục từng dòng, "Xoá thùng rác" |
| `/catalogs` | Danh mục (chỉ ADMIN) |

Xoá một dòng có popup xác nhận và chỉ chuyển vào Thùng rác. "Xoá thùng rác" xoá hẳn, có xác nhận.

## Phản hồi giao diện (REQ-20261227-17)

- Sau khi chuyển một dòng vào Thùng rác, danh sách hiện thông báo có nút "Hoàn tác" (dùng API khôi phục). Thông báo ở lại cho tới khi bấm đóng, hoàn tác hoặc xoá dòng khác.
- Khi đang tải form, popup chi tiết và Danh mục: khung chờ có hình gần giống nội dung; vệt sáng tắt khi hệ điều hành bật giảm chuyển động.
- Trang không tồn tại: thẻ 404 có nút về trang chủ. Ý tưởng bố cục và vệt sáng chuyển thể từ Fragma UI (MIT).

## Chia sẻ

Chia sẻ **toàn bộ nhật ký** (chủ sản phẩm chốt). Người được chia sẻ thấy thêm một tab mang username người chia sẻ,
chỉ xem: không sửa, không xoá, không thấy Thùng rác. Người chia sẻ thu hồi được bất cứ lúc nào.

## Quyền

- Mỗi user chỉ ghi được nhật ký của mình. ADMIN không tự xem được nhật ký người khác.
- Truy cập không được phép trả 404, không cho biết dòng đó có tồn tại.
- Admin xoá hẳn một user thì nhật ký và chia sẻ của user đó mất theo (`ON DELETE CASCADE`).

## API

| Method và đường dẫn | Quyền | Việc |
|---|---|---|
| `GET /api/journal?owner=` | đăng nhập | Danh sách rút gọn của mình, hoặc của người đã chia sẻ cho mình |
| `POST /api/journal` | đăng nhập | Thêm |
| `GET /api/journal/[id]` | chủ hoặc người được chia sẻ | Chi tiết |
| `PUT /api/journal/[id]` | chủ | Sửa (gửi đủ mọi trường) |
| `DELETE /api/journal/[id]` | chủ | Chuyển vào Thùng rác |
| `POST /api/journal/[id]/restore` | chủ | Khôi phục |
| `GET`, `DELETE /api/journal/trash` | chủ | Xem, xoá hẳn Thùng rác |
| `GET`, `POST /api/journal/shares` | đăng nhập | Xem tình trạng chia sẻ; chia sẻ cho một user |
| `DELETE /api/journal/shares/[id]` | đăng nhập | Thu hồi chia sẻ cho user đó |
| `GET /api/catalogs` | đăng nhập | Mọi mục danh mục |
| `POST /api/catalogs`, `PATCH`, `DELETE /api/catalogs/[id]` | ADMIN | Quản lý danh mục |

## Schema

`20261227c_journal.sql`: `catalog_items`, `journal_entries`, `journal_shares`, đều bật RLS.
`20261227d_journal_catalog_seed.sql`: seed danh mục. Cả hai có file `.down.sql`.
