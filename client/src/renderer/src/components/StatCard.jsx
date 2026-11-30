import Icon from './Icon'
import { translate } from '../i18n'
import CountUp from './CountUp'

// undefined = chưa có dữ liệu → khung xương, không hiện 0 gây hiểu nhầm.
const Figure = ({ value }) => (value === undefined ? <i className="skel-n" aria-label={translate('Loading…')} /> : <CountUp value={value} />)

// Giữ class .tile.rt và .val vì test và phím tắt đọc số qua đó.
export function HomeTile({ value, label, sub, icon = 'chart', tone = 'b', alert, onClick, title }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag className={'tile rt htile ' + tone + (alert ? ' alert' : '') + (onClick ? ' click' : '')} onClick={onClick} title={title} {...(onClick ? { type: 'button' } : {})}>
      <span className="htile-h">
        <span className="htile-ic">
          <Icon name={icon} />
        </span>
        <span className="tl">{translate(label)}</span>
        {alert && <span className="htile-ping" aria-hidden="true" />}
        {onClick && <Icon name="arrow-up-right" className="htile-go" />}
      </span>
      <b className="num rt-n val htile-n">
        <Figure value={value} />
      </b>
      {sub ? <span className="htile-s">{sub}</span> : <span className="htile-s">&nbsp;</span>}
    </Tag>
  )
}

export default function StatCard(props) {
  return <HomeTile {...props} />
}

// c: màu icon ('p' | 'n' | 'd' | 'w' | 's').
export function Kpi({ c = 'p', icon, label, value, go, alert, onClick }) {
  return (
    <button type="button" className={'kpi' + (alert ? ' alert' : '')} onClick={onClick} style={onClick ? undefined : { cursor: 'default' }}>
      <div className="kpi-h">
        <div className={'ico ' + c}>
          <Icon name={icon} />
        </div>
        {translate(label)}
      </div>
      <div className="val num">
        <Figure value={value} />
      </div>
      {go && <span className="go">{go}</span>}
    </button>
  )
}
