import { useEffect, useState } from 'react'
import Modal, { ModalHeader } from '../../components/Modal'
import { useToast } from '../../context/ToastContext'
import Icon from '../../components/Icon'
import { syncQueue } from '../../api/queueStore'
import * as clinic from '../../api/clinicApi'
import { VITAL_KEYS, vitalCheck, vitalsFromForm } from '../../domain/vitals'
import { toPayload, useSymptomCatalog, fitsSex } from '../../api/symptoms'
import { ageOf, askPregnancy } from '../../domain/patient'
import { translate } from '../../i18n'
import { printTicket } from './queuePrint'
import { ticketNo } from '../../domain/ticket'
import PatientAlerts from '../clinical/PatientAlerts'
import { PHONE_RE, DOB_RE, ID_RE, EditPatient, NewPatientFields, DuplicateBanner } from '../clinical/PatientFields'
import OpenVisitBanner from '../clinical/OpenVisitBanner'
import PregnancyField from '../clinical/PregnancyField'
import { useIntakeVisit } from './intake/useIntakeVisit'
import IntakeClinical from './intake/IntakeClinical'


const SAVED_FLASH_MS = 650

// Sinh hiệu đề xuất + lời kể của lần trích xuất ra chúng (xem extractionStale).
const NO_VITALS = { list: [], from: null }

const VITALS_EMPTY = Object.fromEntries(VITAL_KEYS.map((d) => [d.key, '']))
const EMPTY = { name: '', dob: '', gender: '', phone: '', idNumber: '', history: '', allergies: '', ...VITALS_EMPTY, pregnancy: '', reason: '', ticket: '' }

