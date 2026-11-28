import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../../lib/queryClient'
import Modal, { ModalHeader } from '../../components/Modal'
import Icon from '../../components/Icon'
import PatientAlerts from '../clinical/PatientAlerts'
import { useToast } from '../../context/ToastContext'
import { translate } from '../../i18n'
import { useQueue, cancelVisit, CANCEL_REASONS, syncQueue, ST } from '../../api/queueStore'
import { apiGet } from '../../api/client'
import * as clinic from '../../api/clinicApi'
import { ticketNo } from '../../domain/ticket'
import { vitalCheck } from '../../domain/vitals'
import VitalsFields from '../clinical/VitalsFields'
import VitalProposals from '../clinical/VitalProposals'
import SymptomPanel from '../clinical/SymptomPanel'
import { normalizeVitals, vitalsToForm, vitalsFromForm } from '../../domain/vitals'
import { toPayload, extractionStale } from '../../api/symptoms'
import DocumentModal from '../clinical/DocumentModal'
import PregnancyField from '../clinical/PregnancyField'
import LowerPriorityButton from '../clinical/LowerPriorityButton'
import { askPregnancy } from '../../domain/patient'

// Quầy xử lý lượt đang chờ: sửa lượt khi bệnh nhân chuyển nặng (luật chạy lại, chỉ nâng mức) hoặc huỷ lượt (lưu lý do).

// Sinh hiệu đề xuất + lời kể của lần trích xuất ra chúng (xem extractionStale).
const NO_VITALS = { list: [], from: null }
const symMap = (list) => Object.fromEntries((list ?? []).map((x) => [x.symptom_code, { state: x.state, source: x.source }]))

export function EditWaitingModal({ visit, onClose }) {
  const { showToast } = useToast()
  const [f, setF] = useState({
    reason: visit.reason === '—' ? '' : visit.reason,
    pregnancy: '',
    ...vitalsToForm(normalizeVitals(visit.vitals))
  })
  const [syms, setSyms] = useState(symMap(visit.symptoms))
  const [tried, setTried] = useState(false)
  // Hàng đợi không kèm sinh hiệu / lời kể / triệu chứng → tải lượt khám khi mở.
  // Sau check-in server chỉ cho sửa sinh hiệu (lời kể khoá); triệu chứng vẫn sửa được.
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  // Chuyển nặng lúc chờ → lễ tân chuyển tuyến lượt này (PATCH /visits/{id}/refer).
  const [referring, setReferring] = useState(false)
  const [vitalProps, setVitalProps] = useState(NO_VITALS)
  const textLocked = visit.status !== ST.WAITING
  // Mang thai ghi theo lượt khám, sửa được khi lượt còn Waiting.
  const pregnancyAsked = !textLocked && askPregnancy(visit.gender, visit.age)
  const q = useQuery({ queryKey: ['visit-edit', visit.id], queryFn: () => Promise.all([apiGet('/api/v1/visits/' + visit.id), clinic.getVisitSymptoms(visit.id)]), gcTime: 0 }, queryClient)
  // Có dữ liệu lượt khám thì điền vào form một lần (sau đó là bản lễ tân đang sửa).
  useEffect(() => {
    if (!q.data || loaded) return
    const [v, list] = q.data
    setF({ reason: v.free_text_description ?? v.chief_complaint ?? '', pregnancy: clinic.pregnancyOf(v), ...vitalsToForm(normalizeVitals(v.vital_signs)) })
    setSyms(symMap(list.filter((x) => x.state !== 'UNKNOWN')))
    setLoaded(true)
  }, [q.data, loaded])
  useEffect(() => {
    if (q.error) showToast(translate(q.error.message), 'error')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- báo một lần mỗi lỗi
  }, [q.error])
  const vit = vitalCheck(f)

  async function extract(text, opts) {
    await clinic.updateVisit(visit.id, { text })
    return clinic.extractSymptoms(visit.id, opts)
  }
  // Lưu sinh hiệu (+ lời kể khi còn Waiting), triệu chứng, rồi chạy lại luật ưu tiên.
  // allowLower: sửa sinh hiệu gõ nhầm làm bật cờ đỏ — đánh giá lại cho phép hạ mức (lưu thường chỉ nâng mức).
  async function saveOnServer({ allowLower = false } = {}) {
    setBusy(true)
    try {
      await clinic.updateVisit(visit.id, textLocked ? { vitals: vitalsFromForm(f) } : { text: f.reason, vitals: vitalsFromForm(f), ...(pregnancyAsked ? { pregnancy: f.pregnancy } : {}) })
      await clinic.putSymptoms(visit.id, toPayload(syms))
      const a = await clinic.triggerAssessment(visit.id, { allowLower })
      syncQueue()
      const level = clinic.triageOf(a.priority?.final)
      showToast(translate(allowLower ? 'Re-assessed' : 'Visit updated') + (allowLower || level !== 'routine' ? ' · ' + translate(clinic.LEVEL_LABEL[level]) : ''))
      onClose()
    } catch (e) {
      showToast(translate(e.message), 'error')
    } finally {
      setBusy(false)
    }
  }
  function save(opts) {
    setTried(true)
    if (vit.errors.length) return showToast(translate('Check the vital signs') + ': ' + vit.errors.map((e) => translate(e)).join('; '), 'error')
    return saveOnServer(opts)
  }
  if (referring)
    return (
      <DocumentModal subject={{ ...visit, signs: [f.reason.trim()].filter(Boolean).join(' — ') }} mode="desk" target={{ visitId: visit.id }} onDone={onClose} onClose={() => setReferring(false)} />
    )

  return (
    <Modal open onClose={onClose} wide>
      <ModalHeader title={translate('Edit waiting visit') + ' — ' + ticketNo(visit.ticket) + ' ' + visit.name} onClose={onClose} />
      <div className="modal-b">
        <PatientAlerts p={visit} compact />
        <div className="sec-t">Symptoms</div>
        <SymptomPanel
          gender={visit.gender}
          value={syms}
          onChange={setSyms}
          text={f.reason}
          onText={(t) => setF((x) => ({ ...x, reason: t }))}
          textLocked={textLocked}
          onExtract={extract}
          onVitals={(list, from) => setVitalProps({ list, from })}
        />
        {pregnancyAsked && loaded && <PregnancyField value={f.pregnancy} onChange={(v) => setF((x) => ({ ...x, pregnancy: v }))} />}
        <div className="sec-t">Vital signs</div>
        <VitalProposals
          list={vitalProps.list}
          form={f}
          onApply={(fill) => setF((x) => ({ ...x, ...fill }))}
          onDrop={(keys) => setVitalProps((v) => ({ ...v, list: v.list.filter((p) => !keys.includes(p.key)) }))}
          stale={extractionStale(vitalProps.from, f.reason)}
        />
        <VitalsFields value={f} onChange={(k, v) => setF((x) => ({ ...x, [k]: v }))} errorKeys={tried ? vit.errorKeys : new Set()} />
        <p className="muted small m-0 mt-6">
          <Icon name="zap" /> {translate('Condition worsened while waiting? Update the symptoms and vital signs — the priority is re-assessed when you save.')}
        </p>
        {vit.warnings.length > 0 && (
          <p className="small text-warning m-0 mt-4">
            <Icon name="alert" /> {translate('Unusual value — please double-check')}: {vit.warnings.map((w) => translate(w)).join(' · ')}
          </p>
        )}
      </div>
      <div className="modal-f">
        <button
          className="btn btn-danger-outline mr-auto"
          onClick={() => setReferring(true)}
          title={translate('Accident, critical condition, severe breathing difficulty… — beyond the clinic: transfer now')}
        >
          <Icon name="ban" /> Emergency — transfer now
        </button>
        {(visit.triage === 'emergency' || visit.priority) && <LowerPriorityButton className="btn btn-outline" disabled={!loaded || busy} onConfirm={() => save({ allowLower: true })} />}
        <button className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-primary" disabled={!loaded || busy} onClick={() => save()}>
          <Icon name="check" /> Save
        </button>
      </div>
    </Modal>
  )
}

