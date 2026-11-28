import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../../../lib/queryClient'
import { translate } from '../../../i18n'
import { KINDS, OPEN_STATUSES, listAll, listReleases, listSources } from '../../../api/knowledgeApi'
import { LogicView } from './logic'
import Badge from '../../../components/Badge'

export const KIND_META = {
  symptoms: { label: 'Symptoms', one: 'Symptom', keyLabel: 'Symptom code' },
  conditions: { label: 'Conditions', one: 'Condition', keyLabel: 'Condition code' },
  relations: { label: 'Symptom–condition links', one: 'Symptom–condition link', keyLabel: 'Condition / symptom' },
  excerpts: { label: 'Guideline excerpts', one: 'Guideline excerpt', keyLabel: 'Excerpt key' },
  rules: { label: 'Triage rules', one: 'Triage rule', keyLabel: 'Rule key' }
}

const STATUS_LABEL = { Active: 'In use', Draft: 'Draft', PendingApproval: 'Awaiting approval', Retired: 'Retired' }
const STATUS_TONE = { Active: 'b-success', Draft: '', PendingApproval: 'b-info', Retired: 'b-neutral' }
export const StatusBadge = ({ status }) => <span className={'badge ' + (STATUS_TONE[status] ?? '')}>{STATUS_LABEL[status] ?? status}</span>

const RULE_TYPE_LABEL = { RED_FLAG: 'Red flag', PRIORITY_FLOOR: 'Priority floor' }
const RuleTypeBadge = ({ type }) => <span className={'badge ' + (type === 'RED_FLAG' ? 'b-danger' : 'b-warning')}>{RULE_TYPE_LABEL[type] ?? type}</span>

export function errorText(e) {
  const d = (e?.details ?? []).map((x) => [x.field ?? x.path, x.message ?? x.msg].filter(Boolean).join(': ')).filter(Boolean)
  return [e?.message || translate('Something went wrong'), ...d].join(' — ')
}

// Dữ liệu nhỏ (vài trăm dòng) nên tải hết một lần.
// Cache TanStack Query dưới khoá ['knowledge', …]; reload() làm mới mọi thứ của trang (danh sách, chi tiết bản phát hành…).
async function fetchKnowledge() {
  const [releases, sources, ...lists] = await Promise.all([listReleases(), listSources(), ...KINDS.map(listAll)])
  return { releases, sources, items: Object.fromEntries(KINDS.map((k, i) => [k, lists[i]])) }
}
export const reloadKnowledge = () => queryClient.invalidateQueries({ queryKey: ['knowledge'] })
export function useKnowledge() {
  const q = useQuery({ queryKey: ['knowledge', 'all'], queryFn: fetchKnowledge }, queryClient)
  return { data: q.data ?? null, error: q.error ?? null, reload: reloadKnowledge }
}

// Một truy vấn phụ của trang tri thức (key = null → không gọi). error là câu đã ghép chi tiết lỗi (errorText).
export function useKnowledgeQuery(key, queryFn) {
  const q = useQuery({ queryKey: ['knowledge', ...(key ?? ['off'])], queryFn, enabled: key != null, staleTime: 0 }, queryClient)
  return { data: q.data ?? null, error: q.error ? errorText(q.error) : '' }
}

export function groupByKey(rows) {
  const map = new Map()
  for (const r of rows) {
    const g = map.get(r.key) ?? { key: r.key, active: null, open: null, latest: null }
    if (r.status === 'Active') g.active = r
    if (OPEN_STATUSES.includes(r.status) && (!g.open || r.version > g.open.version)) g.open = r
    if (!g.latest || r.version > g.latest.version) g.latest = r
    map.set(r.key, g)
  }
  return [...map.values()]
}

// Ưu tiên bản nháp, sau đó bản đang dùng, rồi bản cũ.
export function useNames(items) {
  return useMemo(() => {
    const pick = (rows, field) => {
      const out = {}
      for (const g of groupByKey(rows ?? [])) out[g.key] = (g.open ?? g.active ?? g.latest)?.values?.[field] ?? g.key
      return out
    }
    return { symptom: pick(items?.symptoms, 'symptom_name'), condition: pick(items?.conditions, 'name_vi') }
  }, [items])
}

// Active hoặc đang soạn — đúng điều server kiểm (UNKNOWN_CODE).
export function usableCodes(rows) {
  return groupByKey(rows ?? [])
    .filter((g) => g.active || g.open)
    .map((g) => g.key)
    .sort()
}

// Chỉ áp dụng cho một giới tính (applicable_sex) → nhãn nhỏ; Any không hiện.
const SexTag = ({ sex }) => (sex === 'Female' || sex === 'Male' ? <span className="kb-tag sex">{translate(sex === 'Female' ? 'Women only' : 'Men only')}</span> : null)

export function Summary({ kind, values, names }) {
  const v = values ?? {}
  if (kind === 'symptoms')
    return (
      <span>
        <b>{v.symptom_name}</b> {v.short_name && <span className="muted">· {v.short_name}</span>} {v.category && <span className="muted">· {v.category}</span>}
        {v.detection === 'exam' && <span className="kb-tag exam">{translate('Found on examination')}</span>}
        {v.detection === 'reported' && <span className="kb-tag rep">{translate('Reported by patient')}</span>}
        <SexTag sex={v.applicable_sex} />
        {v.aliases?.length > 0 && (
          <span className="muted">
            {' '}
            · {v.aliases.length} {translate('synonyms')}
          </span>
        )}
      </span>
    )
  if (kind === 'conditions')
    return (
      <span>
        <b>{v.name_vi}</b> {v.icd10_code && <span className="num">· {v.icd10_code}</span>} {v.disease_group && <span className="muted">· {v.disease_group}</span>}
        <SexTag sex={v.applicable_sex} />
      </span>
    )
  if (kind === 'relations')
    return (
      <span>
        <b>{names.condition[v.condition_code] ?? v.condition_code}</b> <span className="muted">↔</span> {names.symptom[v.symptom_code] ?? v.symptom_code}{' '}
        <span className={'badge ' + (v.polarity === 'CONTRADICTS' ? 'b-danger' : 'b-success')}>{v.polarity === 'CONTRADICTS' ? 'Contradicts' : 'Supports'}</span>{' '}
        <span className="num">{Number(v.weight).toFixed(2)}</span> {v.is_key && <Badge tone="info">Key symptom</Badge>}
      </span>
    )
  if (kind === 'excerpts')
    return (
      <span>
        <b>{v.title}</b> <span className="muted">· {names.condition[v.condition_code] ?? v.condition_code}</span>
      </span>
    )
  if (kind === 'rules')
    return (
      <span className="kb-rule-sum">
        <RuleTypeBadge type={v.rule_type} /> <b>{v.rule_name}</b>
        <span className="kb-rule-logic">
          <LogicView node={v.condition_logic} names={names} />
        </span>
      </span>
    )
  return null
}
