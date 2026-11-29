import { z } from 'zod'

// Kiểm response bằng zod sinh từ OpenAPI nhưng không bao giờ chặn: dev cảnh báo một lần mỗi endpoint, bản phát hành bỏ qua.
const MODE = import.meta.env?.MODE
let report = MODE === 'development' || MODE === 'eval' ? (label, issues) => console.warn(`[api] ${label} lệch hợp đồng`, issues) : null
const warned = new Set()

export const setShapeReporter = (fn) => {
  report = fn
  warned.clear()
}

export function checkShape(schema, data, label) {
  if (!report) return data
  const r = schema.safeParse(data)
  if (!r.success && !warned.has(label)) {
    warned.add(label)
    report(
      label,
      r.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`)
    )
  }
  return data
}

export const listOf = (schema) => z.array(schema)
