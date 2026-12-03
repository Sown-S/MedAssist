import { Fragment, useMemo, useState } from 'react'
import Icon from '../../../components/Icon'
import { stockOf } from '../../../api/inventoryStore'
import { Empty } from '../ui'
import DrugFormModal from './DrugFormModal'
import ReceiveModal from './ReceiveModal'
import StockCardModal from './StockCardModal'
import { StatusBadges, ExpiryCell } from './shared'
import { STATUS } from '../../../domain/stock'
import { SortTh, Pager } from '../../../components/Table'
import { paginate } from '../../../lib/paginate'
import { unitLabel } from '../../../domain/units'
import { BatchTable } from './BatchTable'
import { stockTotals, exportStock } from './stockSummary'
import { MiniStat, MiniStats } from '../../../components/MiniStat'
import { fmtMoney, fmtNum } from '../../../lib/format'

export const PAGE_SIZE = 10

export const GROUPS = [
  { key: 'all', label: 'All groups' },
  { key: 'regular', label: 'Regular' },
  { key: 'essential', label: 'Essential' },
  { key: 'supply', label: 'Medical supplies' }
]

const WINDOWS = [0, 30, 60, 90]

export function StockTab({ inv, user }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [status, setStatus] = useState('all')
  const [win, setWin] = useState(0)
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' })
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const [edit, setEdit] = useState(null)
  const [receive, setReceive] = useState(null)
  const [card, setCard] = useState(null)

  const rows = useMemo(() => inv.drugs.map((d) => ({ d, s: stockOf(d, inv.batches) })).filter(({ d, s }) => d.active || s.usable + s.expired > 0), [inv])
  const term = q.trim().toLowerCase()
  const filtered = rows.filter(({ d, s }) => {
    if (term && ![d.name, d.ingredient, d.atc].some((x) => (x ?? '').toLowerCase().includes(term))) return false
    if (group === 'essential' ? !d.essential : group === 'supply' ? d.kind !== 'supply' : group !== 'all' && d.group !== group) return false
    if (status !== 'all' && !s.statuses.includes(status)) return false
    if (win && !s.batches.some((b) => b.days >= 0 && b.days <= win)) return false
    return true
  })
  const key = {
    name: ({ d }) => d.name.toLowerCase(),
    usable: ({ s }) => s.usable,
    cover: ({ s }) => s.daysCover ?? Infinity,
    expiry: ({ s }) => s.nextExpiry?.expiry ?? '9999',
    value: ({ s }) => s.value,
    reorder: ({ s }) => s.reorder
  }[sort.key]
  const sorted = [...filtered].sort((a, b) => {
    const x = key(a)
    const y = key(b)
    return (x < y ? -1 : x > y ? 1 : 0) * (sort.dir === 'asc' ? 1 : -1)
  })
  const pg = paginate(sorted, page, PAGE_SIZE)

  const totals = useMemo(() => stockTotals(rows), [rows])

  const doExport = () => exportStock(sorted)

  const reset = (fn) => (v) => {
    fn(v)
    setPage(1)
  }

  return (
    <>
      <MiniStats>
        <MiniStat icon="wallet" value={fmtMoney(totals.value)} label="Usable stock value (at cost)" mono />
        <MiniStat icon="alert" tone={totals.low ? 'w' : 'n'} value={totals.low} label="Below threshold" onClick={() => reset(setStatus)('low')}>
          {totals.out > 0 && (
            <span className="is-sub">
              <span className="num">{totals.out}</span> <span>out of stock</span>
            </span>
          )}
        </MiniStat>
        {[30, 60, 90].map((w) => (
          <MiniStat
            key={w}
            icon="clock"
            tone={w === 30 && totals.w[30] ? 'd' : totals.w[w] ? 'w' : 'n'}
            value={totals.w[w]}
            label={
              <>
                <span>Batches expiring within</span> <span className="num">{w}</span> <span>days</span>
              </>
            }
            onClick={() => reset(setWin)(w)}
          />
        ))}
        <MiniStat
          icon="trash"
          tone={totals.expiredQty ? 'd' : 'n'}
          value={totals.expiredQty}
          label="Expired batches to write off"
          alert={totals.expiredQty > 0}
          onClick={() => reset(setStatus)('expired')}
        >
          {totals.expiredQty > 0 && <span className="is-sub num">{fmtMoney(totals.expiredValue)}</span>}
        </MiniStat>
      </MiniStats>

      <div className="toolbar">
        <div className="search">
          <Icon name="search" />
          <input className="input" value={q} onChange={(e) => reset(setQ)(e.target.value)} placeholder="Search by name, active ingredient, ATC code…" />
        </div>
        <div className="toolbar-r">
          <select className="input" aria-label="Filter by drug group" value={group} onChange={(e) => reset(setGroup)(e.target.value)}>
            {GROUPS.map((g) => (
              <option key={g.key} value={g.key}>
                {g.label}
              </option>
            ))}
          </select>
          <select className="input" aria-label="Filter by stock status" value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
            <option value="all">All statuses</option>
            {['ok', 'low', 'out', 'near', 'expired'].map((k) => (
              <option key={k} value={k}>
                {STATUS[k].label}
              </option>
            ))}
          </select>
          <div className="seg" title="Expiring within">
            {WINDOWS.map((w) => (
              <button key={w} className={win === w ? 'on' : ''} onClick={() => reset(setWin)(w)}>
                {w === 0 ? <span>Any expiry</span> : <span className="num">≤{w}d</span>}
              </button>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={doExport}>
            <Icon name="download" /> <span>Export to Excel (CSV)</span>
          </button>
          <button data-shortcut="new" className="btn btn-primary btn-sm" onClick={() => setReceive({})} title="Ctrl+N">
            + Receive stock
          </button>
        </div>
      </div>

      {pg.total === 0 ? (
        <Empty title="No drugs match" text="Try another keyword or filter." />
      ) : (
        <div className="tbl-wrap" tabIndex={0}>
          <table className="inv-table">
            <thead>
              <tr>
                <SortTh k="name" sort={sort} onSort={setSort}>
                  Drug
                </SortTh>
                <th>Unit</th>
                <SortTh k="usable" sort={sort} onSort={setSort} className="r num">
                  On hand
                </SortTh>
                <th className="r num">Threshold</th>
                <SortTh k="cover" sort={sort} onSort={setSort} className="r num">
                  Days of cover
                </SortTh>
                <SortTh k="reorder" sort={sort} onSort={setSort} className="r num">
                  Suggested reorder
                </SortTh>
                <SortTh k="expiry" sort={sort} onSort={setSort}>
                  Nearest usable expiry
                </SortTh>
                <SortTh k="value" sort={sort} onSort={setSort} className="r num">
                  Stock value
                </SortTh>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pg.rows.map(({ d, s }) => (
                <Fragment key={d.id}>
                  <tr className={'row-click' + (open === d.id ? ' inv-open' : '') + (!d.active ? ' ai-dim' : '')} onClick={() => setOpen(open === d.id ? null : d.id)}>
                    <td>
                      <div className="inv-drug">
                        <Icon name={open === d.id ? 'chevronDown' : 'chevronRight'} />
                        <div>
                          <b>{d.name}</b>
                          {d.group === 'controlled' && <span className="essential-chip inv-ctrl">Controlled</span>}
                          {d.essential && <span className="essential-chip">Essential</span>}
                          <div className="muted small">
                            {d.ingredient}
                            {d.atc && (
                              <>
                                {' · '}
                                <span className="num">{d.atc}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{unitLabel(d.unit)}</td>
                    <td className="r num">
                      <b className="num">{fmtNum(s.usable)}</b>
                      {s.expired > 0 && (
                        <div className="small inv-minus">
                          + <span className="num">{s.expired}</span> <span>expired</span>
                        </div>
                      )}
                    </td>
                    <td className="r num">{d.threshold}</td>
                    <td className="r num">
                      {s.daysCover == null ? (
                        <span className="muted">—</span>
                      ) : (
                        <span className={s.daysCover < 14 ? 'inv-minus' : ''}>
                          <span className="num">{s.daysCover}</span> <span className="small">days</span>
                        </span>
                      )}
                    </td>
                    <td className="r num">{s.reorder ? <b className="num">{fmtNum(s.reorder)}</b> : <span className="muted">—</span>}</td>
                    <td>
                      <ExpiryCell batch={s.nextExpiry} />
                    </td>
                    <td className="r num">{fmtMoney(s.value)}</td>
                    <td>
                      <StatusBadges statuses={s.statuses} />
                    </td>
                    <td className="acts-td" onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-sm" title="Receive stock" disabled={!d.active} onClick={() => setReceive(d)}>
                        <Icon name="download" />
                      </button>
                      <button className="btn btn-ghost btn-sm" title="Stock card" onClick={() => setCard(d)}>
                        <Icon name="clipboard" />
                      </button>
                      <button className="btn btn-ghost btn-sm" title="Edit drug information" onClick={() => setEdit(d)}>
                        <Icon name="pencil" />
                      </button>
                    </td>
                  </tr>
                  {open === d.id && (
                    <tr className="inv-batches">
                      <td colSpan={10}>
                        <BatchTable drug={d} stock={s} onReceive={() => setReceive(d)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          <Pager {...pg} onPage={setPage} />
        </div>
      )}

      <p className="muted small foot-note">
        <Icon name="repeat" />{' '}
        <span>
          Stock is issued on a FEFO basis (first expired, first out). Expired batches are excluded from “On hand” and can no longer be prescribed or sold. Suggested reorder = threshold + 30 days of
          consumption − usable stock.
        </span>
      </p>

      <DrugFormModal drug={edit} drugs={inv.drugs} user={user} onClose={() => setEdit(null)} />
      <ReceiveModal drug={receive} drugs={inv.drugs} onClose={() => setReceive(null)} />
      <StockCardModal drug={card} moves={inv.moves} onClose={() => setCard(null)} />
    </>
  )
}
