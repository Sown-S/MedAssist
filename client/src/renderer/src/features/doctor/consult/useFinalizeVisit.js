import { useState } from 'react'
import { useAsyncAction } from '../../../hooks/useAsyncAction'
import { useToast } from '../../../context/ToastContext'
import { translate } from '../../../i18n'
import { syncQueue } from '../../../api/queueStore'
import { reloadServerDrugs } from '../../../api/serverDrugs'
import { syncDiagnoses, savePrescription, confirmPrescription, completeExam, shortageOf } from '../../../api/examApi'
import { isServerOnline } from '../../../api/connectivity'
import { deleteDraft } from '../../../stores/draftStore'
import { serverItem } from './rxDraft'
import { clinicalNotes } from './finalizeCheck'

// Chốt phiếu khám. Trả [runFinalize(andNext), finalizing, short]: short = danh sách thuốc thiếu sau lỗi 409.
// Nút và phím tắt dùng chung một khoá — bấm liên tiếp cũng chỉ chốt một đơn.
export function useFinalizeVisit({ visit, d, srvDrugs, ai, problem, saveLabResults, ensureVitalsSaved, setTried, setTab, onDone, onNext }) {
  const { showToast } = useToast()
  const [short, setShort] = useState(null)

  // Đồng bộ chẩn đoán → lưu đơn nháp → xác nhận. Thiếu thuốc (409 STOCK_SHORTAGE) → liệt kê từng thuốc,
  // chẩn đoán đã lưu giữ nguyên, chốt lại được.
  async function finalizeOnServer(andNext) {
    const mapped = d.rx.map((l) => serverItem(l, srvDrugs))
    const bad = mapped.find((x) => x.error)
    if (bad) return showToast(bad.error, 'error')
    // Kết quả cận lâm sàng lưu ở phiếu chỉ định — ghi trước khi chốt.
    if (!(await saveLabResults())) return
    const notes = clinicalNotes(d)
    try {
      await ensureVitalsSaved()
      await syncDiagnoses(visit.id, { primary: d.diagnosis, extra: d.diagnosesExtra ?? [], notes: notes || null, candidates: ai.candidates, assessmentId: ai.assessment_id })
      if (mapped.length) {
        await savePrescription(
          visit.id,
          mapped.map((x) => x.item)
        )
        await confirmPrescription(visit.id)
      } else await completeExam(visit.id)
    } catch (e) {
      if (e.code === 'STOCK_SHORTAGE') {
        setShort(
          shortageOf(
            e,
            mapped.map((x) => x.line)
          )
        )
        reloadServerDrugs()
      }
      return showToast(e.message || translate('Something went wrong'), 'error')
    }
    setShort(null)
    deleteDraft(visit.id)
    reloadServerDrugs()
    await syncQueue()
    showToast(mapped.length ? 'Prescription confirmed — stock deducted, sent to reception for dispensing and payment' : 'Visit completed — sent to reception for payment')
    onDone()
    if (andNext) onNext?.()
  }

  function finalize(andNext = false) {
    // Mất kết nối máy chủ → không chốt, phiếu nháp vẫn giữ ở máy này.
    if (!isServerOnline()) return showToast(translate('No connection to the clinic server — the visit cannot be finalized now. Your notes are kept on this computer.'), 'error')
    setTried(true)
    if (problem) {
      if (problem.startsWith('Enter the child') || problem.startsWith('Check the vital')) setTab('vitals')
      return showToast(translate(problem), 'error')
    }
    return finalizeOnServer(andNext)
  }
  const [runFinalize, finalizing] = useAsyncAction(finalize)
  return { runFinalize, finalizing, short }
}
