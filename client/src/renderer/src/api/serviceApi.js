// Hoá đơn tự có dòng cận lâm sàng từ chỉ định; unbilled_items là chỉ định ngoài danh mục, quầy thêm giá tay.
import { apiGet, apiPost, apiRequest } from './client'

const V1 = '/api/v1'
const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString()

// Danh mục: mọi vai trò đọc, Admin sửa; kind: 'Service' | 'Lab'.
export const fetchServices = ({ kind, q, includeInactive = false } = {}) => apiGet(`${V1}/services?${qs({ kind, q, include_inactive: includeInactive || undefined })}`)
// Không đổi được code và kind sau khi tạo.
export const createService = (body) => apiPost(`${V1}/admin/services`, body)
export const updateService = (serviceId, fields) => apiRequest(`${V1}/admin/services/${serviceId}`, 'PATCH', fields)
// [{ price, old_price, changed_at, changed_by_name }], mới nhất trước
export const fetchPriceHistory = (serviceId) => apiGet(`${V1}/admin/services/${serviceId}/price-history`)

// items: [{ service_id, quantity }]
export const fetchPackages = (includeInactive = false) => apiGet(`${V1}/service-packages?${qs({ include_inactive: includeInactive || undefined })}`)
export const createPackage = (body) => apiPost(`${V1}/admin/service-packages`, body)
export const updatePackage = (packageId, fields) => apiRequest(`${V1}/admin/service-packages/${packageId}`, 'PATCH', fields)

// Phiếu chỉ định; send_out = true thì server đánh dấu luôn đi xét nghiệm, không cần gọi lab-out.
export const createServiceOrder = (visitId, order) => apiPost(`${V1}/visits/${visitId}/service-orders`, order)
export const fetchServiceOrders = (visitId) => apiGet(`${V1}/visits/${visitId}/service-orders`)
// Chuỗi rỗng = xoá kết quả / kết luận.
export const putServiceResults = (visitId, items = [], conclusions = []) => apiRequest(`${V1}/visits/${visitId}/service-orders/results`, 'PUT', { items, conclusions })
// Bác sĩ huỷ khi đang khám, lễ tân huỷ khi chờ thu tiền; đã có kết quả → 409 ORDER_ITEM_HAS_RESULT.
export const cancelServiceOrderItem = (itemId, reason) => apiPost(`${V1}/service-order-items/${itemId}/cancel`, { reason })
