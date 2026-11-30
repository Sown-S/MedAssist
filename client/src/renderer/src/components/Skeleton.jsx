import { translate } from '../i18n'

// Khung chờ tải đúng chỗ nội dung sẽ hiện; có aria-busy và chữ ẩn cho trình đọc màn hình.
const LoadingDots = () => (
  <span className="dots" aria-hidden="true">
    <i />
    <i />
    <i />
  </span>
)

// Có label thì chỉ hiện dòng "Đang tải …", không vẽ vạch.
export default function Skeleton({ rows = 4, cols = 3, compact, label }) {
  if (label)
    return (
      <div className="skel-wait" aria-busy="true" role="status">
        {translate(label)}
        <LoadingDots />
      </div>
    )
  return (
    <div className={'skel' + (compact ? ' compact' : '')} aria-busy="true" role="status">
      <span className="sr-only">{translate('Loading…')}</span>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="skel-row">
          {Array.from({ length: cols }, (_, c) => (
            <i key={c} style={{ flex: c === 0 ? 2 : 1, opacity: 1 - r * 0.12 }} />
          ))}
        </div>
      ))}
    </div>
  )
}
