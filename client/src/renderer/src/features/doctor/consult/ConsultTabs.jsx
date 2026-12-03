import VitalsFields from '../../clinical/VitalsFields'
import Button from '../../../components/Button'
import Icon from '../../../components/Icon'
import { translate } from '../../../i18n'
import { vitalsText } from '../../../domain/vitals'
import ServerHistory from '../ServerHistory'
import { isChild } from './rxDraft'

// Lưu sinh hiệu → máy chủ tính lại ưu tiên và cờ đỏ ngay; trẻ dưới 12 tuổi bắt buộc cân nặng để chốt.
export function VitalsBlock({ visit, vitals, onChange, tried, needWeight, vitalErr, dirty, onSave }) {
  return (
    <div className="vitals-block">
      <div className="sec-t" title={translate('Saved on the server:') + ' ' + vitalsText(visit.vitals)}>
        {translate('Vitals')}
      </div>
      <VitalsFields value={vitals} onChange={onChange} errorKeys={tried ? new Set([...vitalErr.map((e) => e.key), ...(needWeight ? ['weight_kg'] : [])]) : new Set()} requireWeight={isChild(visit)} />
      {vitalErr.length > 0 && <p className="small text-danger">{vitalErr.map((e) => translate(e.msg)).join(' · ')}</p>}
      {isChild(visit) && <p className="muted small">Children under 12: weight is required to finalize a prescription — doses are calculated per kg.</p>}
      <div className="vitals-save">
        {dirty && <span className="muted small">Not saved yet — the priority is recalculated when you save.</span>}
        <Button className="btn btn-primary btn-sm" disabled={!dirty} onClick={onSave}>
          <Icon name="save" /> <span>Save vitals</span>
        </Button>
      </div>
    </div>
  )
}

// Tab "Tiền sử": bệnh nền, dị ứng và lịch sử khám từ server (không tính lượt đang khám).
export function HistoryTab({ visit }) {
  return (
    <div>
      <div className="sec-t">Underlying conditions</div>
      <div className="symptom-box">{visit.history ? translate(visit.history) : translate('No chronic conditions on record.')}</div>
      <div className="sec-t">Drug allergies</div>
      <div className="symptom-box">{visit.allergies ? translate(visit.allergies) : translate('No recorded drug allergies.')}</div>
      <ServerHistory patientId={visit.patientId} excludeVisitId={visit.id} />
    </div>
  )
}
