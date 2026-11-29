# ADR-0010: Chia mã theo tính năng và gộp CSS về một bộ token

**Trạng thái:** Chấp nhận. Thay thế [ADR-0006](0006-css-giu-file-cu-co-cong-cu-kiem.md) và [ADR-0009](0009-cau-truc-features-hoan.md).

**Bối cảnh.** ADR-0006 và ADR-0009 hoãn việc gộp CSS và dời code tới sau buổi bảo vệ để tránh xung đột với các PR đang mở.
Nhóm quyết định làm ngay ở bản 0.2.7 vì cấu trúc cũ có các điểm yếu rõ: hàm dùng chung nằm trong trang admin, `api/` lẫn store / giao diện / nghiệp vụ, `components/` phẳng 52 file, các màn import thẳng lẫn nhau, CSS chia
`10-legacy` / `90-mock` và còn 67 mã màu viết thẳng.

**Quyết định.**
- Mã chia theo tính năng: `features/<khu vực>/` (auth, clinical, reception, payment, prescriptions, doctor, admin, reports),
  `layout/` cho khung app. Lớp nền: `components/` (chỉ thành phần giao diện), `api/` (mọi thứ đọc / ghi server, kể cả cache
  TanStack), `stores/` (chỉ dữ liệu lưu trên máy), `theme/`, `domain/` (nghiệp vụ không gọi server), `lib/`, `hooks/`, `context/`.
- `tests/architecture.test.js` giữ hướng phụ thuộc: lớp nền không import `features/` hay `layout/`; một khu vực chỉ dùng khu
  vực khác khi có trong `ALLOWED`; phần dùng chung đặt ở `features/clinical/` hoặc `features/auth/`.
- CSS: `styles/tokens.css` (mọi biến, kể cả màu riêng từng vùng) → `design/` (hệ thiết kế) → `app/` (phần riêng của app) →
  `utilities.css`. Bỏ `legacy/`. `tests/css.test.js` chặn mọi mã màu viết thẳng ngoài `tokens.css`.
- CSS Modules vẫn dùng được cho component tự chứa (vd `Field`); còn lại theo quy ước của `styles/`.

**Hệ quả.** Mỗi bước dời / gộp chỉ đổi đường dẫn hoặc vị trí khai báo, không đổi logic. Kiểm bằng lint, unit test, 31 e2e trên
máy chủ thật và dấu vân tay computed style 17 trang × 4 kiểu giao diện (0 khác biệt ngoài kích thước theo dữ liệu). Đổi màu
giao diện chỉ sửa `tokens.css`. Mất: lịch sử `git blame` của các file bị dời phải xem qua `git log --follow`.
