import { useQuery } from '@tanstack/react-query'
import { apiGet } from '../api/client'
import { errorMessage } from '../api/errors'
import { queryClient } from '../lib/queryClient'

// Đọc dữ liệu server qua TanStack Query (cache dùng chung theo khoá, tự gộp các lần gọi trùng).
// key = null → không gọi (data null, không loading, không lỗi). poll = số ms tải lại định kỳ.
// Trả { data, loading, error (câu hiển thị được), reload() }.
export function useServerQuery(key, queryFn, { poll, keep = false, staleTime } = {}) {
  const enabled = key != null
  const q = useQuery({ queryKey: key ?? ['off'], queryFn, enabled, refetchInterval: poll, staleTime, placeholderData: keep ? (prev) => prev : undefined }, queryClient)
  return {
    data: q.data ?? null,
    loading: enabled && q.isPending && !q.isError,
    error: q.error ? errorMessage(q.error) : null,
    reload: () => q.refetch()
  }
}

// GET một đường dẫn API (khoá cache theo đường dẫn).
export function useApiData(path) {
  return useServerQuery(path == null ? null : ['api', path], () => apiGet(path))
}
