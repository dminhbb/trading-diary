# 09 — Nguyên tắc UI/UX

> Lược từ tài liệu thiết kế của một dự án khác cho phù hợp Trading Diary. Danh sách component ở mục 7 gồm
> cả những phần chưa làm; chỉ tạo khi có chỗ dùng.

## 1. Nguyên tắc chung

Phong cách SaaS dashboard hiện đại, compact, ưu tiên dữ liệu:

- Sidebar bên trái.
- Filter theo khoảng thời gian (From date / To date) cho các màn hình dữ liệu.
- Card KPI rõ ràng.
- Table nhiều cột có filter, sort, pagination.
- Badge màu cho trạng thái và cảnh báo; màu semantic chỉ dùng để biểu đạt trạng thái.
- Form quản trị đặt ở drawer hoặc modal.
- Popup chọn nhiều dữ liệu phải có tìm kiếm gần đúng.

## 2. Visual language

- Hai chế độ Light và Dark, **mặc định Light**. Lựa chọn lưu ở local storage key
  `trading-diary.appearance-theme`.
- Một accent chính: blue `#0866ff`; không thêm accent trang trí thứ hai. Success/warning/danger dùng
  semantic token riêng.
- Không dùng gradient hay glow trang trí. Frosted glass chỉ dùng cho sidebar, top dock và modal; card dữ
  liệu và form dùng surface đặc để dễ đọc.
- **Ngoại lệ — trang `/login`** (chủ sản phẩm yêu cầu 2026-12-27): nền mesh gradient chỉ gồm đen và xanh blue;
  phía sau là đồ thị chứng khoán trừu tượng, mờ (nến xanh/đỏ, đường giá phát sáng, cột khối lượng, lưới mờ) trôi
  chậm và lặp liền mạch; form trong thẻ glassmorphism (`backdrop-filter`, viền trắng mảnh, đổ bóng), ô nhập nền mờ
  đổi màu khi focus. Dữ liệu đồ thị là giả lập. Trang này giữ kính mờ và chuyển động cả khi hệ điều hành bật giảm
  chuyển động hoặc giảm trong suốt, và giống nhau ở Light/Dark. Không áp dụng ngoại lệ này cho trang khác.
- Light mode: canvas xám xanh đậm hơn panel trắng, border xám xanh rõ, bề mặt elevated light-blue để card,
  table, control không hoà lẫn với nền. Primary button dùng blue, secondary/outline dùng nền light-blue.
- Corner radius: card, input, button 8px; dialog 16px; badge và avatar dạng pill/tròn. Control cao 38px.
- Toàn ứng dụng dùng **Segoe UI** (chủ sản phẩm chốt 2026-12-27), là font hệ thống nên không tải gì lúc chạy; máy
  không có Segoe UI dùng `system-ui`. Không dùng font monospace riêng.
- Cỡ chữ dùng chung một semantic token `--text-app` = 12.5px cho body, control, label, popup, tooltip,
  menu. Phân cấp nội dung bằng font weight, màu và khoảng cách.
