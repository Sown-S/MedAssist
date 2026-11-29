// Trạng thái tồn kho của một thuốc (nhãn tự dịch qua runtime i18n, cls = lớp badge).
export const STATUS = {
  ok: { label: 'Sufficient', cls: 'b-success' },
  low: { label: 'Low stock', cls: 'b-warning' },
  out: { label: 'Out of stock', cls: 'b-danger' },
  near: { label: 'Near expiry', cls: 'b-warning' },
  expired: { label: 'Has expired batches', cls: 'b-danger' },
  inactive: { label: 'Discontinued', cls: 'b-neutral' }
}
