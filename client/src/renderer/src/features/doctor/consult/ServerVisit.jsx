import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../../../lib/queryClient'
import { translate } from '../../../i18n'
import { getVisitDetail } from '../../../api/clinicApi'

// Hàng đợi chỉ có tóm tắt nên tải đủ dữ liệu trước khi mở phiếu; update gộp phần vừa lưu.
export function ServerVisit({ visit, children }) {
  const key = ['visit-detail', visit.id, visit.patientId]
  const q = useQuery({ queryKey: key, queryFn: () => getVisitDetail(visit.id, visit.patientId), staleTime: Infinity, gcTime: 0 }, queryClient)
  if (q.error) return <p className="muted">{translate(q.error.message)}</p>
  if (!q.data) return <p className="muted">{translate('Loading the visit…')}</p>
  const update = (patch) => queryClient.setQueryData(key, (x) => ({ ...x, ...patch }))
  const detail = q.data
  return children({ ...visit, ...detail }, update)
}
