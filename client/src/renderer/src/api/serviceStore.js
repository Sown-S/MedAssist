// Dịch vụ, xét nghiệm, gói khám và phiếu chỉ định khi chạy với server (ERD v2.1). Phiếu server được đổi sang dạng
// phiếu client để printLabOrder, labRows, LabOrderResults dùng chung cho hai chế độ.
import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'
import { ApiError } from './client'
import { fetchServices, fetchPackages, fetchServiceOrders } from './serviceApi'

const refText = (x) => x.ref_text || (x.ref_low != null || x.ref_high != null ? `${x.ref_low ?? ''}–${x.ref_high ?? ''}${x.unit ? ' ' + x.unit : ''}` : '')

// Giữ item_id làm code để khoá kết quả "<order_id>:<item_id>" khớp labRows.
// Dịch vụ khám trong gói (group_key "consult") không có kết quả → không đưa vào danh sách xét nghiệm.
export const toLabOrder = (o) => ({
  id: o.order_id,
  at: o.ordered_at,
  by: o.ordered_by_name ?? '',
  diagnosis: o.diagnosis ?? '',
  note: o.note ?? '',
  conclusion: o.conclusion ?? '',
  packageName: o.package_name ?? '',
  other: '',
  tests: o.items
    .filter((x) => x.group_key !== 'consult')
    .map((x) => ({
      code: x.item_id,
      itemId: x.item_id,
      name: x.item_name,
      sample: x.sample ?? '',
      result: x.result ?? '',
      cancelled: x.status === 'Cancelled',
      inPackage: x.in_package,
      ref: refText(x)
    }))
})

export const apiMessage = (e) => (e instanceof ApiError ? (e.details?.[0]?.message ?? e.message) : 'Cannot reach the clinic server. Check the server address and the network connection.')

// Phiếu chỉ định của một lượt khám (cache TanStack Query theo lượt). visitId = null → không nạp.
// setOrders sửa tạm dữ liệu đang hiện (vd vừa lưu kết quả) trước khi tải lại.
const NONE = []
export function useServiceOrders(visitId) {
  const key = ['service-orders', visitId]
  const q = useQuery({ queryKey: key, queryFn: () => fetchServiceOrders(visitId).then((list) => list.map(toLabOrder)), enabled: !!visitId }, queryClient)
  return {
    orders: q.data ?? NONE,
    loaded: q.data !== undefined,
    error: q.error ? apiMessage(q.error) : '',
    reload: () => (visitId ? q.refetch().then(() => {}) : Promise.resolve()),
    setOrders: (next) => queryClient.setQueryData(key, (cur) => (typeof next === 'function' ? next(cur ?? NONE) : next))
  }
}

// Dịch vụ và gói khám đang dùng (để chỉ định).
export function useServiceCatalog({ enabled = true } = {}) {
  const q = useQuery({ queryKey: ['services', 'orderable'], queryFn: () => Promise.all([fetchServices(), fetchPackages()]), enabled }, queryClient)
  const [services, packages] = q.data ?? [NONE, NONE]
  return { services, packages, loaded: q.data !== undefined || q.isError, error: q.error ? apiMessage(q.error) : '', reload: () => (enabled ? q.refetch().then(() => {}) : Promise.resolve()) }
}

// Chỉ định được: mọi xét nghiệm và dịch vụ không phải khám bệnh (siêu âm, điện tim, thủ thuật…).
export const orderable = (services) => services.filter((s) => s.is_active !== false && (s.kind === 'Lab' || s.group_key !== 'consult'))
