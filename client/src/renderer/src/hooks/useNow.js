import { useEffect, useState } from 'react'

// Giờ hiện tại, cập nhật 30 giây một lần (đếm thời gian chờ trong hàng đợi).
export function useNow() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])
  return now
}
