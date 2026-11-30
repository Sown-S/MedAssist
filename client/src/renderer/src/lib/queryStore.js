import { queryClient } from './queryClient'

// Đọc đồng bộ cache ngoài React; watch(prefix) dùng với useSyncExternalStore. gcTime vô hạn vì có thể không có useQuery nào theo dõi.
export const sessionPrefixes = new Set()
export function keepForSession(prefix) {
  sessionPrefixes.add(prefix)
  queryClient.setQueryDefaults([prefix], { gcTime: Infinity })
}
export const watch = (prefix) => (fn) => queryClient.getQueryCache().subscribe((e) => e.query.queryKey[0] === prefix && fn())

// Chỉ dựng lại khi đầu vào đổi (so ===) để useSyncExternalStore ổn định.
export function memoRead(inputs, build) {
  let last = null
  return () => {
    const now = inputs()
    if (last && now.every((x, i) => x === last.now[i])) return last.value
    last = { now, value: build(...now) }
    return last.value
  }
}