export function CancelVisitModal({ visit, onClose }) {
  const { showToast } = useToast()
  const { redFlags } = useQueue()
  // Ca cờ đỏ đang chờ bác sĩ đánh giá → không cho huỷ.
  const pendingFlag = redFlags.some((r) => r.visitId === visit.id && !r.doctorReview)
  const [reason, setReason] = useState('left_waiting')
  const [note, setNote] = useState('')
  async function submit() {
    const r = await cancelVisit(visit.id, { reason, note })
    if (!r.ok) return showToast(translate(r.error), 'error')
    showToast(translate('Visit cancelled') + ' — ' + ticketNo(visit.ticket))
    onClose()
  }
  return (
    <Modal open onClose={onClose}>
      <ModalHeader title={translate('Cancel visit') + ' — ' + ticketNo(visit.ticket) + ' ' + visit.name} onClose={onClose} />
      <div className="modal-b">
        <p className="muted small mt-0">The visit leaves the queue and is kept as “left without finishing” with your reason. The patient record is not deleted.</p>
        {pendingFlag && (
          <div className="banner d mb-10">
            <Icon name="ban" />
            <div className="txt">{translate('This patient has warning signs waiting for a doctor — let the doctor decide first.')}</div>
          </div>
        )}
        <div className="leave-reasons">
          {CANCEL_REASONS.map((r) => (
            <label key={r.key} className={'leave-reason' + (reason === r.key ? ' on' : '')}>
              <input type="radio" name="cancel" checked={reason === r.key} onChange={() => setReason(r.key)} /> <span>{r.label}</span>
            </label>
          ))}
        </div>
        <div className="field mt-10">
          <label>Note {reason === 'other' && <span className="req">*</span>}</label>
          <input className="input" type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Said they would come back tomorrow" />
        </div>
      </div>
      <div className="modal-f">
        <button className="btn btn-outline" onClick={onClose}>
          Back
        </button>
        <button className="btn btn-danger" disabled={pendingFlag || (reason === 'other' && !note.trim())} onClick={submit}>
          <Icon name="x" /> Cancel visit
        </button>
      </div>
    </Modal>
  )
}
