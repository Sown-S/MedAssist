import Icon from '../../../components/Icon'
import { translate } from '../../../i18n'
import { extractionStale } from '../../../api/symptoms'
import VitalsFields from '../../clinical/VitalsFields'
import VitalProposals from '../../clinical/VitalProposals'
import SymptomPanel from '../../clinical/SymptomPanel'

// Cột phải form tiếp đón: lời kể + triệu chứng, sinh hiệu (đề xuất từ lời kể chờ y tá xác nhận, không tự điền).
export default function IntakeClinical({ sex, syms, setSyms, form, setForm, onExtract, vitalProps, setVitalProps, vit, touched, child }) {
  const vWarn = vit.warnings
  return (
    <section>
      <div className="sec-t mt-0">
        <Icon name="message-square-text" />
        <span>Symptoms</span>
      </div>
      <SymptomPanel
        gender={sex}
        value={syms}
        onChange={setSyms}
        text={form.reason}
        onText={(t) => setForm((f) => ({ ...f, reason: t }))}
        onExtract={onExtract}
        onVitals={(list, from) => setVitalProps({ list, from })}
      />

      <div className="sec-t">
        <Icon name="activity" />
        <span>Vital signs</span>
      </div>
      <VitalProposals
        list={vitalProps.list}
        form={form}
        onApply={(fill) => setForm((f) => ({ ...f, ...fill }))}
        onDrop={(keys) => setVitalProps((v) => ({ ...v, list: v.list.filter((p) => !keys.includes(p.key)) }))}
        stale={extractionStale(vitalProps.from, form.reason)}
      />
      <VitalsFields value={form} onChange={(k, v) => setForm((f) => ({ ...f, [k]: v }))} errorKeys={touched ? vit.errorKeys : new Set()} requireWeight={child} />
      {touched && vit.errors.length > 0 && (
        <p className="small text-danger vit-note">
          <Icon name="ban" /> {vit.errors.map((w) => translate(w)).join(' · ')}
        </p>
      )}
      {vWarn.length > 0 && (
        <p className="small text-warning vit-note">
          <Icon name="alert" /> {translate('Unusual value — please double-check')}: {vWarn.map((w) => translate(w)).join(' · ')}
        </p>
      )}
    </section>
  )
}
