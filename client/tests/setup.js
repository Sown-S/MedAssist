import { afterEach, vi } from 'vitest'
import { queryClient } from '../src/renderer/src/lib/queryClient'
import { sessionPrefixes } from '../src/renderer/src/lib/queryStore'

// Giao diện mặc định tiếng Việt; test kiểm chữ gốc tiếng Anh nên chọn sẵn tiếng Anh trước khi nạp i18n.
localStorage.setItem('medassist_lang', 'en')

// Store giả lập log các lời gọi POST mẫu — tắt cho kết quả test dễ đọc.
vi.spyOn(console, 'log').mockImplementation(() => {})

afterEach(() => {
  vi.useRealTimers()
  // Dữ liệu giữ suốt phiên (danh mục, hàng chờ…) sống qua các test trong cùng file như trong app; phần còn lại xoá.
  queryClient.removeQueries({ predicate: (q) => !sessionPrefixes.has(q.queryKey[0]) })
})
