// API thật cho Tiếp đón và Hàng đợi; đổi dữ liệu server sang hình dạng các màn hình đang dùng.
import { apiGet, apiPost, apiRequest, ApiError } from './client'
import { checkShape, listOf } from './validate'
import { PatientOut, QueueItem } from './schemas.gen'
import { VITAL_KEYS } from '../domain/vitals'

const V1 = '/api/v1'

export const isoDob = (dmy) => {
  const m = String(dmy ?? '')
    .trim()
    .match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null
}
export const dmyDob = (iso) => {
  const m = String(iso ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}
export const maskDob = (s) => {
  const d = s.replace(/\D/g, '').slice(0, 8)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/')
}
// Mang thai ghi theo từng lượt khám (visit.is_pregnant, server 0.2.6): 'yes' | 'no' | '' (chưa hỏi) ↔ true | false | null.
export const pregnancyOf = (v) => (v?.is_pregnant === true ? 'yes' : v?.is_pregnant === false ? 'no' : '')
export const isPregnantOf = (pregnancy) => (pregnancy === 'yes' ? true : pregnancy === 'no' ? false : null)

// Giữ medicalHistory gốc để PATCH sau không làm mất dữ liệu.
export function toPatient(p) {
  const mh = p.medical_history ?? null
  return {
    id: p.patient_id,
    code: p.patient_code,
    name: p.full_name,
    dob: dmyDob(p.date_of_birth),
    gender: p.gender,
    phone: p.phone ?? '',
    idNumber: p.id_number ?? '',
    allergies: p.allergy_notes ?? '',
    history: [...(mh?.chronic_conditions ?? []), mh?.notes].filter(Boolean).join(', '),
    medicalHistory: mh
  }
}

// Dòng danh sách / tìm kiếm / ứng viên trùng (PatientSummary): không có dị ứng, tiền sử, CCCD — muốn sửa hay tiếp đón
// thì tải hồ sơ đầy đủ bằng getPatient. summary: true để nơi dùng phân biệt với hồ sơ đầy đủ.
export const toPatientSummary = (p) => ({
  id: p.patient_id,
  code: p.patient_code,
  name: p.full_name,
  dob: dmyDob(p.date_of_birth),
  gender: p.gender,
  phone: p.phone ?? '',
  summary: true
})

// Một ô tìm cho mọi khoá: mã BN, SĐT, CCCD, năm sinh, họ tên (có dấu hay không đều được).
export async function lookupPatients(term, limit = 20) {
  const r = await apiGet(`${V1}/patients/lookup?term=${encodeURIComponent(term)}&limit=${limit}`)
  return r.items.map(toPatientSummary)
}

export const getPatient = async (id) => toPatient(checkShape(PatientOut, await apiGet(`${V1}/patients/${id}`), 'GET /patients/{id}'))

// Danh sách hồ sơ (trang Bệnh nhân của Lễ tân): GET /patients không kèm điều kiện = tất cả, mới nhất trước.
export async function listPatients({ q = '', phone = '', idNumber = '', code = '', birthYear = '', limit = 20, offset = 0 } = {}) {
  const qs = new URLSearchParams({ limit, offset })
  if (q) qs.set('q', q)
  if (phone) qs.set('phone', phone)
  if (idNumber) qs.set('id_number', idNumber)
  if (code) qs.set('code', code)
  if (birthYear) qs.set('birth_year', birthYear)
  const r = await apiGet(`${V1}/patients?${qs}`)
  return { total: r.total, items: r.items.map(toPatientSummary) }
}

// Lịch sử khám của một bệnh nhân, mới nhất trước.
export async function patientVisits(patientId, { limit = 20, offset = 0 } = {}) {
  const r = await apiGet(`${V1}/patients/${patientId}/visits?limit=${limit}&offset=${offset}`)
  return {
    total: r.total,
    items: r.items.map((v) => ({ id: v.visit_id, at: v.visit_date, reason: v.chief_complaint, status: v.status, referred: v.outcome === 'Referred' }))
  }
}

// 409 POSSIBLE_DUPLICATE (trùng họ tên + ngày sinh) → trả { duplicates }; người dùng xác nhận thì gửi lại với confirmDuplicate.
export async function createPatient(f, { confirmDuplicate = false } = {}) {
  const body = {
    full_name: f.name.trim(),
    date_of_birth: isoDob(f.dob),
    gender: f.gender,
    phone: f.phone.trim() || null,
    id_number: f.idNumber?.trim() || null,
    allergy_notes: f.allergies?.trim() || null,
    confirm_duplicate: confirmDuplicate
  }
  const history = f.history?.trim()
  if (history) body.medical_history = { notes: history }
  try {
    return { ok: true, patient: toPatient(await apiPost(`${V1}/patients`, body)) }
  } catch (e) {
    if (e instanceof ApiError && e.code === 'POSSIBLE_DUPLICATE') return { ok: false, duplicates: e.details.map(toPatientSummary) }
    if (e instanceof ApiError && e.code === 'DUPLICATE_ID_NUMBER') {
      const owner = await getPatient(e.details[0].patient_id)
      return { ok: false, duplicates: [owner], idTaken: true }
    }
    throw e
  }
}

// Dị ứng / bệnh nền bác sĩ xác nhận. Bệnh nền hiển thị gộp (chronic_conditions + notes) nên ghi lại cả đoạn vào notes;
// các khoá khác của medical_history giữ nguyên.
export async function updateClinical(patientId, { allergies, history }) {
  const { chronic_conditions: _old, notes: _notes, ...mh } = (await getPatient(patientId)).medicalHistory ?? {}
  const notes = history.trim()
  const body = { allergy_notes: allergies.trim() || null, medical_history: { ...mh, ...(notes ? { notes } : {}) } }
  return toPatient(await apiRequest(`${V1}/patients/${patientId}`, 'PATCH', body))
}

// Sửa thông tin hành chính ở quầy. CCCD trùng hồ sơ khác → server trả 409 kèm câu lỗi tiếng Việt.
export async function updatePatient(id, f) {
  const body = {
    full_name: f.name.trim(),
    date_of_birth: isoDob(f.dob),
    gender: f.gender,
    phone: String(f.phone).trim() || null,
    id_number: String(f.idNumber).trim() || null
  }
  return toPatient(await apiRequest(`${V1}/patients/${id}`, 'PATCH', body))
}

// Lý do khám (bắt buộc) = câu đầu của lời kể; lời kể đầy đủ dùng cho AI trích xuất triệu chứng.
export const chiefComplaintOf = (text) =>
  (
    String(text ?? '')
      .trim()
      .split(/[.\n]/)[0]
      .trim() || 'Khám bệnh'
  ).slice(0, 2000)

// pregnancy: 'yes' | 'no' | '' — ghi vào lượt khám này (mỗi lượt hỏi lại, không lấy từ lần trước).
export async function createVisit(patientId, { text, vitals, pregnancy = '' }) {
  return apiPost(`${V1}/visits`, {
    patient_id: patientId,
    chief_complaint: chiefComplaintOf(text),
    free_text_description: String(text ?? '').trim() || null,
    vital_signs: Object.keys(vitals ?? {}).length ? vitals : null,
    is_pregnant: isPregnantOf(pregnancy)
  })
}
// Waiting: sửa mọi trường. Sau check-in (lễ tân) hoặc khi bác sĩ đang khám: chỉ sửa sinh hiệu (gửi trường khác → 409 VISIT_LOCKED).
export const updateVisit = (visitId, { text, vitals, pregnancy }) =>
  apiRequest(`${V1}/visits/${visitId}`, 'PATCH', {
    ...(text !== undefined ? { chief_complaint: chiefComplaintOf(text), free_text_description: String(text).trim() || null } : {}),
    ...(vitals !== undefined ? { vital_signs: Object.keys(vitals).length ? vitals : null } : {}),
    ...(pregnancy !== undefined ? { is_pregnant: isPregnantOf(pregnancy) } : {})
  })
export const putSymptoms = (visitId, symptoms) => apiRequest(`${V1}/visits/${visitId}/symptoms`, 'PUT', { symptoms })
// Một lượt khám (trạng thái, ngày và số thứ tự) — dùng khi tạo lượt bị chặn vì bệnh nhân còn lượt đang mở.
export const getVisit = (visitId) => apiGet(`${V1}/visits/${visitId}`)
export const getVisitSymptoms = (visitId) => apiGet(`${V1}/visits/${visitId}/symptoms`)
export const checkIn = (visitId) => apiRequest(`${V1}/visits/${visitId}/check-in`, 'PATCH')
// Bác sĩ khác nhận trước → 409 VISIT_TAKEN.
export const startExam = (visitId) => apiRequest(`${V1}/visits/${visitId}/start-exam`, 'PATCH')
// Không trả được khi đã có chẩn đoán (409 HAS_DIAGNOSIS).
export const releaseVisit = (visitId) => apiRequest(`${V1}/visits/${visitId}/release`, 'PATCH')

// Hàng đợi chỉ có thông tin tóm tắt; phiếu khám cần thêm sinh hiệu, lời kể, triệu chứng đã xác nhận và hồ sơ.
export async function getVisitDetail(visitId, patientId) {
  const [v, symptoms, p] = await Promise.all([apiGet(`${V1}/visits/${visitId}`), getVisitSymptoms(visitId), getPatient(patientId)])
  return toVisitDetail(v, symptoms, p)
}
// Gộp lượt khám (GET /visits/{id}), triệu chứng đã chuẩn hoá và hồ sơ đã qua toPatient — tách riêng để test hợp đồng.
export function toVisitDetail(v, symptoms, p) {
  return {
    reason: v.free_text_description || v.chief_complaint,
    vitals: v.vital_signs ?? {},
    // Sinh hiệu lúc tiếp đón — bác sĩ sửa ở tab Sinh hiệu thì so với đây để biết có cần gửi lại không.
    serverVitals: v.vital_signs ?? {},
    symptoms: symptoms.filter((x) => x.state !== 'UNKNOWN'),
    allergies: p.allergies,
    history: p.history,
    pregnancy: pregnancyOf(v),
    phone: p.phone,
    patientCode: p.code,
    dob: p.dob
  }
}
// Phần chi tiết phiếu khám lấy từ lượt khám máy chủ vừa trả về (PATCH /visits/{id}) — gộp vào phiếu đang mở.
export const visitPatch = (v) => ({ vitals: v.vital_signs ?? {}, serverVitals: v.vital_signs ?? {}, pregnancy: pregnancyOf(v) })
export const cancelVisit = (visitId, reason) => apiRequest(`${V1}/visits/${visitId}/cancel`, 'PATCH', { reason })

// POST chạy luật cờ đỏ và ưu tiên ngay; phần AI chạy nền, GET hỏi lại tới khi xong.
// allowLower: đánh giá lại cho phép hạ mức, gỡ cờ đỏ (sửa sinh hiệu nhập nhầm); mặc định máy chủ chỉ nâng mức.
export const triggerAssessment = (visitId, { allowLower = false } = {}) => apiPost(`${V1}/visits/${visitId}/assessment`, allowLower ? { allow_lower: true } : undefined)
// Nhãn mức ưu tiên cho thông báo sau khi lưu / đánh giá lại.
export const LEVEL_LABEL = { emergency: 'Emergency', high: 'High priority', routine: 'Routine' }
export async function getAssessment(visitId) {
  try {
    return await apiGet(`${V1}/visits/${visitId}/assessment`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null
    throw e
  }
}
export const triageOf = (priority) => (priority === 'Emergency' ? 'emergency' : priority === 'HighPriority' ? 'high' : 'routine')

// Server gửi khoá sinh hiệu dạng “vital_signs.spo2_pct” kèm tên chưa dịch → đổi sang nhãn sinh hiệu.
export const missingName = (x) => {
  if (!x.symptom_code.startsWith('vital_signs.')) return x.symptom_name
  const key = x.symptom_code.slice('vital_signs.'.length)
  return VITAL_KEYS.find((d) => d.key === key)?.label ?? key
}

// Trích xuất triệu chứng từ lời kể: lượt phải còn Waiting và đã lưu lời kể; hỏi lại khoảng 2 giây một lần.
// Server tự kết thúc lượt sau 30 giây tính từ POST (kể cả lúc xếp hàng); client chờ tối đa timeoutMs rồi báo TIMEOUT.
// onProgress({ status, queueAhead }) sau mỗi lần server trả lời — giao diện lấy bước đang chạy từ đây.
// Failed / Skipped → lỗi AI_UNAVAILABLE.
const aborted = () => Object.assign(new Error('aborted'), { code: 'ABORTED' })
export async function extractSymptoms(visitId, { signal, timeoutMs = 35000, onProgress } = {}) {
  const until = Date.now() + timeoutMs
  let r = await apiPost(`${V1}/visits/${visitId}/symptom-extraction`)
  const report = () => onProgress?.({ status: r.status, queueAhead: r.queue_ahead ?? null })
  report()
  while (['Queued', 'Running'].includes(r.status)) {
    if (signal?.aborted) throw aborted()
    if (Date.now() > until) throw Object.assign(new Error('timeout'), { code: 'TIMEOUT' })
    await new Promise((ok, fail) => {
      const t = setTimeout(ok, 2000)
      signal?.addEventListener('abort', () => (clearTimeout(t), fail(aborted())), { once: true })
    })
    r = await apiGet(`${V1}/visits/${visitId}/symptom-extraction`)
    report()
  }
  if (r.status !== 'Completed') throw Object.assign(new Error('Extraction unavailable'), { code: 'AI_UNAVAILABLE' })
  return {
    status: 'Completed',
    proposals: r.suggestions.filter((s) => s.status !== 'UNKNOWN').map((s) => ({ symptom_code: s.symptom_code, state: s.status, phrase: '' })),
    // Lời kể có nhắc nhưng chưa rõ có hay không (“chưa rõ có ho khan không”) → không thành đề xuất, chỉ nhắc hỏi lại.
    unsure: r.suggestions.filter((s) => s.status === 'UNKNOWN').map((s) => ({ symptom_code: s.symptom_code, name: s.symptom_name })),
    // Sinh hiệu đọc được trong lời kể chỉ là đề xuất, y tá xác nhận mới điền; lời kể sửa sau lần trích xuất → nhắc chạy lại.
    vitalProposals: (r.vital_proposals ?? []).map((p) => ({ key: p.key, value: p.value, evidence: p.evidence ?? '', group: p.group ?? null })),
    textChanged: !!r.text_changed
  }
}

export const ageFrom = (iso) => {
  const d = new Date(iso)
  if (Number.isNaN(+d)) return ''
  const now = new Date()
  let a = now.getFullYear() - d.getFullYear()
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) a--
  return a
}
export function toQueueVisit(q) {
  const triage = q.is_red_flag ? 'emergency' : triageOf(q.triage_priority)
  return {
    id: q.visit_id,
    ticket: q.queue_number,
    patientId: q.patient_id,
    name: q.patient_name,
    gender: q.gender,
    age: ageFrom(q.date_of_birth),
    reason: q.chief_complaint,
    status: q.status,
    // false: lễ tân đang tiếp đón, chưa Lưu & cấp số — server chặn check-in / mời (409 INTAKE_NOT_SAVED).
    intakeSaved: q.intake_saved !== false,
    triage,
    redFlag: !!q.is_red_flag,
    priority: triage !== 'routine',
    redFlagReason: q.red_flag_reason,
    aiStatus: q.ai_status,
    arrivedAt: q.visit_date,
    checkedInAt: q.checked_in_at,
    statusAt: q.finished_at ?? q.exam_started_at ?? q.checked_in_at ?? q.visit_date,
    finishedAt: q.finished_at ?? null,
    // Referred: lượt kết thúc bằng chuyển tuyến; referredByRole Nurse = lễ tân chuyển cấp cứu tại quầy.
    outcome: q.outcome ?? null,
    referredByRole: q.referred_by_role ?? null,
    doctor: q.physician_name ?? '',
    doctorId: q.physician_id,
    // Lượt khám không lưu phòng riêng: lấy phòng của bác sĩ đang khám (rỗng khi chưa ai nhận).
    room: q.room_name || q.room || '',
    // Đi xét nghiệm và lời mời vào phòng do server giữ để máy quầy cũng thấy (ERD v2.0)
    labOut: !!q.lab_out_at,
    labOutAt: q.lab_out_at ?? null,
    calledAt: q.called_at ?? null,
    calledById: q.called_by ?? null,
    calledByName: q.called_by_name ?? '',
    calledRoom: q.called_room_name || q.called_room || '',
    symptoms: [],
    vitals: {},
    rx: [],
    absent: false,
    fromServer: true
  }
}
// Kèm lượt hôm nay đã kết thúc (Prescribed / Finished / Cancelled) cho các tab của Hàng chờ và thẻ Ca cờ đỏ.
export const fetchQueue = async () => checkShape(listOf(QueueItem), await apiGet(`${V1}/queue?include_closed=true`), 'GET /queue').map(toQueueVisit)
export const fetchStale = async () => checkShape(listOf(QueueItem), await apiGet(`${V1}/visits/stale`), 'GET /visits/stale').map((q) => ({ ...toQueueVisit(q), carriedFrom: q.queue_date }))
export const cancelStale = (ids, reason) => apiPost(`${V1}/visits/stale/cancel`, { visit_ids: ids, reason })

// ---------- Xét nghiệm, mời vào phòng ----------
export const labOut = (visitId) => apiRequest(`${V1}/visits/${visitId}/lab-out`, 'PATCH')
export const labReturn = (visitId) => apiRequest(`${V1}/visits/${visitId}/lab-return`, 'PATCH')
export const callNext = () => apiPost(`${V1}/queue/call-next`)
export const callVisit = (visitId) => apiPost(`${V1}/visits/${visitId}/call`)
export const cancelCall = (visitId) => apiRequest(`${V1}/visits/${visitId}/call`, 'DELETE')

// ---------- Chuyển tuyến ----------
// referral: { facility_id?, facility_name, reason, diagnosis?, summary?, treatment?, condition?, transport?, signs? }
// transport: 'Ambulance' | 'Family' | 'Self' | 'Other'
export const searchFacilities = (q, limit = 10) => apiGet(`${V1}/referral-facilities?q=${encodeURIComponent(q)}&limit=${limit}`)
export const referVisit = (visitId, referral) => apiRequest(`${V1}/visits/${visitId}/refer`, 'PATCH', referral)
export const emergencyReferral = (patientId, chiefComplaint, referral, vitalSigns) =>
  apiPost(`${V1}/visits/emergency-referral`, { patient_id: patientId, chief_complaint: chiefComplaint, referral, ...(vitalSigns ? { vital_signs: vitalSigns } : {}) })
export const updateReferral = (visitId, fields) => apiRequest(`${V1}/visits/${visitId}/referral`, 'PATCH', fields)
