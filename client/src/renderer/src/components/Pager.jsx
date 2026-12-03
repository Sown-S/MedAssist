import { useEffect, useState } from 'react'
import Icon from './Icon'
import { translate } from '../i18n'

// Phân trang gọn ‹ [n] / N › cho danh sách trong popup; gõ số rồi Enter hoặc rời ô để nhảy trang.
export default function Pager({ page, total, onChange, label = 'Page number' }) {
  const [draft, setDraft] = useState(String(page + 1))
  useEffect(() => setDraft(String(page + 1)), [page])
  if (total <= 1) return null
  const go = (p) => onChange(Math.min(total - 1, Math.max(0, p)))
  const commit = () => {
    const n = parseInt(draft, 10)
    if (Number.isFinite(n)) go(n - 1)
    else setDraft(String(page + 1))
  }
  return (
    <div className="mini-pager" role="navigation" aria-label={translate(label)}>
      <button type="button" className="mp-btn" onClick={() => go(page - 1)} disabled={page === 0} aria-label={translate('Previous page')}>
        <Icon name="chevron-left" />
      </button>
      <input
        className="mp-in num"
        inputMode="numeric"
        value={draft}
        aria-label={translate(label)}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
      <span className="mp-of num">/ {total}</span>
      <button type="button" className="mp-btn" onClick={() => go(page + 1)} disabled={page >= total - 1} aria-label={translate('Next page')}>
        <Icon name="chevron-right" />
      </button>
    </div>
  )
}
