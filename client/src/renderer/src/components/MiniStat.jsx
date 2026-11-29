import Icon from './Icon'
import { translate } from '../i18n'
import CountUp from './CountUp'

// tone: 'p' | 's' | 'w' | 'd' | 'n'; có onClick thì ô bấm được để lọc.
export function MiniStat({ icon = 'chart', value, label, tone = 'p', alert, active, onClick, children }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag className={'sum t-' + tone + (alert ? ' alert' : '') + (onClick ? ' click' : '') + (active ? ' on' : '')} onClick={onClick} {...(onClick ? { type: 'button', 'aria-pressed': !!active } : {})}>
      <div className={'ico ' + tone}>
        <Icon name={icon} />
      </div>
      <div>
        <b className="num">{value === undefined ? <i className="skel-n" /> : <CountUp value={value} />}</b>
        <span>{typeof label === 'string' ? translate(label) : label}</span>
        {children}
      </div>
    </Tag>
  )
}

export function MiniStats({ children }) {
  return <div className="summary">{children}</div>
}
