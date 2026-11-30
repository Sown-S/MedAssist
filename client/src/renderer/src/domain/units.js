// Đơn vị tính của thuốc (khoá lưu trên server → nhãn hiển thị, nhãn tự dịch qua runtime i18n).
const UNITS = [
  { key: 'tablet', label: 'Tablet' },
  { key: 'capsule', label: 'Capsule' },
  { key: 'sachet', label: 'Sachet' },
  { key: 'tube', label: 'Tube' },
  { key: 'bottle', label: 'Bottle' },
  { key: 'ampoule', label: 'Ampoule' },
  { key: 'box', label: 'Box' },
  { key: 'pack', label: 'Pack' }
]
export const unitLabel = (k) => UNITS.find((u) => u.key === k)?.label ?? k
