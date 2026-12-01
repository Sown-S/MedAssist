import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryClient } from '../../lib/queryClient'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { getAssessment, missingName } from '../../api/clinicApi'
import Badge from '../../components/Badge'

// 404 = lượt chưa được đánh giá.
const EMPTY = {
  assessment_id: null,
  ai_status: 'Pending',
  mode: null,
  knowledge_release: null,
  model_version: null,
  prompt_version: null,
  priority: null,
  alerts: [],
  complete_now: [],
  candidates: []
}

// Hỏi lại mỗi 2 giây tới khi có kết quả cuối; rerun đổi → chờ lại từ đầu.
const FINAL = ['Ready', 'Degraded', 'Failed', 'Skipped', 'None']
export function useAssessment(visit, rerun = 0) {
  const q = useQuery(
    {
      queryKey: ['assessment', visit.id, rerun],
      queryFn: () => getAssessment(visit.id).then((r) => r ?? { ...EMPTY, ai_status: 'None' }),
      refetchInterval: (query) => (FINAL.includes(query.state.data?.ai_status) ? false : 2000),
      staleTime: 0
    },
    queryClient
  )
  return q.data ?? EMPTY
}

const STATUS = {
  Pending: { label: 'AI analysis in progress…', tone: 'b-neutral' },
  Preliminary: { label: 'Preliminary — rule ranking', tone: 'b-neutral' },
  Ready: { label: 'Full — ranked and explained', tone: 'b-success' },
  Degraded: { label: 'Rule-only', tone: 'b-danger' },
  Failed: { label: 'AI assessment failed', tone: 'b-danger' },
  None: { label: 'Not assessed yet', tone: 'b-neutral' },
  Skipped: { label: 'Red flag — no AI suggestion', tone: 'b-danger' }
}
const DISMISS = [
  ['differs', 'Clinical picture differs'],
  ['known', 'Already diagnosed'],
  ['info', 'Insufficient information'],
  ['broad', 'Rule too broad']
]

