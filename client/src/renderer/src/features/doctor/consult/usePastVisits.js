import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../../../lib/queryClient'
import { getHistory } from '../../../api/emrApi'

// Các lần khám trước của bệnh nhân (GET /patients/{id}/history, mới nhất trước), đổi về dạng dòng mà phiếu khám dùng:
// "Lần khám trước" và nút lặp lại đơn gần nhất.
const historyItem = (x) => {
  const dx = x.diagnoses.find((g) => g.is_primary) ?? x.diagnoses[0]
  return {
    id: x.visit_id,
    statusAt: x.visit_date,
    rxAt: x.prescription?.confirmed_at ?? null,
    diagnosis: dx ? [dx.icd10_code, dx.diagnosis_name].filter(Boolean).join(' — ') : '',
    rx: (x.prescription?.items ?? []).map((l) => ({ name: l.drug_label, qty: l.quantity, unit: l.unit, usage: `${l.dosage} — ${l.frequency} — ${l.duration_days} ngày` }))
  }
}
const NONE = []
export function usePastVisits(visit) {
  const q = useQuery({ queryKey: ['history', visit.patientId, 10], queryFn: () => getHistory(visit.patientId, { limit: 10 }) }, queryClient)
  return q.data ? q.data.items.filter((x) => x.visit_id !== visit.id).map(historyItem) : NONE
}
