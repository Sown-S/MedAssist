import Icon from '../../../components/Icon'
import { useState } from 'react'
import { useInventory, stockOf } from '../../../api/inventoryStore'
import { unitLabel } from '../../../domain/units'
import { vnd } from '../../../lib/format'
import Badge from '../../../components/ui/Badge'

// Ô tìm thuốc (tên, hoạt chất, ATC) kèm tồn dùng được. drugs: danh mục từ server; bỏ trống thì dùng kho đã nạp (inventoryStore).
// inputId / title: để trang cha gắn phím tắt (VD Alt+T ở màn khám).
export default function DrugPicker({ onPick, disabled, drugs, inputId, title }) {
  const inv = useInventory()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const needle = q.trim().toLowerCase()
  const matches = needle
    ? (drugs ?? inv.drugs).filter((d) => d.active && [d.name, d.ingredient, d.atc].some((x) => (x ?? '').toLowerCase().includes(needle))).slice(0, 8)
    : []

  function pick(d) {
    onPick(d)
    setQ('')
    setOpen(false)
  }

  return (
    <div className="search rx-search" style={{ position: 'relative', width: '100%' }}>
      <Icon name="search" />
      <input
        className="input"
        type="text"
        id={inputId}
        title={title}
        placeholder="Search the drug catalog (name, active ingredient, ATC)..."
        value={q}
        disabled={disabled}
        onChange={(e) => {
          setQ(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && matches.length) {
            e.preventDefault()
            pick(matches[0])
          }
        }}
      />
      {open && needle && (
        <div className="icd-list show rx-drop">
          {matches.map((d) => {
            const st = d.stock ?? stockOf(d, inv.batches)
            return (
              <div className="icd-opt" key={d.id} onMouseDown={() => pick(d)}>
                <b>{d.name}</b> <span className="num">{vnd(d.price)}</span>{' '}
                {st.usable > 0 ? (
                  <span className="badge b-success">
                    <span className="num">{st.usable}</span> <span>{unitLabel(d.unit)}</span>
                  </span>
                ) : st.expired > 0 ? (
                  <Badge tone="danger">Only expired batches</Badge>
                ) : (
                  <Badge tone="danger">Out of stock</Badge>
                )}
              </div>
            )
          })}
          {!matches.length && <div className="icd-opt muted">No drug in the catalog matches.</div>}
        </div>
      )}
    </div>
  )
}
