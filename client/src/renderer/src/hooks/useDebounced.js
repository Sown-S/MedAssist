import { useEffect, useState } from 'react'

// Giá trị chỉ cập nhật sau khi ngừng đổi ms mili giây (ô tìm kiếm: gõ xong mới hỏi server).
export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}
