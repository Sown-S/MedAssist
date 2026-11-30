import { PERIODS } from '../lib/period'
import { ymd } from '../lib/format'
import DateField from './DateField'
import { translate } from '../i18n'

export default function PeriodPicker({ period, date, onChange }) {
  return (
    <div className="period">
      <div className="seg">
        {PERIODS.filter((p) => p.key !== 'date').map((p) => (
          <button key={p.key} className={period === p.key ? 'on' : ''} onClick={() => onChange(p.key, date)}>
            {p.label}
          </button>
        ))}
      </div>
      <DateField
        className={(period === 'date' ? 'on' : '') + ' w-160'}
        value={period === 'date' ? date : ''}
        max={ymd(new Date())}
        title={translate('Pick a date')}
        onChange={(v) => onChange(v ? 'date' : 'today', v)}
      />
    </div>
  )
}
