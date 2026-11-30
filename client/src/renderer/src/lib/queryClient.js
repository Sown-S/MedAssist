import { QueryClient } from '@tanstack/react-query'

// Gọi useQuery(opts, queryClient) nên không cần Provider; tắt retry vì đa số màn đã poll định kỳ.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 2000 }
  }
})