// patient = null: đăng ký bệnh nhân mới (kiểm tra trùng trước khi tạo) rồi cấp số.
// patient có sẵn: tiếp đón bệnh nhân cũ, thông tin hành chính chỉ đọc. Mức ưu tiên do luật đặt, lễ tân không nâng tay.
export default function IntakeModal({ open, onClose, onRedFlag, patient = null }) {
  const { showToast } = useToast()
  const [form, setForm] = useState(EMPTY)
  const [syms, setSyms] = useState({})
  const symCatalog = useSymptomCatalog()
  const [print, setPrint] = useState(true)
  const [touched, setTouched] = useState(false)
  const [existing, setExisting] = useState(patient)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  // Lưu xong: nút hiện ✓ “Đã lưu” một nhịp ngắn rồi mới đóng, để lễ tân thấy ngay là đã lưu.
  const [done, setDone] = useState(false)
  // Chờ y tá xác nhận, không tự điền.
  const [vitalProps, setVitalProps] = useState(NO_VITALS)

  const field = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) })
  const errors = existing
    ? {}
    : {
        name: !form.name.trim(),
        gender: !form.gender,
        phone: !PHONE_RE.test(form.phone.trim()),
        dob: !DOB_RE.test(form.dob.trim()) || ageOf(form.dob) === '',
        idNumber: !!form.idNumber.trim() && !ID_RE.test(form.idNumber.trim())
      }
  const vit = vitalCheck(form)
  const invalid = Object.values(errors).some(Boolean)
  const age = existing ? ageOf(existing.dob) : ageOf(form.dob)
  const child = age !== '' && age < 12
  // Đổi giới tính (hoặc trích xuất thêm) mà có triệu chứng không hợp giới tính (vd khí hư âm đạo với nam) → bỏ khỏi danh sách,
  // không để triệu chứng đang bị ẩn vẫn được lưu.
  const sex = existing ? existing.gender : form.gender
  const pregnancyAsked = askPregnancy(sex, age)
  useEffect(() => {
    const bad = symCatalog.list.filter((s) => syms[s.key] && !fitsSex(s, sex)).map((s) => s.key)
    if (bad.length) setSyms((cur) => Object.fromEntries(Object.entries(cur).filter(([k]) => !bad.includes(k))))
  }, [sex, syms, symCatalog.list])
  // Luật cờ đỏ / ưu tiên chạy ở server khi lưu (POST /visits/{id}/assessment).
  const vitals = vitalsFromForm(form)
  const draft = () => existing ?? { name: form.name.trim(), gender: form.gender, age: ageOf(form.dob), allergies: form.allergies.trim(), history: form.history.trim() }
  const iv = useIntakeVisit({ form, setForm, existing, setExisting, pregnancyAsked, vitals })
  const { visit, dupes, idTaken, openVisit, setOpenVisit, ensureVisit, adoptOpenVisit, reset: resetVisit } = iv

  useEffect(() => {
    if (!open) return
    // Mang thai hỏi lại ở mỗi lượt khám — không điền sẵn từ lần trước.
    setForm(EMPTY)
    setSyms({})
    setEditing(false)
    setTouched(false)
    setExisting(patient)
    setVitalProps(NO_VITALS)
    resetVisit()
  }, [open, patient, resetVisit])

  // Chuyển tuyến cấp cứu cần hồ sơ bệnh nhân — bệnh nhân mới thì tạo hồ sơ trước.
  async function ensurePatientId() {
    if (existing) return existing.id
    setTouched(true)
    if (invalid) {
      showToast(translate('Fill in the patient’s name, date of birth, gender and phone first.'), 'error')
      return null
    }
    const r = await clinic.createPatient(form, { confirmDuplicate: false })
    if (!r.ok) {
      iv.setDupes(r.duplicates)
      iv.setIdTaken(!!r.idTaken)
      showToast(translate('This patient may already have a record — choose it in the form, then refer again.'), 'error')
      return null
    }
    setExisting(r.patient)
    return r.patient.id
  }
  // Chuyển tuyến cần lượt / hồ sơ trên server.
  const redFlagInfo = () => ({
    ...draft(),
    id: existing?.id,
    signs: form.reason.trim(),
    visitId: iv.visitId(),
    chief: form.reason,
    vitals,
    ensurePatient: ensurePatientId
  })
  function checkForm() {
    setTouched(true)
    if (vit.errors.length) {
      showToast(translate('Check the vital signs') + ': ' + vit.errors.map((e) => translate(e)).join('; '), 'error')
      return false
    }
    if (child && !String(form.weight_kg).trim()) {
      showToast(translate('Enter the child’s weight (kg) — it is needed for the prescription.'), 'error')
      return false
    }
    return !!existing || !invalid
  }
  // Server trích xuất từ free_text_description nên phải có lượt khám đã lưu lời kể.
  async function extract(text, opts) {
    if (!checkForm()) throw Object.assign(new Error('form'), { code: 'FORM' })
    const v = await ensureVisit()
    if (!v) throw Object.assign(new Error('duplicate'), { code: 'FORM' })
    return clinic.extractSymptoms(v.visit_id, opts)
  }
  async function handleSave(force = false) {
    if (!checkForm()) return
    setBusy(true)
    try {
      const v = await ensureVisit(force)
      if (!v) return
      await clinic.putSymptoms(v.visit_id, toPayload(syms))
      // Luật cờ đỏ / ưu tiên chạy ngay trong POST; phần AI chạy nền.
      const a = await clinic.triggerAssessment(v.visit_id)
      iv.markSaved()
      syncQueue()
      const level = clinic.triageOf(a.priority?.final)
      const name = existing?.name ?? form.name.trim()
      if (print) printTicket({ ticket: v.queue_number, name, priority: level !== 'routine', arrivedAt: v.visit_date })
      setDone(true)
      await new Promise((r) => setTimeout(r, SAVED_FLASH_MS))
      setDone(false)
      onClose()
      const no = ticketNo(v.queue_number)
      if (level === 'emergency') showToast(translate('Emergency — placed at the top of the queue; doctors have been alerted') + ' · ' + no)
      else showToast('Visit created — queue number ' + no + (level === 'high' ? ' · ' + translate('Priority') : ''))
    } catch (e) {
      showToast(translate(e.message), 'error')
    } finally {
      setBusy(false)
    }
  }
  // Đóng khi lượt đã tạo mà chưa lưu xong → huỷ lượt đó để không còn lượt “ma” trong hàng chờ.
  function close() {
    iv.cancelIfUnsaved()
    onClose()
  }
  async function pickRecord(d) {
    setExisting(await clinic.getPatient(d.id))
  }

  const err = (k) => touched && errors[k]

  return (
    <Modal open={open} onClose={close} wide="xl">
      <ModalHeader title={existing ? translate('New visit') + ' — ' + existing.name : 'Register new patient & create visit'} onClose={close} />

      {/* Hai cột như mẫu: trái thông tin bệnh nhân, phải triệu chứng và sinh hiệu. */}
      <div className="modal-b flush">
        <div className="intake">
          <section>
            {existing && <div className="sec-t mt-0">Patient details</div>}
            {existing ? (
              <>
                <div className="pl-summary">
                  {existing.code && <span className="num">{existing.code}</span>}
                  <span>{translate(existing.gender)}</span>
                  <span>
                    {existing.dob} ({ageOf(existing.dob)} {translate('yrs')})
                  </span>
                  <span className="num">{existing.phone}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditing(!editing)}>
                    <Icon name="pencil" /> {editing ? translate('Close') : translate('Edit details')}
                  </button>
                </div>
                {editing && <EditPatient p={existing} onSaved={(p) => (setExisting(p), setEditing(false))} />}
                <PatientAlerts p={existing} />
              </>
            ) : (
              <NewPatientFields form={form} field={field} err={err} onDob={(dob) => setForm((f) => ({ ...f, dob }))} />
            )}

            {openVisit && <OpenVisitBanner v={openVisit} onOpen={adoptOpenVisit} onClose={() => setOpenVisit(null)} />}
            {dupes && !existing && <DuplicateBanner dupes={dupes} allowNew={!idTaken} onPick={pickRecord} onCreateNew={() => handleSave(true)} />}
            {pregnancyAsked && <PregnancyField value={form.pregnancy} onChange={(v) => setForm((f) => ({ ...f, pregnancy: v }))} />}
            <div className="sec-t">
              <Icon name="ticket" />
              <span>Queue number</span>
            </div>
            <div className="qno">
              <span className="n num">{visit ? ticketNo(visit.queue_number) : '—'}</span>
              <div className="grow">
                <b>{visit ? translate('Queue number') + ' ' + ticketNo(visit.queue_number) : translate('Issued when saved')}</b>
                <div className="muted small">{translate('Issued by the server when the visit is saved')}</div>
              </div>
              <label className="check">
                <input type="checkbox" checked={print} onChange={(e) => setPrint(e.target.checked)} />
                <span>Print queue ticket</span>
              </label>
            </div>
          </section>

          <IntakeClinical
            sex={sex}
            syms={syms}
            setSyms={setSyms}
            form={form}
            setForm={setForm}
            onExtract={extract}
            vitalProps={vitalProps}
            setVitalProps={setVitalProps}
            vit={vit}
            touched={touched}
            child={child}
          />
        </div>
      </div>

      <div className="modal-f">
        {!existing && (
          <span className="muted small">
            <Icon name="info" /> {translate('Fill in the name, date of birth, gender and phone number first.')}
          </span>
        )}
        <span className="sp" />
        <button className="btn btn-danger-outline" onClick={() => onRedFlag(redFlagInfo())}>
          <Icon name="siren" />
          {translate('Emergency warning signs')}
        </button>
        <button className="btn btn-outline" onClick={close}>
          Cancel
        </button>
        <button
          data-shortcut="save"
          className={'btn btn-primary' + (done ? ' is-done' : '')}
          onClick={() => handleSave(false)}
          disabled={busy || (touched && invalid && !existing)}
          aria-busy={busy || undefined}
        >
          {done ? <Icon name="check" /> : busy ? <span className="spinner btn-spinner" aria-hidden="true" /> : <Icon name="ticket" />}
          {done ? translate('Saved') : busy ? translate('Saving…') : translate(existing ? 'Create visit & issue number' : 'Save & issue number')}
        </button>
      </div>
    </Modal>
  )
}