- Icon dùng một họ [Phosphor](https://phosphoricons.com) (`@phosphor-icons/react`), không tự vẽ SVG icon trong
  component. Logo ứng dụng là `CurrencyCircleDollar` kiểu fill (`AppLogo`), dùng cả cho favicon
  `src/app/icon.svg` (chủ sản phẩm chốt 2026-12-27).
- Màu lấy từ token trong `globals.css` (gồm cả nền sidebar, đầu bảng, zebra); component không viết mã màu.
- Một kiểu vòng focus cho toàn ứng dụng (2px accent; màu trắng trên nền tối). Trên màn hình cảm ứng
  (`pointer: coarse`), nút và ô nhập cao 44px, nút trong bảng 40px.
- Skill tham khảo khi chỉnh giao diện: `.claude/skills/design-taste-frontend`; tài liệu này được ưu tiên hơn.

## 3. Layout

- Sidebar desktop có hai trạng thái: collapse 72px (mặc định, chỉ icon, hover/focus hiện tooltip) và expand
  256px (icon + title). Nút toggle ở footer chỉ có icon. Dưới breakpoint `lg`, sidebar thành drawer có
  overlay và nút đóng.
- Sidebar màu navy `#102a56` chuyển xuống `#0b1f43`, text/icon sáng, item đang chọn dùng blue `#1769e8`.
- Menu tối đa **3 cấp** (`src/lib/menu.ts`): cấp 1 trên sidebar; cấp 2 và 3 trong **popout panel** bật cạnh mục
  cấp 1 (cấp 3 thụt vào dưới tiêu đề nhóm cấp 2). Mở bằng click; đóng khi chọn mục, bấm ra ngoài hoặc Escape.
  Trên drawer màn hình nhỏ, panel xổ ngay dưới mục cấp 1.
- Right panel (khi màn hình cần thông tin phụ): xám nhạt, mặc định collapse 56px, toggle ở đầu panel.
- Nút tài khoản ở footer sidebar mở popout panel gồm `Đổi mật khẩu` (popup nội dung) và `Đăng xuất`;
  `Thông tin cá nhân` và `Cài đặt` (Light/Dark) bổ sung khi làm.

## 4. Table

- Header sticky, nền xám xanh nhạt, font normal, căn giữa, tối đa một dòng.
- Nội dung: chữ, ngày, trạng thái căn trái; **số căn phải**; action căn phải.
- Zebra rows, row hover dùng `surface-hover`, mỗi record một dòng. Bảng nhiều cột cuộn ngang trong
  container thay vì nén nội dung.
- Badge và table action cao cố định 32px, dạng pill, không wrap. Action dùng primitive `TableAction` với
  màu neutral/info/warning/danger.
- Mỗi bảng danh sách có toolbar chuẩn gồm ô tìm kiếm gần đúng và nút reset dạng icon. Không tự thêm bộ lọc
  khi yêu cầu nghiệp vụ chưa chỉ định.

## 5. Form và trạng thái tương tác

- Form mặc định một cột, chỉ dùng hai cột cho trường ngắn liên quan.
- Label nằm trên control, liên kết bằng `htmlFor` và `id`.
- Helper/error dùng `aria-describedby`; control lỗi dùng `aria-invalid`.
- Focus ring, disabled, hover, active thống nhất qua primitive.
- Loading dùng skeleton gần hình dạng nội dung thật; empty state có tiêu đề và hướng dẫn; lỗi hiển thị theo
  ngữ cảnh.

## 6. Popup

Mọi popup dùng chung khung `src/components/ui/Modal.tsx` (nền sau tối và blur, khung bo 16px `rounded-2xl` +
`shadow-2xl`). Không dùng khung này trực tiếp mà qua một trong hai loại:

| Loại | Component | Dùng khi | Cấu trúc |
|---|---|---|---|
| Popup nội dung | `ContentPopup` | Form, xem nội dung (ví dụ đổi mật khẩu, thêm/sửa user) | Tiêu đề + **nút X**, thân cuộn được, hàng nút chức năng (`actions`) do từng chức năng khai báo |
| Popup thông điệp | `MessagePopup` | Thông báo hoặc cần xác nhận | Tiêu đề, thông điệp, **hàng nút**; không có nút X |

- Popup thông điệp thường gọi qua `confirmDialog` / `alertDialog` trong `src/components/ui/dialogs.tsx`. Không dùng
  `confirm()` / `alert()` / `prompt()` của trình duyệt.
- Popup thông điệp focus sẵn nút đầu (lựa chọn an toàn, thường là `Hủy`); Escape tương đương chọn nút đó.
- Có `role="dialog"` / `role="alertdialog"`, tiêu đề được liên kết, đóng được bằng Escape; khi nhiều popup chồng
  nhau chỉ popup trên cùng nhận Escape.
- Focus chỉ đặt khi popup mở; render lại do nhập liệu không được giành focus.
- Popup nội dung chỉ dùng cho form ngắn.

## 7. Kiến trúc component

```text
src/components/
  layout/        cấu trúc dùng cho nhiều route (AppShell, RightPanel)
  ui/            primitive tổng quát, không chứa logic nghiệp vụ
                 (Alert, AppLogo, Badge, Button, Card, ContentPopup, MessagePopup, dialogs, EmptyState, FormField, Input,
                  Modal, PageHeader, Select, MultiSelect, Skeleton, Table, DataTableToolbar, TableAction, Tooltip)
  <module>/      component theo nghiệp vụ
```

- Page điều phối state và gọi API; không định nghĩa lại primitive ngay trong page.
- `MultiSelect` là dropdown chọn nhiều có ô tìm kiếm gần đúng, danh sách cuộn và tóm tắt số lựa chọn.
- Tooltip sidebar dùng portal để không bị container scroll cắt.

## 8. Responsive và accessibility

- Nội dung nhiều cột collapse về một cột trên màn hình nhỏ; table cuộn ngang trong container riêng.
- Tôn trọng `prefers-reduced-motion` và `prefers-reduced-transparency`.
- Text, control, button đạt WCAG AA; touch target chính tối thiểu 40px, action quan trọng ưu tiên 44px.
