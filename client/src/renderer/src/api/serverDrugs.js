// Danh mục thuốc + tồn kho từ server. Kê đơn phải dùng drug_id của server nên ô tìm thuốc ở màn khám dùng danh mục này.
import { useQuery } from '@tanstack/react-query'
import { apiGet } from './client'
import { fold } from '../lib/format'
import { queryClient } from '../lib/queryClient'
import { keepForSession } from '../lib/queryStore'

const V1 = '/api/v1'
// Cache TanStack Query: nạp một lần khi cần, tải lại bằng reloadServerDrugs sau khi tồn kho đổi.
const KEY = ['drugs', 'prescribing']
keepForSession('drugs')
const NONE = []

// Tên thương mại + hàm lượng; không có tên thương mại riêng thì dùng tên hoạt chất.
// Tên đã có sẵn hàm lượng (vd "Acetylcystein 100 mg") thì không ghép thêm lần nữa.
const nameOf = (d) => {
  const base = d.trade_name && d.trade_name !== d.generic_name ? d.trade_name : d.generic_name
  return base && d.strength && base.includes(d.strength) ? base : [base, d.strength].filter(Boolean).join(' ')
}

export function toDrug(d, stock) {
  return {
    id: d.drug_id,
    name: nameOf(d),
    ingredient: d.generic_name,
    tradeName: d.trade_name,
    strength: d.strength,
    form: d.dosage_form,
    unit: d.unit,
    price: Number(d.sale_price) || 0,
    active: d.is_active,
    drugClass: d.drug_class,
    stock: { usable: stock?.usable_quantity ?? 0, nearExpiry: stock?.near_expiry_quantity ?? 0, expired: stock?.expired_quantity ?? 0 }
  }
}

async function fetchAll() {
  const drugs = []
  for (let offset = 0; ; offset += 200) {
    const page = await apiGet(`${V1}/drugs?limit=200&offset=${offset}`)
    drugs.push(...page.items)
    if (drugs.length >= page.total || !page.items.length) break
  }
  const stock = new Map((await apiGet(`${V1}/inventory/stock`)).map((s) => [s.drug_id, s]))
  return drugs.map((d) => toDrug(d, stock.get(d.drug_id)))
}

// Gọi sau khi chốt đơn (tồn thay đổi).
export function reloadServerDrugs() {
  return queryClient.fetchQuery({ queryKey: KEY, queryFn: fetchAll, staleTime: 0 }).catch(() => {})
}

// Mở màn khám thì nạp nếu chưa có; enabled = false chỉ đọc dữ liệu đã có.
export function useServerDrugs({ enabled = true } = {}) {
  const q = useQuery({ queryKey: KEY, queryFn: fetchAll, enabled, staleTime: Infinity }, queryClient)
  return { drugs: q.data ?? NONE, loaded: q.data !== undefined, error: q.error ?? null }
}

// Dòng thuốc chép từ đơn cũ không có drug_id → tìm theo tên. Lịch sử khám / hoá đơn ghi nhãn của server:
// "<hoạt chất> <hàm lượng>" hoặc "<hoạt chất> <hàm lượng> (<tên thương mại>)".
const labelsOf = (d) => [d.name, `${d.ingredient} ${d.strength}`, `${d.ingredient} ${d.strength} (${d.tradeName})`]
export const findServerDrug = (name, drugs) => drugs.find((d) => labelsOf(d).some((x) => fold(x) === fold(name))) ?? null
