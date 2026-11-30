import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

// Popup gắn dưới nút chuông; chưa có chuông thì chưa hiện.
export default function BellPortal({ children }) {
  const [host, setHost] = useState(null)
  useEffect(() => setHost(document.querySelector('.top .tb.bell')), [])
  return host ? createPortal(<div className="bell-stack">{children}</div>, host) : null
}
