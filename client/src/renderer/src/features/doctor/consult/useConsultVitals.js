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

// Sinh hiệu ở phiếu khám: so với bản đã lưu trên máy chủ, lưu riêng, đánh giá lại cho phép hạ mức,
// và lưu bù trước khi chốt (ensureSaved). onRerun: tăng lượt chạy lại AI sau khi máy chủ tính lại.
export function useConsultVitals({ visit, d, vitalErr, onVisitSaved, onRerun }) {
  const { showToast } = useToast()
  // Sinh hiệu đã gửi lên lượt khám này — mốc so sánh để chốt lại (vd sau lỗi thiếu thuốc) không gửi trùng.
  const sentVitals = useRef(null)
  // Sinh hiệu đang có trên máy chủ: lần lưu gần nhất ở phiếu này, nếu chưa lưu thì sinh hiệu lúc tiếp đón.
  const savedVitals = () => (sentVitals.current?.id === visit.id ? sentVitals.current.vitals : vitalsFromForm(vitalsToForm(normalizeVitals(visit.serverVitals ?? {}))))
  const vitalsDirty = !sameVitals(vitalsFromForm(d.vitals), savedVitals())
  const [vitalsTried, setVitalsTried] = useState(false)

  // Lưu sinh hiệu ngay khi bác sĩ đo lại: máy chủ chạy lại luật (Node 1) trong cùng lần lưu và trả mức ưu tiên,
  // cờ đỏ mới → báo ngay, tải lại hàng đợi (huy hiệu Cấp cứu) và lần đánh giá mới (khung cờ đỏ ở đầu phiếu).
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

  // Lưu thường chỉ nâng mức; gõ nhầm sinh hiệu làm bật cờ đỏ → sửa lại rồi đánh giá lại cho phép hạ mức.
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

  // Sinh hiệu sửa ở tab Sinh hiệu mà chưa bấm Lưu (cân nặng trẻ em in lên đơn) → lưu vào lượt khám trước khi chốt.
  async function ensureSaved() {
    const vitalsNow = vitalsFromForm(d.vitals)
    if (sameVitals(vitalsNow, savedVitals())) return
    await updateVisit(visit.id, { vitals: vitalsNow })
    sentVitals.current = { id: visit.id, vitals: vitalsNow }
  }

  return { vitalsDirty, vitalsTried, saveVitals, reassessLower, ensureSaved }
}
