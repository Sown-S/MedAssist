import { queryClient } from './queryClient'

// Dữ liệu server giữ trong cache TanStack Query nhưng cần đọc đồng bộ ngoài React (hàm nghiệp vụ, kiểm tra trước khi
// gọi API). watch(prefix) báo khi một khoá bắt đầu bằng prefix đổi; dùng với useSyncExternalStore và một hàm đọc có nhớ.
// Khoá được giữ suốt phiên (gcTime vô hạn) vì có thể không có useQuery nào đang theo dõi.
export const sessionPrefixes = new Set()
export function keepForSession(prefix) {
  sessionPrefixes.add(prefix)
  queryClient.setQueryDefaults([prefix], { gcTime: Infinity })
}
export const watch = (prefix) => (fn) => queryClient.getQueryCache().subscribe((e) => e.query.queryKey[0] === prefix && fn())

// Hàm đọc có nhớ: chỉ dựng lại kết quả khi một trong các giá trị đầu vào đổi (so ===), để useSyncExternalStore ổn định.
export function memoRead(inputs, build) {
  let last = null
  return () => {
    const now = inputs()
    if (last && now.every((x, i) => x === last.now[i])) return last.value
    last = { now, value: build(...now) }
    return last.value
  }
}
