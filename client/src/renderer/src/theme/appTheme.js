// Riêng máy này, không gửi server; ghi lên <html> dạng data-* để CSS đổi bộ biến.
const KEYS = { mode: 'medassist_color_mode', font: 'medassist_font_size', scale: 'medassist_ui_scale', motion: 'medassist_motion', accent: 'medassist_accent' }
// Màu trạng thái không đổi theo màu phòng khám.
export const ACCENTS = [
  // Mặc định là giao diện gốc màu phẳng; các màu khác có dải màu, tuỳ sở thích.
  { key: 'default', label: 'Default', color: '#1877F2' },
  { key: 'blue', label: 'Medical blue', color: '#1877F2', grad: 'linear-gradient(135deg,#1877F2,#0EA5E9)' },
  { key: 'teal', label: 'Teal', color: '#0A8F80', soft: '#DDF3EF', side: '#072624', grad: 'linear-gradient(135deg,#0A8F80,#0891B2)' },
  // Hoàng hôn: tím mận, logo dải tím → cam đào.
  { key: 'sunset', label: 'Sunset', color: '#9333EA', soft: '#F3E8FF', side: '#2A1033', grad: 'linear-gradient(135deg,#9333EA,#EC4899,#FB923C)' }
]
export const COLOR_MODES = [
  { key: 'light', label: 'Light', icon: 'sun' },
  { key: 'dark', label: 'Dark', icon: 'moon' },
  { key: 'system', label: 'Match Windows', icon: 'monitor' }
]
// Cỡ chữ = thu phóng cả giao diện để bố cục không vỡ ở cỡ lớn.
export const UI_SCALES = [0.9, 1, 1.1, 1.2, 1.3]

const read = (k, ok, d) => {
  try {
    const v = localStorage.getItem(KEYS[k])
    return ok.includes(v) ? v : d
  } catch {
    return d
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(KEYS[k], v)
  } catch {
    /* máy chặn lưu cục bộ: vẫn đổi ngay, chỉ không nhớ sau khi mở lại */
  }
}

export const getColorMode = () => read('mode', ['light', 'dark', 'system'], 'light')
export function getUiScale() {
  try {
    const v = Number(localStorage.getItem(KEYS.scale))
    if (UI_SCALES.includes(v)) return v
    // Đổi lựa chọn Nhỏ / Vừa / Lớn đã lưu trên máy sang thang mới.
    return { sm: 0.9, lg: 1.1 }[localStorage.getItem(KEYS.font)] ?? 1
  } catch {
    return 1
  }
}
export const getAccent = () =>
  read(
    'accent',
    ACCENTS.map((a) => a.key),
    'default'
  )
export const getReduceMotion = () => read('motion', ['reduce', 'auto'], 'auto') === 'reduce'

const media = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
const resolve = (mode) => (mode === 'system' ? (media?.matches ? 'dark' : 'light') : mode)

export function applyAppearance() {
  if (typeof document === 'undefined') return
  const el = document.documentElement
  el.dataset.theme = resolve(getColorMode())
  el.dataset.accent = getAccent()
  const scale = getUiScale()
  if (window.api?.view) window.api.view.setZoom(scale)
  else el.style.zoom = scale === 1 ? '' : String(scale)
  if (getReduceMotion()) el.dataset.motion = 'reduce'
  else delete el.dataset.motion
}
media?.addEventListener?.('change', () => getColorMode() === 'system' && applyAppearance())

export function setColorMode(v) {
  write('mode', v)
  applyAppearance()
}
export function setUiScale(v) {
  write('scale', String(v))
  applyAppearance()
}
export function setReduceMotion(on) {
  write('motion', on ? 'reduce' : 'auto')
  applyAppearance()
}
export function setAccent(v) {
  write('accent', v)
  applyAppearance()
}
