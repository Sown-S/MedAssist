import { useCallback, useRef, useState } from 'react'
import { useToast } from '../../../context/ToastContext'
import { syncQueue } from '../../../api/queueStore'
import * as clinic from '../../../api/clinicApi'
import { translate } from '../../../i18n'
import { todayVN } from '../../../lib/format'

// Hồ sơ + lượt khám trên máy chủ của form tiếp đón: tạo khi cần (trích xuất hoặc lưu), mở lại lượt đang chờ,
// huỷ lượt đã tạo nếu đóng form mà chưa lưu xong.
export function useIntakeVisit({ form, setForm, existing, setExisting, pregnancyAsked, vitals }) {
  const { showToast } = useToast()
  const [dupes, setDupes] = useState(null)
  const [idTaken, setIdTaken] = useState(false)
  const [visit, setVisit] = useState(null)
  const visitRef = useRef(null)
  // Lượt đang mở của bệnh nhân (POST /visits trả 409 PATIENT_HAS_OPEN_VISIT); adopted: đã mở lại lượt đó trong form này.
  const [openVisit, setOpenVisit] = useState(null)
  const adopted = useRef(false)
  const saved = useRef(false)

  const reset = useCallback(() => {
    setDupes(null)
    setVisit(null)
    setIdTaken(false)
    visitRef.current = null
    adopted.current = false
    setOpenVisit(null)
    saved.current = false
  }, [])

  async function ensureVisit(force = false) {
    const pregnancy = pregnancyAsked ? form.pregnancy : ''
    if (visitRef.current) {
      await clinic.updateVisit(visitRef.current.visit_id, { text: form.reason, vitals, pregnancy })
      return visitRef.current
    }
    let p = existing
    if (!p) {
      const r = await clinic.createPatient(form, { confirmDuplicate: force })
      if (!r.ok) {
        setDupes(r.duplicates)
        setIdTaken(!!r.idTaken)
        return null
      }
      p = r.patient
      setExisting(p)
      setDupes(null)
    }
    let v
    try {
      v = await clinic.createVisit(p.id, { text: form.reason, vitals, pregnancy })
    } catch (e) {
      if (e?.code !== 'PATIENT_HAS_OPEN_VISIT') throw e
      const id = e.details?.[0]?.visit_id
      const ov = id ? await clinic.getVisit(id).catch(() => null) : null
      setOpenVisit({ id, status: ov?.status, ticket: ov?.queue_number, date: ov?.queue_date, today: ov?.queue_date === todayVN() })
      return null
    }
    visitRef.current = v
    setVisit(v)
    syncQueue()
    return v
  }
  // Mở lại lượt đang chờ hôm nay ngay trong form: lời kể, sinh hiệu, triệu chứng lưu vào lượt đó (PATCH khi còn Waiting).
  async function adoptOpenVisit() {
    const ov = await clinic.getVisit(openVisit.id)
    visitRef.current = ov
    adopted.current = true
    setVisit(ov)
    setOpenVisit(null)
    if (!form.reason.trim() && (ov.free_text_description || ov.chief_complaint)) setForm((f) => ({ ...f, reason: ov.free_text_description || ov.chief_complaint }))
    if (!form.pregnancy && ov.is_pregnant != null) setForm((f) => ({ ...f, pregnancy: clinic.pregnancyOf(ov) }))
    showToast(translate('Opened the existing visit') + ' — ' + translate('No.') + ' ' + (ov.queue_number ?? ''))
  }

  // Đóng khi lượt đã tạo mà chưa lưu xong → huỷ lượt đó để không còn lượt “ma” trong hàng chờ.
  // Lượt mở lại (đã có từ trước) thì không huỷ.
  function cancelIfUnsaved() {
    if (visitRef.current && !saved.current && !adopted.current)
      clinic.cancelVisit(visitRef.current.visit_id, 'Huỷ khi đang tiếp đón (chưa lưu)').then(
        () => syncQueue(),
        () => {}
      )
  }

  return {
    visit,
    visitId: () => visitRef.current?.visit_id,
    dupes,
    setDupes,
    idTaken,
    setIdTaken,
    openVisit,
    setOpenVisit,
    ensureVisit,
    adoptOpenVisit,
    cancelIfUnsaved,
    markSaved: () => (saved.current = true),
    reset
  }
}
