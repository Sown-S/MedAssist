# ADR-0011: Mọi dữ liệu đọc từ server đi qua TanStack Query

**Trạng thái:** Chấp nhận. Thay phần "hàng đợi, kho vẫn là store" của [ADR-0003](0003-tanstack-query-khong-provider.md).

**Bối cảnh.** Sau ADR-0003, app có hai cách lấy dữ liệu: hook TanStack Query và các store `useSyncExternalStore` tự viết
(hàng chờ, kho, tài khoản, dịch vụ, triệu chứng). Hai cơ chế cache, hai cách làm mới, hai cách xử lý lỗi.

**Quyết định.**
- Dữ liệu server nằm trong cache của một `queryClient` (vẫn không Provider). Store cũ thành lớp mỏng trên cache: đọc bằng
  `useQuery` trong component, đọc đồng bộ ngoài React qua `lib/queryStore.js` (`watch`, `memoRead`).
- Hàng chờ: dữ liệu server ở `['queue']` / `['queue', 'stale']`; máy chỉ giữ lớp phủ của phiên (dấu "đã xem" ca cờ đỏ,
  `resumedFromLabs`). Tải định kỳ bằng `refetchInterval` (`useQueueSync`).
- Dữ liệu giữ suốt phiên (danh mục, hàng chờ…) dùng `keepForSession`; test chỉ xoá các khoá còn lại sau mỗi test.
- Ngoại lệ: cài đặt của máy (`stores/`, phần riêng máy của `settingsStore`) và trạng thái kết nối (`connectivity.js`) không phải
  dữ liệu server đọc theo khoá nên giữ store riêng.

**Hệ quả.** Một cơ chế cache, làm mới và gộp lời gọi trùng cho mọi dữ liệu server. Thao tác ghi vẫn gọi API rồi làm mới khoá
liên quan. Muốn devtools thì vẫn phải thêm Provider (chưa cần).
