// Triệu chứng có cấu trúc (FR12, FR14): mỗi triệu chứng có một trạng thái PRESENT | ABSENT | UNKNOWN và nguồn
// (Form, Extracted, Prompt). Chỉ triệu chứng đã xác nhận mới được lưu và đưa vào luật / AI.
import { useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../lib/queryClient'
import { keepForSession, watch, memoRead } from '../lib/queryStore'
import { apiGet } from './client'
import { fold } from '../lib/format'

export const STATES = [
  { key: 'PRESENT', label: 'Yes', short: 'Yes' },
  { key: 'ABSENT', label: 'No', short: 'No' },
  { key: 'UNKNOWN', label: 'Not sure', short: '?' }
]
export const SOURCES = { Form: 'Entered', Extracted: 'From description', Prompt: 'Asked (missing info)' }

// Đề xuất (triệu chứng lẫn sinh hiệu) gắn với lời kể đã gửi trích xuất: `from` = { text, textChanged }.
// Server báo text_changed hoặc lời kể trên form đã khác → kết quả cũ, không được xác nhận cho tới khi trích xuất lại.
export const extractionStale = (from, text) => !!from && (from.textChanged || from.text !== text)

// Danh mục đang dùng (GET /symptoms) — chỉ mã trong danh mục này mới gửi được lên server (mã lạ → 422 UNKNOWN_SYMPTOM).
// Cache TanStack Query (['symptoms']), nạp một lần mỗi phiên. status: idle | loading | ready | failed.
const KEY = ['symptoms']
keepForSession('symptoms')
const watchSymptoms = watch('symptoms')
const fetchCatalog = () => apiGet('/api/v1/symptoms').then((rows) => rows.map(fromRow))
const NONE = []
const getSnapshot = memoRead(
  () => {
    const q = queryClient.getQueryState(KEY)
    return [q?.data, q?.status, q?.fetchStatus]
  },
  (list, status, fetching) => ({ list: list ?? NONE, status: list ? 'ready' : fetching === 'fetching' ? 'loading' : status === 'error' ? 'failed' : 'idle' })
)

// short: tên ngắn hiển thị (server cho phép trống); aliases: từ đồng nghĩa bệnh nhân hay dùng (“sổ mũi”, “nóng sốt”),
// chỉ dùng để tìm; detection: reported (bệnh nhân kể) | exam (dấu hiệu khi khám) | both.
// Server cũ chưa có các trường này → không có từ đồng nghĩa, coi như both, hiện tên đầy đủ.
const DETECTIONS = ['reported', 'exam', 'both']
export const fromRow = (r) => ({
  key: r.symptom_code,
  label: r.symptom_name,
  short: r.short_name?.trim() || '',
  aliases: Array.isArray(r.aliases) ? r.aliases.map((a) => String(a).trim()).filter(Boolean) : [],
  category: r.category,
  detection: DETECTIONS.includes(r.detection) ? r.detection : 'both',
  // Giới tính áp dụng (server 0.2.6): Female / Male / Any — server cũ chưa có thì coi như Any.
  sex: ['Female', 'Male'].includes(r.applicable_sex) ? r.applicable_sex : 'Any'
})

export function loadSymptomCatalog() {
  return queryClient.fetchQuery({ queryKey: KEY, queryFn: fetchCatalog, staleTime: 0 }).then(
    () => {},
    () => {}
  )
}

// Theo danh mục đang dùng, không có thì là chính mã.
export const symptomName = (code) => getSnapshot().list.find((s) => s.key === code)?.label ?? code
// Tên hiển thị: tên ngắn nếu có, không thì tên đầy đủ. title chỉ có khi tên ngắn khác tên đầy đủ (rê chuột xem).
export const displayName = (s) => s?.short || s?.label || s?.key || ''
export const fullNameTitle = (s) => (s?.short && s.short !== s.label ? s.label : undefined)
export const symptomOf = (code) => getSnapshot().list.find((s) => s.key === code)
// Dấu hiệu khi khám (detection = exam): lễ tân không hỏi được, chỉ bác sĩ ghi ở phần khám.
export const isExamSign = (s) => s?.detection === 'exam'
export const isExamCode = (code) => isExamSign(symptomOf(code))

// Hợp giới tính bệnh nhân: không biết giới tính hoặc giới tính Khác thì không lọc.
export const fitsSex = (item, gender) => !gender || gender === 'Other' || !item?.sex || item.sex === 'Any' || item.sex === gender

export function useSymptomCatalog() {
  useQuery({ queryKey: KEY, queryFn: fetchCatalog, staleTime: Infinity }, queryClient)
  const s = useSyncExternalStore(watchSymptoms, getSnapshot)
  return { ...s, reload: loadSymptomCatalog }
}

// Nhóm hiển thị gom các category của OKF; dấu hiệu nguy hiểm lên đầu. Danh mục không có category → một nhóm.
// “Dấu hiệu nguy hiểm ngoài danh mục” (out_of_scope_symptom, category system_safety) đứng cuối nhóm nguy hiểm.
export const DANGER = 'danger'
export const OUT_OF_SCOPE = 'out_of_scope_symptom'
const GROUPS = [
  [DANGER, 'Warning signs', ['red_flag_sign', 'system_safety']],
  ['general', 'General symptoms', ['constitutional', 'infectious_sign']],
  ['respiratory', 'Respiratory', ['respiratory']],
  ['ent', 'Ear, nose & throat', ['ent']],
  ['eye', 'Eyes', ['ophthalmology']],
  ['neuro', 'Neurological', ['neurological']],
  ['gi', 'Digestive', ['gastrointestinal']],
  ['msk', 'Musculoskeletal', ['musculoskeletal']],
  ['skin', 'Skin', ['dermatologic']]
]
const GROUP_OF = Object.fromEntries(GROUPS.flatMap(([key, , cats]) => cats.map((c) => [c, key])))
export const isDangerSymptom = (s) => GROUP_OF[s?.category] === DANGER
export function groupSymptoms(list) {
  if (!list.some((s) => s.category)) return [{ key: '', label: '', items: list }]
  const groups = GROUPS.map(([key, label]) => ({ key, label, items: list.filter((s) => GROUP_OF[s.category] === key) }))
  const danger = groups[0].items
  groups[0].items = [...danger.filter((s) => s.key !== OUT_OF_SCOPE), ...danger.filter((s) => s.key === OUT_OF_SCOPE)]
  // Không có nhóm “Khác”; chỉ khi danh mục thêm category mới mà client chưa biết thì mới hiện, để y tá không mất mục nào.
  const rest = list.filter((s) => !GROUP_OF[s.category])
  return [...groups, { key: 'other', label: 'Other', items: rest }].filter((g) => g.items.length)
}

// So khớp không dấu theo đầu từ: “dau bung” tìm ra “Đau bụng”. Không khớp giữa từ, và bỏ từ nối “hoặc” khỏi tên
// (KB-2026.10 có “… hoặc …” trong phần lớn tên, nên gõ “ho” từng khớp gần hết danh mục).
// Thứ tự: tên mở đầu đúng các từ đã gõ → tên có đủ các từ nguyên vẹn → còn lại (từ cuối có thể đang gõ dở).
const CONNECTORS = new Set(['hoac'])
const wordsOf = (label) =>
  fold(label)
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !CONNECTORS.has(w))
// Xét tên đầy đủ, tên ngắn và từ đồng nghĩa, lấy hạng tốt nhất. Cùng hạng thì khớp theo tên đứng trước khớp theo
// từ đồng nghĩa (hạng + 0.5).
function rankIn(label, q) {
  const words = wordsOf(label)
  if (!q.every((w) => words.some((x) => x.startsWith(w)))) return null
  return q.every((w, j) => words[j] === w) ? 0 : q.every((w) => words.includes(w)) ? 1 : 2
}
export function searchSymptoms(list, query) {
  const q = fold(query)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  if (!q.length) return []
  const hits = []
  list.forEach((s, i) => {
    const byName = [rankIn(s.label, q), s.short ? rankIn(s.short, q) : null]
    const byAlias = (s.aliases ?? []).map((a) => rankIn(a, q)).map((r) => (r === null ? null : r + 0.5))
    const ranks = [...byName, ...byAlias].filter((r) => r !== null)
    if (!ranks.length) return
    hits.push({ s, rank: Math.min(...ranks), i })
  })
  return hits.sort((a, b) => a.rank - b.rank || a.i - b.i).map((h) => h.s)
}

// Bỏ UNKNOWN vì đó là mặc định.
export const toPayload = (map) =>
  Object.entries(map)
    .filter(([, x]) => x && x.state !== 'UNKNOWN')
    .map(([code, x]) => ({ symptom_code: code, state: x.state, source: x.source }))
