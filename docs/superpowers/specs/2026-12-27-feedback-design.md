# Góp ý kiến (REQ-20261227-18)

Chủ sản phẩm yêu cầu ngày 2026-12-27.

## Lối vào

Icon "Góp ý kiến" ở chân sidebar, ngay trên nút tài khoản, mọi user thấy. Đường dẫn `/feedback`.

## Phân quyền

| Thao tác | USER | ADMIN |
|---|---|---|
| Gửi ý kiến (C) | được | được |
| Xem danh sách, sửa, xoá (R, U, D) | không | được |

Ý kiến nằm trong một bảng chung, không chia theo user và **không lưu người gửi**.

## Màn hình

- **USER:** ô nhập ý kiến và nút "Gửi". Gửi xong hiện lời xác nhận, ô nhập trống lại.
- **ADMIN:** bảng STT, Ngày gửi, Ý kiến (rút gọn một dòng), Trạng thái (badge); tìm kiếm, sắp xếp, phân trang 20;
  mới nhất trước; nút "Gửi ý kiến". Bấm một dòng mở popup nội dung: ngày gửi (chỉ đọc), sửa được ý kiến và trạng
  thái, nút "Lưu" và "Xoá" (xoá hẳn, có xác nhận).

## Dữ liệu

| Trường | Quy tắc |
|---|---|
| Ngày gửi | Server tự ghi lúc gửi, không sửa |
| Ý kiến | Bắt buộc, tối đa 1000 ký tự sau khi bỏ khoảng trắng hai đầu |
| Trạng thái | `TO DO` (mặc định), `IN PROGRESS`, `WAITING`, `CANCELLED`, `DONE` |

Bảng `feedback` (migration `20261227e`), bật Row Level Security.

## API

| Method, đường dẫn | Quyền | Request | Response |
|---|---|---|---|
| `POST /api/feedback` | đăng nhập | `{content}` | 201 `{id}` |
| `GET /api/feedback` | ADMIN | | `{items: [{id, content, status, createdAt}]}` |
| `PATCH /api/feedback/[id]` | ADMIN | `{content?, status?}` | `{item}` |
| `DELETE /api/feedback/[id]` | ADMIN | | `{ok: true}` |

Lỗi: `INVALID_CONTENT` 400, `INVALID_STATUS` 400, `NOT_FOUND` 404.

## Ngoài phạm vi

Thông báo cho admin khi có ý kiến mới, trả lời ý kiến, người gửi xem lại ý kiến của mình.
