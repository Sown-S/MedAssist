import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

// Đưa popup vào khung chuông (TopActions); khung chưa có thì chưa hiện.
export default function BellPortal({ children }) {
  const [host, setHost] = useState(null)
  useEffect(() => setHost(document.querySelector('.top .tb.bell .bell-stack')), [])
  return host ? createPortal(children, host) : null
}
