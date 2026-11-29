import { useRef, useState } from 'react'
import { useToast } from '../../../context/ToastContext'
import { translate } from '../../../i18n'
import { syncQueue } from '../../../api/queueStore'
import { isServerOnline } from '../../../api/connectivity'
import { updateVisit, triageOf, visitPatch, triggerAssessment, LEVEL_LABEL } from '../../../api/clinicApi'
import { normalizeVitals, vitalsToForm, vitalsFromForm } from '../../../domain/vitals'

const sameVitals = (a, b) => {
  const ka = Object.keys(a).filter((k) => a[k] != null)
  const kb = Object.keys(b).filter((k) => b[k] != null)
  return ka.length === kb.length && ka.every((k) => String(a[k]) === String(b[k]))
}

// So với bản đã lưu, lưu bù trước khi chốt (ensureSaved).
export function useConsultVitals({ visit, d, vitalErr, onVisitSaved, onRerun }) {
  const { showToast } = useToast()
  // Mốc so sánh để chốt lại không gửi trùng.
  const sentVitals = useRef(null)
  // Sinh hiệu đang có trên máy chủ: lần lưu gần nhất ở phiếu này, nếu chưa lưu thì sinh hiệu lúc tiếp đón.
  const savedVitals = () => (sentVitals.current?.id === visit.id ? sentVitals.current.vitals : vitalsFromForm(vitalsToForm(normalizeVitals(visit.serverVitals ?? {}))))
  const vitalsDirty = !sameVitals(vitalsFromForm(d.vitals), savedVitals())
  const [vitalsTried, setVitalsTried] = useState(false)

  // Máy chủ chạy lại luật ngay khi lưu → báo cờ đỏ mới và tải lại hàng đợi, đánh giá.
  async function saveVitals() {
    if (!isServerOnline()) {
      showToast(translate('No connection to the clinic server — the vitals cannot be saved now. Your notes are kept on this computer.'), 'error')
      return false
    }
    setVitalsTried(true)
    if (vitalErr.length) {
      showToast(translate('Check the vital signs') + ': ' + vitalErr.map((e) => translate(e.msg)).join('; '), 'error')
      return false
    }
    const vitalsNow = vitalsFromForm(d.vitals)
    let r
    try {
      r = await updateVisit(visit.id, { vitals: vitalsNow })
    } catch (e) {
      showToast(translate(e.message || 'Something went wrong'), 'error')
      return false
    }
    sentVitals.current = { id: visit.id, vitals: vitalsNow }
    if (r) onVisitSaved?.(visitPatch(r))
    onRerun()
    syncQueue()
    const level = r?.is_red_flag ? 'emergency' : triageOf(r?.triage_priority)
    if (level === 'emergency') showToast(translate('Vitals saved') + ' · ' + translate('Red flag') + (r.red_flag_reason ? ': ' + r.red_flag_reason : ''), 'error')
    else if (level === 'high') showToast(translate('Vitals saved') + ' · ' + translate('High priority'), 'warning')
    else showToast('Vitals saved')
  }

  // Sinh hiệu chưa lưu thì lưu trước để máy chủ tính theo số đúng.
  async function reassessLower() {
    if (vitalsDirty && (await saveVitals()) === false) return
    let r
    try {
      r = await triggerAssessment(visit.id, { allowLower: true })
    } catch (e) {
      return showToast(translate(e.message || 'Something went wrong'), 'error')
    }
    onRerun()
    syncQueue()
    showToast(translate('Re-assessed') + ' · ' + translate(LEVEL_LABEL[triageOf(r?.priority?.final)]))
  }

  // Lưu sinh hiệu chưa bấm Lưu trước khi chốt vì cân nặng trẻ em in lên đơn.
  async function ensureSaved() {
    const vitalsNow = vitalsFromForm(d.vitals)
    if (sameVitals(vitalsNow, savedVitals())) return
    await updateVisit(visit.id, { vitals: vitalsNow })
    sentVitals.current = { id: visit.id, vitals: vitalsNow }
  }

  return { vitalsDirty, vitalsTried, saveVitals, reassessLower, ensureSaved }
}
