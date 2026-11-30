import { fmtDate } from '../../../lib/format'

import { STATUS } from '../../../domain/stock'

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
