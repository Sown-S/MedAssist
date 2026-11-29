import { getReduceMotion } from './appTheme'

// Hiệu ứng chạy bằng JS phải hỏi motionOff() vì CSS tự tắt còn JS thì không.

// Tắt khi bật Giảm hiệu ứng, Windows giảm chuyển động, hoặc thiếu matchMedia (jsdom).
export function motionOff() {
  if (getReduceMotion()) return true
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// "89.000 đ" → {n:89000, post:' đ', sep:'.'}; số thập phân không đếm.
export function splitNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) && Number.isInteger(value) ? { n: value, pre: '', post: '', sep: '' } : null
  if (typeof value !== 'string') return null
  const m = value.match(/^(\D*?)(\d{1,3}(?:\.\d{3})+|\d+)(\D*)$/)
  if (!m || /[,]\d/.test(m[3])) return null
  return { n: Number(m[2].replace(/\./g, '')), pre: m[1], post: m[3], sep: m[2].includes('.') ? '.' : '' }
}

export function joinNumber(parts, n) {
  const digits = String(Math.round(n))
  const body = parts.sep ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, parts.sep) : digits
  return parts.pre + body + parts.post
}
