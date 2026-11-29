import Icon from './Icon'

// title / text viết tiếng Anh, tự dịch qua runtime JSX.
export default function EmptyState({ icon = 'search', title, text, children, className = '' }) {
  return (
    <div className={'empty' + (className ? ' ' + className : '')}>
      <div className="ill">
        <Icon name={icon} />
      </div>
      {title && <b>{title}</b>}
      {text && <span>{text}</span>}
      {children}
    </div>
  )
}
