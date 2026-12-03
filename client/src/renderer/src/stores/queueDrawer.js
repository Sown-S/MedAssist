import { useSyncExternalStore } from 'react'

// Ngăn kéo hàng chờ của màn Khám: mở/đóng từ mục "Hàng chờ" trên thanh bên hoặc ngay trong ngăn kéo; nhớ theo máy.
const KEY = 'medassist_doc_queue_drawer'
const subs = new Set()
let open = (() => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
})()

export function setQueueDrawer(value) {
  const next = typeof value === 'function' ? value(open) : !!value
  if (next === open) return
  open = next
  try {
    localStorage.setItem(KEY, open ? '1' : '0')
  } catch {
    /* không lưu được thì chỉ nhớ trong phiên */
  }
  subs.forEach((f) => f())
}

const subscribe = (f) => (subs.add(f), () => subs.delete(f))
export const useQueueDrawer = () => useSyncExternalStore(subscribe, () => open)
