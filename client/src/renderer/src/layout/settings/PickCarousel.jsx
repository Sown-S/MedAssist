import { useEffect, useRef } from 'react'

// Hàng lựa chọn kéo ngang có thanh trượt bên dưới (lăn chuột dọc cũng cuộn ngang), không dùng nút ‹ ›.
export default function PickCarousel({ label, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Đưa ô đang chọn vào tầm nhìn khi mở.
    const on = el.querySelector('.pick.on')
    if (on) el.scrollLeft = on.offsetLeft - el.firstElementChild.offsetLeft
    const wheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])
  return (
    <div className="pick-car">
      <div className="pick-grid car" role="radiogroup" aria-label={label} ref={ref}>
        {children}
      </div>
    </div>
  )
}
