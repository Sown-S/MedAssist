import Icon from './Icon'
import Skeleton from './Skeleton'
import { translate } from '../i18n'

// Trạng thái dùng chung: khung skeleton khi tải, banner đỏ có nút thử lại khi lỗi.
export function LoadingBlock({ rows = 5, cols = 4, label }) {
  return (
    <div className="card">
      <Skeleton rows={rows} cols={cols} label={label} />
    </div>
  )
}

export function ErrorBlock({ message, onRetry, title }) {
  return (
    <div className="banner d" role="alert">
      <Icon name="circle-alert" />
      <div className="txt">
        <b>{title ?? translate('Failed to load data')}</b>
        {message}
      </div>
      {onRetry && (
        <button className="btn btn-outline btn-sm" onClick={onRetry}>
          <Icon name="refresh-cw" />
          {translate('Try again')}
        </button>
      )}
    </div>
  )
}

// Banner lỗi ngắn trong form; tone 'd' (lỗi) | 'w' (cảnh báo).
export function ErrorNote({ children, tone = 'd', className = '' }) {
  if (!children) return null
  return (
    <div className={'banner ' + tone + (className ? ' ' + className : '')} role="alert">
      <Icon name={tone === 'w' ? 'triangle-alert' : 'circle-alert'} />
      <div className="txt">{children}</div>
    </div>
  )
}
