// Hỏi /health mỗi ~3 giây; không trả lời → chế độ chỉ đọc, có lại thì tự mở.
import { useEffect, useSyncExternalStore } from 'react'
import { getBaseUrl } from './serverConfig'
import { subscribeSlow, isServerSlow } from './client'

const INTERVAL_MS = 3000
const TIMEOUT_MS = 2500
let reachable = true
let online = typeof navigator === 'undefined' ? true : navigator.onLine
const subs = new Set()
const emit = () => subs.forEach((f) => f())
const subscribe = (f) => (subs.add(f), () => subs.delete(f))
const snapshot = () => online && reachable

// reason của AI: disabled | unreachable | no_model | worker_stopped; thiếu reason → coi là tạm hỏng.
const AI_OK = { ok: true, reason: null, detail: '' }
let ai = AI_OK
function readAi(body) {
  const a = body?.ai
  // ok = null: CSDL lỗi nên server chưa kiểm AI — giữ trạng thái cũ.
  if (!a || a.ok === null || a.ok === undefined) return
  const next = a.ok ? AI_OK : { ok: false, reason: a.reason ?? 'unreachable', detail: a.detail ?? '' }
  if (next.ok !== ai.ok || next.reason !== ai.reason || next.detail !== ai.detail) {
    ai = next
    emit()
  }
}

// Version máy chủ đọc kèm /health; khác client thì cảnh báo.
let serverVersion = null
function readVersion(body) {
  const v = typeof body?.version === 'string' ? body.version : null
  if (v && v !== serverVersion) {
    serverVersion = v
    emit()
  }
}

async function probe() {
  let ok = false
  try {
    const res = await fetch(getBaseUrl() + '/health', { signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' })
    // /health trả 503 khi CSDL lỗi: máy chủ vẫn trả lời nhưng không ghi được → coi như mất kết nối.
    ok = res.ok
    const body = await res.json().catch(() => null)
    readAi(body)
    readVersion(body)
  } catch {
    ok = false
  }
  if (ok !== reachable) {
    reachable = ok
    emit()
  }
}

// Mốc lần hỏi kế tiếp — banner mất kết nối đếm ngược theo mốc này.
let nextAt = 0
const subsTick = new Set()
export const subscribeNextProbe = (f) => (subsTick.add(f), () => subsTick.delete(f))
export const getNextProbeAt = () => nextAt
const tick = () => ((nextAt = Date.now() + INTERVAL_MS), subsTick.forEach((f) => f()))
// Nút “Thử lại ngay” trên banner.
export function probeNow() {
  tick()
  return probe()
}

let started = false
function start() {
  if (started) return
  started = true
  window.addEventListener('online', () => ((online = true), emit(), probe()))
  window.addEventListener('offline', () => ((online = false), emit()))
  tick()
  probe()
  setInterval(() => (tick(), probe()), INTERVAL_MS)
}

export function useServerOnline() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, snapshot)
}
export const isServerOnline = snapshot

// true khi có yêu cầu chờ server quá 5 giây (xem timedFetch trong client.js).
export const useServerSlow = () => useSyncExternalStore(subscribeSlow, isServerSlow)

// { ok, reason, detail } của AI: ẩn khi disabled, khoá nút khi hỏng, tự mở lại khi ok.
export function useAiHealth() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, () => ai)
}

// null khi chưa kết nối lần nào hoặc server không báo.
export function useServerVersion() {
  useEffect(start, [])
  return useSyncExternalStore(subscribe, () => serverVersion)
}
