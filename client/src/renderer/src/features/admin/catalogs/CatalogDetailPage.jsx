import { useState } from 'react'
import Icon from '../../../components/Icon'
import { translate } from '../../../i18n'
import { ErrorNote } from '../../../components/DataState'
import { useAuth } from '../../../context/AuthContext'
import { useToast } from '../../../context/ToastContext'
import { useInventory } from '../../../api/inventoryStore'
import { ConfirmDialog, Empty } from '../ui'
import { Pager } from '../../../components/Table'
import { paginate } from '../../../lib/paginate'
import { SCHEMAS, optLabel } from './schemas'
import { useLiveCatalog, setLiveActive } from '../../../api/serviceCatalogLive'
import { RowForm } from './RowForm'
import { exportCatalog } from './catalogCsv'
import { fmtDate, fmtDateTime } from '../../../lib/format'
import Badge from '../../../components/Badge'

export default function CatalogDetailPage({ catalogKey, params, onNavigate }) {
  const s = SCHEMAS[catalogKey]
  // Dịch vụ, Xét nghiệm, Gói khám đọc / ghi qua server.
  const lc = useLiveCatalog(true)
  const cats = { services: lc.services, labs: lc.labs, packages: lc.packages }
  // Server không lưu ngày hiệu lực của giá → bỏ cột “Giá áp dụng từ”.
  const columns = s.columns.filter((c) => c.key !== 'priceHistory')
  const inv = useInventory()
  const { user } = useAuth()
  const { showToast } = useToast()
  const all = cats[catalogKey] ?? []
  const [q, setQ] = useState(params?.q ?? '')
  const [status, setStatus] = useState('active')
  const [sub, setSub] = useState('all')
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState(params?.openId ? (all.find((r) => r.id === params.openId) ?? null) : null)
  const [toggle, setToggle] = useState(null)

  const term = q.trim().toLowerCase()
  const list = all
    .filter((r) => (status === 'all' ? true : status === 'active' ? r.active : !r.active))
    .filter((r) => !s.filter || sub === 'all' || r[s.filter.field] === sub)
    .filter((r) => !term || Object.values(r).some((v) => typeof v === 'string' && v.toLowerCase().includes(term)))
    .sort((a, b) => a.code.localeCompare(b.code, 'vi', { numeric: true }))
  const pg = paginate(list, page, 15)
  const lastUpdate = all.reduce((m, r) => (r.updatedAt > m ? r.updatedAt : m), '')
  const reset = (fn) => (v) => (fn(v), setPage(1))

  return (
    <div>
      <div className="breadcrumb">
        <span className="cat-crumb" onClick={() => onNavigate('catalog')}>
          Catalog management
        </span>{' '}
        / <b>{s.title}</b>
      </div>
      <div className="pg-h">
        <div>
          <h2>{s.title}</h2>
          <p>{s.desc}</p>
        </div>
        <div className="muted small">
          <span>Last updated</span> <span className="num">{fmtDateTime(lastUpdate)}</span>
        </div>
      </div>

      {s.localNote && (
        <div className="hint-w mb-12">
          <Icon name="info" /> {translate(s.localNote)}
        </div>
      )}
      <div className="card">
        <div className="toolbar">
          <div className="search">
            <Icon name="search" />
            <input className="input" value={q} onChange={(e) => reset(setQ)(e.target.value)} placeholder="Search code or name…" />
          </div>
          <div className="toolbar-r">
            {s.filter && (
              <select className="input" value={sub} onChange={(e) => reset(setSub)(e.target.value)}>
                <option value="all">All groups</option>
                {s.filter.options.map((o) => (
                  <option key={o.key} value={o.key}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
            <div className="seg">
              {[
                ['active', 'In use'],
                ['inactive', 'Discontinued'],
                ['all', 'All']
              ].map(([k, l]) => (
                <button key={k} className={status === k ? 'on' : ''} onClick={() => reset(setStatus)(k)}>
                  {l}
                </button>
              ))}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => exportCatalog(catalogKey, list)}>
              <Icon name="download" /> <span>Export</span>
            </button>
            <button data-shortcut="new" className="btn btn-primary btn-sm" onClick={() => setEdit({})} title="Ctrl+N">
              + Add
            </button>
          </div>
        </div>

        <ErrorNote>{lc.error}</ErrorNote>
        {!lc.loaded ? (
          <p className="muted">{translate('Loading the catalog…')}</p>
        ) : pg.total === 0 ? (
          <Empty title="No records match" text="Try another keyword or filter, or import the list from a file." />
        ) : (
          <div className="tbl-wrap" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  {columns.map((c) => (
                    <th key={c.key} className={c.num ? 'num' : ''}>
                      {c.label}
                    </th>
                  ))}
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pg.rows.map((r) => (
                  <tr key={r.id} className={'row-click' + (r.active ? '' : ' ai-dim')} onClick={() => setEdit(r)}>
                    <td className="num">{r.code}</td>
                    <td>
                      <b>{r.name}</b>
                    </td>
                    {columns.map((c) => (
                      <td key={c.key} className={c.num ? 'num' : ''}>
                        {c.render ? c.render(r, cats, inv, c.key) : r[c.key] || <span className="muted">—</span>}
                      </td>
                    ))}
                    <td>{r.active ? <Badge tone="success">In use</Badge> : <Badge tone="neutral">Discontinued</Badge>}</td>
                    <td className="small">
                      <span className="num">{fmtDate(r.updatedAt)}</span>
                      <div className="muted">{r.updatedBy}</div>
                    </td>
                    <td className="acts-td" onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-sm" title="Edit" onClick={() => setEdit(r)}>
                        <Icon name="pencil" />
                      </button>
                      <button className="btn btn-ghost btn-sm" title={r.active ? 'Discontinue' : 'Re-activate'} onClick={() => setToggle(r)}>
                        <Icon name={r.active ? 'ban' : 'repeat'} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pager {...pg} onPage={setPage} />
          </div>
        )}
        <p className="muted small foot-note">
          <Icon name="lock" /> <span>Records are never deleted — discontinued codes stay readable on old records and invoices. Every change is written to the activity history.</span>
        </p>
      </div>

      {edit && <RowForm catalogKey={catalogKey} row={edit} all={all} cats={cats} inv={inv} user={user} onClose={() => setEdit(null)} />}
      <ConfirmDialog
        open={!!toggle}
        title={toggle ? translate(toggle.active ? 'Discontinue' : 'Re-activate') + ' · ' + toggle.code + ' ' + toggle.name : ''}
        message={toggle?.active ? 'The code can no longer be chosen for new records. Existing records keep it.' : 'The code can be chosen again.'}
        confirmLabel={toggle?.active ? 'Discontinue' : 'Re-activate'}
        danger={toggle?.active}
        onConfirm={async () => {
          const r = await setLiveActive(catalogKey, toggle.id, !toggle.active)
          if (!r.ok) return showToast(translate(r.error), 'error')
          showToast(toggle.active ? 'Record discontinued' : 'Record re-activated')
          setToggle(null)
        }}
        onCancel={() => setToggle(null)}
      />
    </div>
  )
}

export { optLabel }
