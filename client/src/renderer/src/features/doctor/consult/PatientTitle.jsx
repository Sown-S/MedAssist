import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { translate } from '../../../i18n'
import Badge from '../../../components/Badge'
import { askPregnancy, PREGNANCY_LABEL } from '../../../domain/patient'

const STATUS_CHIP = { waiting: 'WAITING', in_exam: 'IN CONSULTATION', labs: 'WAITING FOR LABS' }

// Tên và thông tin bệnh nhân đang khám hiện ở chỗ tiêu đề trang trên thanh trên cùng (thay "Khám bệnh & Kê đơn").
// Không có thanh trên (màn thử nghiệm) thì hiện ngay trong trang.
export default function PatientTitle({ visit }) {
  const [host, setHost] = useState(null)
  useLayoutEffect(() => setHost(document.querySelector('.top .ttl')), [])
  const body = (
    <div className="pt-ttl">
      <h2>
        <span className="clip">{visit.name}</span>
        {visit.triage === 'emergency' ? <Badge tone="danger">{translate('Emergency')}</Badge> : visit.priority ? <Badge tone="warning">{translate('Priority')}</Badge> : null}
        {STATUS_CHIP[visit.status] && <span className="plain">{translate(STATUS_CHIP[visit.status])}</span>}
      </h2>
      <div className="meta">
        <span className="num">
          {String(visit.ticket).padStart(3, '0')} · {visit.patientCode ?? visit.patientId}
        </span>
        <span>
          {visit.age !== '' ? visit.age + ' ' + translate('yrs') + ' · ' : ''}
          {translate(visit.gender)}
        </span>
        {askPregnancy(visit.gender, visit.age) &&
          (visit.pregnancy === 'yes' ? <Badge tone="warning">{translate(PREGNANCY_LABEL.yes)}</Badge> : <span>{translate(PREGNANCY_LABEL[visit.pregnancy ?? ''])}</span>)}
      </div>
    </div>
  )
  return host ? createPortal(body, host) : body
}
