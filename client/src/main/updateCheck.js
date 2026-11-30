// Chỉ báo có bản mới, không tự tải hay cài; không import Electron để test được.
export const RELEASES_URL = 'https://github.com/Sown-S/MedAssist/releases/latest'
// Lấy mọi bản phát hành để cài lại bản trước khi bản mới có lỗi.
export const ALL_RELEASES_URL = 'https://github.com/Sown-S/MedAssist/releases'
export const LATEST_RELEASE_API = 'https://api.github.com/repos/Sown-S/MedAssist/releases/latest'
const TIMEOUT_MS = 8000

// "v0.2.4" / "0.2.4" → [0, 2, 4]; tag khác dạng (rc, beta…) → null, coi như không có bản mới.
export function parseVersion(s) {
  const m = String(s ?? '')
    .trim()
    .match(/^v?(\d+)\.(\d+)\.(\d+)$/)
  return m ? m.slice(1).map(Number) : null
}

export function isNewer(candidate, current) {
  const a = parseVersion(candidate)
  const b = parseVersion(current)
  if (!a || !b) return false
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]
  return false
}

// Ghi chú Markdown → chữ thường tối đa 800 ký tự: không hiện HTML từ Internet trong app.
export function releaseNotes(body, max = 800) {
  const text = String(body ?? '')
    .replace(/\r/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}[ \t]*/gm, '')
    .replace(/^[ \t]*[-*+][ \t]+/gm, '• ')
    .replace(/[*_`~]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text
}

// { version, notes } khi có bản mới hơn; mọi trường hợp khác, kể cả lỗi → null.
export async function fetchLatestRelease(fetchFn, currentVersion) {
  try {
    const res = await fetchFn(LATEST_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'MedAssist-Desktop' },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    })
    if (!res.ok) return null
    const body = await res.json()
    const v = parseVersion(body?.tag_name)
    return v && isNewer(body.tag_name, currentVersion) ? { version: v.join('.'), notes: releaseNotes(body.body) } : null
  } catch {
    return null
  }
}
