import { useEffect, useState } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { queryClient } from '../../lib/queryClient'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { getHistory, getVisitRecord, VISIT_STATUS_LABEL, PRIORITY_LABEL } from '../../api/emrApi'
import { vitalsText } from '../../domain/vitals'
import { toLabOrder } from '../../api/serviceStore'
import { LabOrderResults } from './doctorShared'
import DocumentModal from '../clinical/DocumentModal'
import { useAuth } from '../../context/AuthContext'
import { ageFrom } from '../../api/clinicApi'
import { money, fmtDateTime } from '../../lib/format'
import Skeleton from '../../components/Skeleton'
import { ErrorNote } from '../../components/DataState'
import Badge from '../../components/Badge'

// Lịch sử khám từ server (FR04); bấm một lượt để xem đầy đủ. excludeVisitId = lượt đang khám;
// onLoaded(history) để trang cha lấy thông tin bệnh nhân.
const PAGE = 10

export default function ServerHistory({ patientId, excludeVisitId, onLoaded }) {
  const [withCancelled, setWithCancelled] = useState(false)
  const [open, setOpen] = useState(null)
  // Từng trang 10 lượt (useInfiniteQuery): “Xem thêm” nạp trang kế; đổi bệnh nhân hoặc bộ lọc thì nạp lại từ đầu.
  const q = useInfiniteQuery(
    {
      queryKey: ['history-pages', patientId, withCancelled],
      queryFn: ({ pageParam }) => getHistory(patientId, { limit: PAGE, offset: pageParam, includeCancelled: withCancelled }),
      initialPageParam: 0,
      getNextPageParam: (last, pages) => {
        const n = pages.reduce((sum, p) => sum + p.items.length, 0)
        return n < last.total && last.items.length ? n : undefined
      },
      gcTime: 0
    },
    queryClient
  )
  const items = q.data?.pages.flatMap((p) => p.items) ?? []
  const total = q.data?.pages.at(-1)?.total ?? 0
  const err = q.error?.message ?? ''
  const loading = q.isFetching
  const first = q.data?.pages[0]
  useEffect(() => {
    if (first) onLoaded?.(first)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ báo khi trang đầu đổi
  }, [first])
  useEffect(() => setOpen(null), [patientId, withCancelled])

  const list = items.filter((v) => v.visit_id !== excludeVisitId)
  const shown = Math.max(0, total - (items.some((v) => v.visit_id === excludeVisitId) ? 1 : 0))
  return (
    <div>
      <div className="toolbar mb-12">
        <h3 className="fs-md">
          {translate('Visits')} <span className="plain">· {shown}</span>
        </h3>
        <div className="sp" />
        <label className="check">
          <input type="checkbox" checked={withCancelled} onChange={(e) => setWithCancelled(e.target.checked)} />
          {translate('Show cancelled visits')}
        </label>
      </div>
      <ErrorNote>{err}</ErrorNote>
      {!list.length && !loading && !err && <p className="muted small">{translate('No earlier visits in the system.')}</p>}
      {list.map((v) => {
        const isOpen = open === v.visit_id
        const title = v.diagnoses.length ? (v.diagnoses.find((d) => d.is_primary)?.diagnosis_name ?? v.diagnoses[0].diagnosis_name) : translate(VISIT_STATUS_LABEL[v.status] ?? v.status)
        return (
          <div key={v.visit_id} className={'visit' + (isOpen ? ' open' : '')}>
            <div
              className="visit-h"
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : v.visit_id)}
              onKeyDown={(e) => e.key === 'Enter' && setOpen(isOpen ? null : v.visit_id)}
            >
              <div className="ico n">
                <Icon name="calendar" />
              </div>
              <div className="t">
                <b>
                  {fmtDateTime(v.visit_date)} · {title}
                </b>
                <span>
                  {v.physician_name ?? ''}
                  {v.physician_name ? ' · ' : ''}
                  {translate(VISIT_STATUS_LABEL[v.status] ?? v.status)}
                  {!isOpen && v.prescription ? ' · ' + v.prescription.items.map((x) => `${x.drug_label} × ${x.quantity}`).join(', ') : ''}
                </span>
              </div>
              {v.outcome === 'Referred' && (
                <span className="badge b-danger">
                  {translate('Referred')}
                  {v.referral_facility ? ' → ' + v.referral_facility : ''}
                </span>
              )}
              {v.is_red_flag && <Badge tone="danger">{translate('Red flag')}</Badge>}
              {v.triage_priority && v.triage_priority !== 'Routine' && !v.is_red_flag && <Badge tone="warning">{translate(PRIORITY_LABEL[v.triage_priority] ?? v.triage_priority)}</Badge>}
              <Icon name="chevron-down" className="chev" />
            </div>
            <div className="visit-b">{isOpen && <VisitDetail visitId={v.visit_id} />}</div>
          </div>
        )
      })}
      {loading && <Skeleton rows={3} compact />}
      {!loading && items.length < total && (
        <button className="btn btn-ghost btn-sm" onClick={() => q.fetchNextPage()}>
          {translate('Show older visits')}
        </button>
      )}
    </div>
  )
}

