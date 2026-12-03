import Icon from '../../../components/Icon'
import PatientAlerts from '../../clinical/PatientAlerts'
import { translate } from '../../../i18n'
import { ClinicalInfoEditor } from './ClinicalInfoEditor'
import { PregnancyEditor } from './PregnancyEditor'
import { hhmm } from '../../../lib/format'
import LowerPriorityButton from '../../clinical/LowerPriorityButton'
import PatientTitle from './PatientTitle'

// Đầu phiếu: tên bệnh nhân lên thanh trên cùng; ở đây còn cờ đỏ, trả đơn, dị ứng và nút sửa thông tin lâm sàng.
export default function ConsultHeader({ visit, alerts, onVisitSaved, onReassessLower }) {
  return (
    <>
      <PatientTitle visit={visit} />
      <div className="card ch">
        {visit.returnNote && (
          <div className="banner w">
            <Icon name="triangle-alert" />
            <div className="txt">
              <b>
                {translate('Sent back by')} {visit.returnNote.by} · {hhmm(visit.returnNote.at)} — {translate('not enough stock, please change these drugs')}
              </b>
              {visit.returnNote.text}
            </div>
          </div>
        )}
        {alerts.map((f) => (
          <div key={f.rule_key} className="banner d">
            <Icon name="siren" />
            <div className="txt">
              <b>{translate(f.rule_type === 'RED_FLAG' ? 'Red flag' : 'Priority')}</b>
              {f.reason_text}
            </div>
          </div>
        ))}
        <PatientAlerts p={visit} />
        <div className="ch-tools">
          <ClinicalInfoEditor visit={visit} onVisitSaved={onVisitSaved} />
          <PregnancyEditor visit={visit} onVisitSaved={onVisitSaved} />
          {(visit.triage === 'emergency' || visit.priority) && onReassessLower && <LowerPriorityButton onConfirm={onReassessLower} className="btn btn-ghost btn-sm" />}
        </div>
      </div>
    </>
  )
}
