import { PAYMENT_METHODS } from '../api/settingsStore'

// Hoá đơn pending chưa chọn hình thức → '—'.
export const methodLabel = (k) => (k ? (PAYMENT_METHODS.find((m) => m.key === k)?.label ?? k) : '—')

export const PAY_STATUS = {
  unpaid: { label: 'Not paid', cls: 'b-warning' },
  pending: { label: 'Awaiting payment', cls: 'b-warning' },
  processing: { label: 'Waiting for transfer', cls: 'b-info' },
  paid: { label: 'Paid', cls: '' },
  cancelled: { label: 'Cancelled', cls: 'b-neutral' }
}