// Dấu hiệu cờ đỏ chưa loại trừ (complete_now của Node 1), không thuộc bệnh nào: một dòng thu gọn, sinh hiệu chưa đo hiện sẵn.
const isVital = (x) => x.symptom_code.startsWith('vital_signs.')
function RuledOutPending({ items }) {
  const [open, setOpen] = useState(false)
  const vitals = items.filter(isVital).map(missingName)
  return (
    <div className={'rf-pending' + (open ? ' open' : '')}>
      <button type="button" className="rf-pending-h" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="shield-alert" />
        <b>
          {translate('Danger signs not yet ruled out')} ({items.length})
        </b>
        <Icon name={open ? 'chevron-down' : 'chevron-right'} />
        {vitals.length > 0 && (
          <span className="rf-pending-v">
            {translate('Not measured')}: {vitals.join(', ')}
          </span>
        )}
      </button>
      {open && (
        <ul className="rf-pending-list">
          {items.map((x) => (
            <li key={x.symptom_code}>{missingName(x)}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

// Luôn ghi rõ là gợi ý chưa xác nhận; decisions do trang cha giữ để ghi khi chốt đơn.

export default function AssessmentCard({ a, decisions, onAccept, onDismiss }) {
  const [dismissing, setDismissing] = useState(null)
  const [open, setOpen] = useState(false)
  const st = STATUS[a.ai_status]
  const hasDetail = a.candidates.length > 0
  return (
    <div className={'ai' + (open ? ' open' : '')}>
      <div className="ai-h">
        <Icon name="sparkles" />
        <b>{translate('Reference suggestion')}</b>
        <span className={'badge ' + st.tone}>{translate(st.label)}</span>
        {a.knowledge_release && (
          <span className="plain">
            {translate('based on knowledge')} {a.knowledge_release}
          </span>
        )}
        <span className="note warn">· {translate('AI suggestions are for reference only — the doctor decides.')}</span>
        {hasDetail && (
          <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)} aria-expanded={open}>
            <Icon name="list-checks" />
            {translate('Evidence')}
          </button>
        )}
      </div>
      {a.ai_status === 'Degraded' && (
        <p className="hint-w">
          <Icon name="alert" /> {translate('The AI model is unavailable — candidates below are ranked by the approved rules only, without an AI explanation.')}
        </p>
      )}
      {a.ai_status === 'Skipped' && (
        <p className="hint-w">
          <Icon name="ban" /> {translate('A red-flag rule matched — the pipeline stopped before the AI model, so no diagnosis is suggested. Assess and refer if needed.')}
        </p>
      )}
      {a.ai_status === 'Failed' && (
        <p className="hint-w">
          <Icon name="alert" /> {translate('The AI assessment could not be completed — examine and diagnose as usual.')}
        </p>
      )}
      {a.ai_status === 'Pending' && <p className="muted small mt-8">{translate('Waiting for the result — you can keep examining; it appears here automatically.')}</p>}
      {a.ai_status === 'Preliminary' && <p className="muted small mt-8">{translate('Preliminary ranking by the approved rules — the AI explanation will appear here automatically.')}</p>}

      {a.candidates.length > 0 && (
        <div className="sugs">
          {a.candidates.map((c, i) => (
            <div className={'sug' + (decisions[c.condition_code] === 'accepted' ? ' on' : '')} key={c.condition_code}>
              <span className="rk">{c.rank}</span>
              <span className="nm">
                <b title={c.name_vi}>{c.name_vi}</b>
                {c.icd10_code && <span>{'ICD-10 ' + c.icd10_code}</span>}
              </span>
              {/* Chỉ khi server báo rõ false; server cũ không có trường này thì không gắn nhãn. */}
              {c.in_focus_scope === false && (
                <span className="scope-tag" title={translate('Outside the clinic’s focus scope — the knowledge for this condition has not been clinically validated yet.')}>
                  <Icon name="triangle-alert" />
                  {translate('Outside focus scope, not clinically validated')}
                </span>
              )}
              <span className="pc num" title={translate('Match score')}>
                {Math.round(c.score * 100)}%
              </span>
              <div className="acts">
                {decisions[c.condition_code] === 'accepted' ? (
                  <Badge tone="success">{translate('Accepted')}</Badge>
                ) : decisions[c.condition_code] === 'dismissed' ? (
                  <Badge tone="neutral">{translate('Dismissed')}</Badge>
                ) : dismissing === c.condition_code ? (
                  <select
                    className="input"
                    defaultValue=""
                    autoFocus
                    onBlur={() => setDismissing(null)}
                    onChange={(e) => {
                      if (!e.target.value) return
                      onDismiss(c, e.target.value)
                      setDismissing(null)
                    }}
                  >
                    <option value="">{translate('— Reason for dismissing —')}</option>
                    {DISMISS.map(([k, l]) => (
                      <option key={k} value={k}>
                        {translate(l)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <>
                    <button className="btn btn-ghost btn-sm" onClick={() => onAccept(c)} title={i === 0 ? 'Alt+D' : undefined}>
                      <Icon name="check" /> <span>{translate('Accept')}</span>
                      {i === 0 && <kbd>Alt+D</kbd>}
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setDismissing(c.condition_code)}>
                      <Icon name="x" /> <span>{translate('Dismiss')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {a.candidates.length > 0 && (
        <div className="ev-wrap">
          <div>
            <div className="ev-grid">
              {a.candidates.map((c) => (
                <div className="ev-col" key={c.condition_code}>
                  <b>{c.name_vi}</b>
                  {c.supporting.map((s) => (
                    <div key={'s' + s.symptom_code} className="ev s" title={translate('Supporting finding')}>
                      <Icon name="circle-check" /> {s.symptom_name}
                    </div>
                  ))}
                  {c.contradicting.map((s) => (
                    <div key={'c' + s.symptom_code} className="ev c" title={translate('Contradicting finding')}>
                      <Icon name="circle-x" /> {s.symptom_name}
                    </div>
                  ))}
                  {c.missing.map((s) => (
                    <div key={'m' + s.symptom_code} className="ev m" title={translate('Not yet known')}>
                      <Icon name="circle-help" /> {translate('Missing')}: {s.symptom_name}
                    </div>
                  ))}
                  {c.explanation && <p className="ai-why">{c.explanation}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {['Ready', 'Degraded'].includes(a.ai_status) && !a.candidates.length && (
        <p className="muted small mt-8">{translate('No condition in the approved knowledge base matches the symptoms recorded at check-in.')}</p>
      )}
      {a.complete_now.length > 0 && <RuledOutPending items={a.complete_now} />}
      {open && (
        <p className="muted small mt-8">
          {translate('Knowledge')} {a.knowledge_release ?? '—'} · {translate('model')} {a.model_version ?? '—'} · {translate('prompt')} {a.prompt_version ?? '—'}
        </p>
      )}
    </div>
  )
}
