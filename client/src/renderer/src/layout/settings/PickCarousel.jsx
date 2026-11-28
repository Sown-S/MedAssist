import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'


// Hàng lựa chọn dạng băng chuyền: hiện 3 ô, nút ‹ › để chuyển qua lại thay vì xuống dòng.
export default function PickCarousel({ label, children }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ start: true, end: false })
  const sync = () => {
    const el = ref.current
    if (!el) return
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 })
  }
  useEffect(() => {
    sync()
    // Đưa ô đang chọn vào tầm nhìn khi mở.
    const on = ref.current?.querySelector('.pick.on')
    if (on) ref.current.scrollLeft = on.offsetLeft - ref.current.firstElementChild.offsetLeft
    sync()
  }, [])
  const go = (dir) => {
    const el = ref.current
    const item = el?.querySelector('.pick')
    if (!item) return
    const calm = document.documentElement.dataset.motion === 'reduce'
    el.scrollBy({ left: dir * (item.offsetWidth + 12), behavior: calm ? 'auto' : 'smooth' })
  }
  return (
    <div className="pick-car">
      <button type="button" className="pick-arr prev" onClick={() => go(-1)} disabled={edge.start} aria-label={translate('Previous')}>
        <Icon name="chevron-left" />
      </button>
      <div className="pick-grid car" role="radiogroup" aria-label={label} ref={ref} onScroll={sync}>
        {children}
      </div>
      <button type="button" className="pick-arr next" onClick={() => go(1)} disabled={edge.end} aria-label={translate('Next')}>
        <Icon name="chevron-right" />
      </button>
    </div>
  )
}