// Lượt kết thúc bằng chuyển tuyến: tóm tắt giấy, in lại; bác sĩ bổ sung giấy.
const TRANSPORT_LABEL = { Ambulance: 'Ambulance', Family: 'Family vehicle', Self: 'On their own', Other: 'Other' }
function ReferralBox({ record, onSaved }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const v = record.visit
  const f = v.referral
  const p = record.patient ?? {}
  const doctor = user?.roleKey === 'doctor'
  const subject = {
    name: p.full_name ?? '',
    gender: p.gender,
    age: p.date_of_birth ? ageFrom(p.date_of_birth) : '',
    patientId: p.patient_code,
    allergies: p.allergy_notes,
    referral: f
  }
  return (
    <div className="emr-referral">
      <div className="emr-referral-head">
        <span className="badge b-danger">
          <Icon name="ban" /> {translate('Referred')}
        </span>
        <b>{f.facility_name}</b>
        <span className="small muted">
          {f.reason}
          {f.transport ? ' · ' + translate(TRANSPORT_LABEL[f.transport] ?? f.transport) : ''}
        </span>
        <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
          <Icon name="printer" /> {translate(doctor ? 'Amend / reprint' : 'Reprint')}
        </button>
      </div>
      {f.diagnosis && (
        <div className="small">
          <span>Diagnosis</span>: {f.diagnosis}
        </div>
      )}
      {f.signs && (
        <div className="small">
          <span>Warning signs</span>: {f.signs}
        </div>
      )}
      <div className="small muted">
        {translate(f.referred_by_role === 'Nurse' ? 'Recorded by' : 'Doctor')} {f.referred_by_name} · {fmtDateTime(f.referred_at)}
        {f.amended_by_name ? ' · ' + translate('amended by') + ' ' + f.amended_by_name + ' ' + fmtDateTime(f.amended_at) : ''}
      </div>
      {open && <DocumentModal subject={subject} mode={doctor ? 'amend' : 'reprint'} target={{ visitId: v.visit_id }} onDone={onSaved} onClose={() => setOpen(false)} />}
    </div>
  )
}

function VisitDetail({ visitId }) {
  const q = useQuery({ queryKey: ['visit-record', visitId], queryFn: () => getVisitRecord(visitId), gcTime: 0 }, queryClient)
  const r = q.data ?? null
  const err = q.error?.message ?? ''
  if (err) return <div className="hint-w span-all">{err}</div>
  if (!r) return <p className="muted small span-all">{translate('Loading…')}</p>
  const v = r.visit
  const vit = v.vital_signs ? vitalsText(v.vital_signs) : ''
  const payLabel = (st) => (st === 'Paid' ? 'Paid' : st === 'Cancelled' ? 'Cancelled' : 'Awaiting payment')
  return (
    <>
      <span className="k">{translate('Reason for visit')}</span>
      <span>
        {v.chief_complaint}
        {v.free_text_description && v.free_text_description !== v.chief_complaint && <span className="muted"> — {v.free_text_description}</span>}
      </span>
      <span className="k">{translate('Vital signs')}</span>
      <span>{vit || '—'}</span>
      {v.is_red_flag && v.red_flag_reason && (
        <>
          <span className="k">{translate('Red flag')}</span>
          <span className="text-danger">{v.red_flag_reason}</span>
        </>
      )}
      <span className="k">{translate('Diagnoses')}</span>
      <span>
        {r.diagnoses.length
          ? r.diagnoses.map((d) => (
              <div key={d.diagnosis_id} style={d.confirmed_by_physician ? undefined : { textDecoration: 'line-through', color: 'var(--ink-3)' }}>
                {d.icd10_code && <b className="num">{d.icd10_code}</b>} {d.diagnosis_name}
                {!d.is_primary && <span className="muted"> · {translate('Secondary')}</span>}
                {!d.confirmed_by_physician && <span className="muted"> ({translate('withdrawn')})</span>}
                {d.clinical_notes && <div className="muted">{d.clinical_notes}</div>}
              </div>
            ))
          : translate('No diagnosis recorded.')}
      </span>
      <span className="k">{translate('Lab tests & diagnostics')}</span>
      <span>{(r.service_orders ?? []).length ? r.service_orders.map((o) => <LabOrderResults key={o.order_id} order={toLabOrder(o)} />) : translate('None ordered')}</span>
      <span className="k">{translate('Prescription')}</span>
      <span>
        {r.prescription?.items.length
          ? r.prescription.items.map((x) => (
              <div key={x.item_id}>
                {x.drug_label} ×{x.quantity} {x.unit}
                <span className="muted">
                  {' '}
                  · {[x.dosage, x.frequency, x.duration_days + ' ' + translate('days')].join(' · ')}
                  {x.dispense_status !== 'Dispensed' ? ' · ' + translate(x.dispense_status === 'Skipped' ? 'Skipped' : 'Waiting to dispense') : ''}
                  {x.skip_reason ? ' — ' + x.skip_reason : ''}
                </span>
              </div>
            ))
          : translate('No prescription.')}
      </span>
      {r.invoice && (
        <>
          <span className="k">{translate('Invoice')}</span>
          <span>
            <span className="num">{money(r.invoice.total_amount)}</span> · {translate(payLabel(r.invoice.payment_status))} · <span className="num muted">{r.invoice.invoice_code}</span>
          </span>
        </>
      )}
      <span className="k">{translate('Staff')}</span>
      <span>
        {translate('Reception')}: {r.nurse_name ?? '—'} · {translate('Doctor')}: {r.physician_name ?? '—'}
      </span>
      {v.outcome === 'Referred' && v.referral && (
        <div className="span-all">
          <ReferralBox record={r} onSaved={() => q.refetch()} />
        </div>
      )}
    </>
  )
}
