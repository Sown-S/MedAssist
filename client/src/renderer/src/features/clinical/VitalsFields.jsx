import { VITAL_KEYS, vitalDef } from '../../domain/vitals'
import { translate } from '../../i18n'

// requireWeight: trẻ < 12 tuổi bắt buộc cân nặng (cần cho liều thuốc).
// Huyết áp là một ô gồm hai số "trên / dưới" như cách ghi trên máy đo; vẫn lưu hai khoá tâm thu / tâm trương.
const ORDER = ['heart_rate_bpm', 'bp', 'temperature_c', 'spo2_pct', 'respiratory_rate_bpm', 'weight_kg', 'height_cm']
const SYS = 'systolic_bp_mmhg'
const DIA = 'diastolic_bp_mmhg'
const SYS_UNIT = vitalDef(SYS).unit

function BpField({ value, onChange, errorKeys }) {
  const bad = errorKeys.has(SYS) || errorKeys.has(DIA)
  const num = (k, ph, label) => (
    <input
      id={'v-' + k}
      type="text"
      inputMode="numeric"
      className={'bp-num' + (errorKeys.has(k) ? ' bad' : '')}
      placeholder={ph}
      aria-label={translate(label)}
      title={translate(label)}
      value={value[k] ?? ''}
      onChange={(e) => onChange(k, e.target.value)}
    />
  )
  return (
    <div className={'field bp-field' + (bad ? ' invalid' : '')}>
      <label htmlFor={'v-' + SYS} title={translate('Blood pressure') + ' (' + SYS_UNIT + ')'}>
        {translate('Blood pressure')}
      </label>
      <div className={'bp-in' + (bad ? ' bad' : '')}>
        {num(SYS, vitalDef(SYS).placeholder, 'Systolic BP')}
        <span className="bp-sep" aria-hidden="true">
          /
        </span>
        {num(DIA, vitalDef(DIA).placeholder, 'Diastolic BP')}
        <span className="unit">{SYS_UNIT}</span>
      </div>
    </div>
  )
}

export default function VitalsFields({ value, onChange, errorKeys = new Set(), requireWeight = false }) {
  return (
    <div className="fg3 vitals-g">
      {ORDER.map((k) => {
        if (k === 'bp') return <BpField key="bp" value={value} onChange={onChange} errorKeys={errorKeys} />
        const d = vitalDef(k)
        const req = k === 'weight_kg' && requireWeight
        const bad = errorKeys.has(k)
        return (
          <div className={'field' + (bad ? ' invalid' : '')} key={k}>
            <label htmlFor={'v-' + k} title={translate(d.label) + ' (' + d.unit + ')'}>
              {translate(d.label)}
              {req && <span className="req">*</span>}
            </label>
            <div className="unit-in">
              <input
                id={'v-' + k}
                type="text"
                inputMode={d.decimals ? 'decimal' : 'numeric'}
                className="input"
                placeholder={req ? translate('needed for children’s doses') : d.placeholder}
                value={value[k] ?? ''}
                onChange={(e) => onChange(k, e.target.value)}
              />
              <span className="unit">{d.unit}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export { VITAL_KEYS }
