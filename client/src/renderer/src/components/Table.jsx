// Thành phần bảng dùng chung: phân trang (dùng với lib/paginate.js) và tiêu đề cột bấm để sắp xếp.
import { useState } from 'react'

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

export function SortTh({ k, sort, onSort, children, className }) {
  const on = sort.key === k
  return (
    <th className={'inv-sort' + (on ? ' on' : '') + (className ? ' ' + className : '')} onClick={() => onSort(on && sort.dir === 'asc' ? { key: k, dir: 'desc' } : { key: k, dir: 'asc' })}>
      {children} <span className="inv-sort-ic">{on ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
    </th>
  )
}
