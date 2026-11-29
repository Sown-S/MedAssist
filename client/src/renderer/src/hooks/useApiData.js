import { useQuery } from '@tanstack/react-query'
import { apiGet } from '../api/client'
import { errorMessage } from '../api/errors'
import { queryClient } from '../lib/queryClient'

// key = null → không gọi; poll = ms tải lại định kỳ; error là câu hiển thị được.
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
