import { useState } from 'react'
import { translate } from '../../../i18n'
import { fmtDate } from '../../../utils/format'

export const STATUS = {
  ok: { label: 'Sufficient', cls: 'b-success' },
  low: { label: 'Low stock', cls: 'b-warning' },
  out: { label: 'Out of stock', cls: 'b-danger' },
  near: { label: 'Near expiry', cls: 'b-warning' },
  expired: { label: 'Has expired batches', cls: 'b-danger' },
  inactive: { label: 'Discontinued', cls: 'b-neutral' }
}

export const MOVE_TYPES = {
  in: 'Stock in',
  out: 'Stock out',
  return: 'Returned to stock'
}

export function StatusBadges({ statuses }) {
  return (
    <div className="inv-status">
      {statuses.map((s) => (
        <span key={s} className={'badge ' + STATUS[s].cls}>
          {STATUS[s].label}
        </span>
      ))}
    </div>
  )
}

export function ExpiryCell({ batch }) {
  if (!batch) return <span className="muted">—</span>
  const d = batch.days
  const cls = d < 0 ? 'inv-exp bad' : d <= 30 ? 'inv-exp bad' : d <= 90 ? 'inv-exp warn' : 'inv-exp'
  return (
    <span className={cls}>
      <span className="num">{fmtDate(batch.expiry)}</span>{' '}
      {d < 0 ? (
        <span className="small">(expired)</span>
      ) : d <= 90 ? (
        <span className="small">
          (<span className="num">{d}</span> <span>days left</span>)
        </span>
      ) : null}
    </span>
  )
}

// Có BOM UTF-8 để Excel mở đúng tiếng Việt; tiêu đề cột dịch theo ngôn ngữ đang chọn.
export function exportCsv(fileName, headers, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  const text = [headers.map((h) => esc(translate(h))), ...rows.map((r) => r.map(esc))].map((r) => r.join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

const PAGER_WINDOW = 5
export function Pager({ page, pages, total, from, to, onPage }) {
  const [jump, setJump] = useState('')
  if (total === 0) return null
  const start = Math.max(1, Math.min(page - Math.floor(PAGER_WINDOW / 2) + 1, pages - PAGER_WINDOW + 1))
  const end = Math.min(pages, start + PAGER_WINDOW - 1)
  const btn = (n) => (
    <button key={n} className={page === n ? 'active' : ''} onClick={() => onPage(n)}>
      {n}
    </button>
  )
  function go(e) {
    e.preventDefault()
    const n = parseInt(jump, 10)
    if (n >= 1) onPage(Math.min(n, pages))
    setJump('')
  }
  return (
    <div className="pager">
      <span>
        <span className="num">
          {from}–{to}
        </span>{' '}
        <span>of</span> <span className="num">{total}</span>
      </span>
      <div className="pager-btns">
        <button disabled={page === 1} onClick={() => onPage(page - 1)}>
          ‹
        </button>
        {start > 1 && btn(1)}
        {start > 2 && <span className="pager-gap">…</span>}
        {Array.from({ length: end - start + 1 }, (_, i) => btn(start + i))}
        {end < pages - 1 && <span className="pager-gap">…</span>}
        {end < pages && btn(pages)}
        <button disabled={page === pages} onClick={() => onPage(page + 1)}>
          ›
        </button>
        {pages > PAGER_WINDOW && (
          <form className="pager-jump" onSubmit={go}>
            <span>Go to page</span>
            <input className="input" type="number" aria-label="Page number" min="1" max={pages} value={jump} onChange={(e) => setJump(e.target.value)} />
            <button type="submit" disabled={!jump}>
              Select
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export function paginate(list, page, size) {
  const pages = Math.max(1, Math.ceil(list.length / size))
  const p = Math.min(page, pages)
  return { rows: list.slice((p - 1) * size, p * size), page: p, pages, total: list.length, from: list.length ? (p - 1) * size + 1 : 0, to: Math.min(p * size, list.length) }
}

export function SortTh({ k, sort, onSort, children, className }) {
  const on = sort.key === k
  return (
    <th className={'inv-sort' + (on ? ' on' : '') + (className ? ' ' + className : '')} onClick={() => onSort(on && sort.dir === 'asc' ? { key: k, dir: 'desc' } : { key: k, dir: 'asc' })}>
      {children} <span className="inv-sort-ic">{on ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
    </th>
  )
}
