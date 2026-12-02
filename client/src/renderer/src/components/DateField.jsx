import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from './Icon'
import { getLang, translate } from '../i18n'

// Luôn hiện dd/mm/yyyy vì ô ngày của Windows theo máy có thể là mm/dd/yyyy; value vẫn là ISO yyyy-mm-dd.
const toDmy = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '')
function toIso(dmy) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dmy.trim())
  if (!m) return null
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null
  return dt.toISOString().slice(0, 10)
}
const pad = (n) => String(n).padStart(2, '0')
const isoOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`
const todayIso = () => {
  const t = new Date()
  return isoOf(t.getFullYear(), t.getMonth(), t.getDate())
}
const WEEK = { vi: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], en: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] }
const monthName = (m) => (getLang() === 'vi' ? `Tháng ${m + 1}` : new Date(2000, m, 1).toLocaleString('en-GB', { month: 'long' }))

// Lịch tự vẽ thay lịch của hệ điều hành để cùng màu giao diện; tuần bắt đầu từ thứ Hai.
// Vẽ ra <body> ở vị trí cố định cạnh ô (anchor) để không bị khung cha che hay cắt; thiếu chỗ bên dưới thì mở lên trên.
export function Calendar({ anchor, value, min, max, onPick, onClose }) {
  const start = value || (max && max < todayIso() ? max : todayIso())
  const [view, setView] = useState({ y: Number(start.slice(0, 4)), m: Number(start.slice(5, 7)) - 1 })
  const ref = useRef(null)
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    const place = () => {
      const a = anchor?.current?.getBoundingClientRect()
      const el = ref.current
      if (!a || !el) return
      const w = el.offsetWidth
      const h = el.offsetHeight
      const gap = 6
      let top = a.bottom + gap
      if (top + h > window.innerHeight - 8 && a.top - h - gap > 8) top = a.top - h - gap
      let left = a.left
      if (left + w > window.innerWidth - 8) left = a.right - w
      setPos({ top: Math.max(8, top), left: Math.max(8, left) })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchor, view])
  useEffect(() => {
    const out = (e) => !ref.current?.contains(e.target) && !anchor?.current?.contains(e.target) && onClose()
    const esc = (e) => e.key === 'Escape' && (e.stopPropagation(), onClose())
    document.addEventListener('mousedown', out)
    document.addEventListener('keydown', esc, true)
    return () => {
      document.removeEventListener('mousedown', out)
      document.removeEventListener('keydown', esc, true)
    }
  }, [onClose, anchor])

  const first = (new Date(view.y, view.m, 1).getDay() + 6) % 7
  const days = new Date(view.y, view.m + 1, 0).getDate()
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const minY = min ? Number(min.slice(0, 4)) : 1900
  const maxY = max ? Number(max.slice(0, 4)) : new Date().getFullYear() + 5
  const years = Array.from({ length: maxY - minY + 1 }, (_, i) => maxY - i)
  const move = (d) => setView(({ y, m }) => ({ y: y + Math.floor((m + d) / 12), m: (((m + d) % 12) + 12) % 12 }))
  const off = (iso) => (min && iso < min) || (max && iso > max)
  const today = todayIso()

  return createPortal(
    <div className="cal-pop" ref={ref} role="dialog" aria-label={translate('Choose from calendar')} style={pos ?? { visibility: 'hidden', top: 0, left: 0 }}>
      <div className="cal-h">
        <button type="button" className="cal-nav" onClick={() => move(-1)} aria-label={translate('Previous month')}>
          <Icon name="chevron-left" />
        </button>
        <select className="cal-sel" value={view.m} onChange={(e) => setView((v) => ({ ...v, m: Number(e.target.value) }))} aria-label={translate('Month')}>
          {Array.from({ length: 12 }, (_, m) => (
            <option key={m} value={m}>
              {monthName(m)}
            </option>
          ))}
        </select>
        <select className="cal-sel" value={view.y} onChange={(e) => setView((v) => ({ ...v, y: Number(e.target.value) }))} aria-label={translate('Year')}>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <button type="button" className="cal-nav" onClick={() => move(1)} aria-label={translate('Next month')}>
          <Icon name="chevron-right" />
        </button>
      </div>
      <div className="cal-grid">
        {WEEK[getLang() === 'vi' ? 'vi' : 'en'].map((w) => (
          <span key={w} className="cal-w">
            {w}
          </span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />
          const iso = isoOf(view.y, view.m, d)
          return (
            <button
              type="button"
              key={iso}
              className={'cal-d' + (iso === value ? ' on' : '') + (iso === today ? ' today' : '')}
              disabled={off(iso)}
              onClick={() => onPick(iso)}
              aria-pressed={iso === value}
              aria-label={toDmy(iso)}
            >
              {d}
            </button>
          )
        })}
      </div>
      <div className="cal-f">
        <button type="button" className="cal-link" disabled={off(today)} onClick={() => onPick(today)}>
          {translate('Today')}
        </button>
        {value && (
          <button type="button" className="cal-link muted" onClick={() => onPick('')}>
            {translate('Clear')}
          </button>
        )}
      </div>
    </div>,
    document.body
  )
}

export default function DateField({ value = '', onChange, min, max, className = '', title, placeholder, id, disabled, ...rest }) {
  const [text, setText] = useState(toDmy(value))
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => setText(toDmy(value)), [value])
  function commit() {
    if (!text.trim()) return value && onChange('')
    const iso = toIso(text)
    if (!iso || (min && iso < min) || (max && iso > max)) return setText(toDmy(value))
    if (iso !== value) onChange(iso)
  }
  return (
    <span ref={box} className={'datef' + (className ? ' ' + className : '') + (open ? ' open' : '')} title={title}>
      <input
        id={id}
        className="input"
        type="text"
        inputMode="numeric"
        placeholder={placeholder ?? translate('dd/mm/yyyy')}
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit())}
        {...rest}
      />
      <button
        type="button"
        className="datef-cal"
        tabIndex={-1}
        disabled={disabled}
        title={translate('Choose from calendar')}
        aria-label={translate('Choose from calendar')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="calendar" />
      </button>
      {open && (
        <Calendar
          anchor={box}
          value={value}
          min={min}
          max={max}
          onClose={() => setOpen(false)}
          onPick={(iso) => {
            setOpen(false)
            if (iso !== value) onChange(iso)
          }}
        />
      )}
    </span>
  )
}
