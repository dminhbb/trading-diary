# Bảng chấm điểm (REQ-20261228-01)

## Mục đích

User chấm điểm hai kịch bản giao dịch theo file mẫu "Mau cham diem.xlsx" (vùng B2:G18), lưu thành từng đợt
và chia sẻ danh sách của mình cho user khác.

## Màn hình

| Đường dẫn | Nội dung |
|---|---|
| `/bangchamdiem` | Danh sách đợt chấm: Ngày, Giờ, Mã đợt, Mã giao dịch, KB1, KB2. Nút "Thêm mới", "Chia sẻ". Tab theo người đã chia sẻ cho mình. Bấm dòng để mở. |
| `/bangchamdiem/new` | Form chấm điểm trống, nút "Lưu". Lưu xong về danh sách. |
| `/bangchamdiem/[id]` | Đợt đã lưu: chủ sửa rồi "Lưu"; người được chia sẻ chỉ xem. |

Menu chính có thêm mục "Bảng chấm điểm".

## Form

Một bảng giống B2:G18: cùng cột, ô gộp và nhãn. Màu (REQ-20261228-02): ô nhập được nền xám nhạt; dòng Tổng điểm nền
trắng, chữ navy đậm; ô nhãn "Mã giao dịch" giữ màu của file.

Bảng co giãn vừa khung nhìn: cỡ chữ theo cả bề rộng và chiều cao (10–20px), các dòng giãn theo chiều cao.
Cửa sổ quá nhỏ (chữ sẽ dưới 10px) thì bảng có thanh cuộn.

- Ô nhập trông như ô thường; chỉ hiện viền, nền và mũi tên khi đang chọn.
- Dropdown và danh sách mục giữ cố định trong code, tách theo dấu phẩy đúng như Excel đang hiển thị.
- Điểm KB1 của Biên độ, Sóng, Thời gian chỉ có 1, 2, 3 (đúng file); các ô điểm khác có thêm 0.
- Tổng điểm = tổng 4 ô điểm (ô trống tính 0). Kết quả "Đạt" khi tổng ≥ 7, ngược lại "Không đạt".
- "Mã giao dịch" (D2, mặc định VN30) và "Ngày" (D3, mặc định hôm nay) không tô vàng trong file nhưng là dữ liệu
  của từng đợt nên nhập được; hai ô này bắt buộc.
- Tiêu đề "KB1 - Đánh xuống 1H", "KB2 - Đánh lên 1H" cố định.

## Đợt chấm

- Mã đợt: 5 ký tự A–Z, 0–9, sinh ngẫu nhiên khi lưu lần đầu, không trùng, không đổi.
- "Ngày" trong danh sách là ô Ngày của form; "Giờ" là giờ lưu lần đầu.
- Sắp mặc định: mới nhất trước.

## Chia sẻ

Như Nhật ký giao dịch: chủ chọn user được xem toàn bộ bảng chấm điểm của mình (chỉ xem); thu hồi được.
Độc lập với chia sẻ nhật ký.

## Dữ liệu và API

- `scorecards`: `user_id`, `code` (unique), `entry_date`, `data` jsonb (mã giao dịch, KB1, KB2), thời điểm tạo/sửa.
  Tổng điểm tính từ `data`, không lưu.
- `scorecard_shares`: `owner_id`, `viewer_id`.
- `GET /api/scorecards[?owner=]` → `{sheets}`; `POST` → 201 `{id, code}`.
- `GET /api/scorecards/[id]` → `{sheet}`; `PUT` (chỉ chủ) → `{ok}`.
- `GET|POST /api/scorecards/shares`, `DELETE /api/scorecards/shares/[id]` (cùng dạng với nhật ký).
- Lỗi: `INVALID_SHEET` 400, `NOT_FOUND` 404 (cả khi không có quyền xem).

## Ngoài phạm vi

Xoá đợt chấm, quản trị danh mục dropdown, bảng hướng dẫn điểm ở cột I:K của file.
