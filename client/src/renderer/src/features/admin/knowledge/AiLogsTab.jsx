import { useState } from 'react'
import { useServerQuery } from '../../../hooks/useApiData'
import Icon from '../../../components/Icon'
import { translate } from '../../../i18n'
import { AI_MODES, AI_RUN_TYPES, AI_STATUSES, listAiLogs } from '../../../api/reportsApi'
import { fmtDateTime, fmtNum } from '../../../lib/format'
import Skeleton from '../../../components/Skeleton'
import { ErrorNote } from '../../../components/DataState'
import DateField from '../../../components/DateField'

// Mỗi lượt chạy AI kèm phiên bản tri thức / model / prompt, độ trễ và quyết định của bác sĩ — truy vết được mà không lộ
// bệnh nhân (server không trả họ tên, triệu chứng hay đầu ra thô của LLM).
const PAGE = 50
const EMPTY = { from: '', to: '', run_type: '', status: '', mode: '' }

const RUN_LABEL = { Assessment: 'Assessment', Extraction: 'Symptom extraction' }
const STATUS_META = {
  Queued: { label: 'Queued', tone: '' },
  Running: { label: 'Running', tone: 'b-info' },
  Completed: { label: 'Completed', tone: 'b-success' },
  Degraded: { label: 'Rule-only', tone: 'b-warning' },
  Failed: { label: 'Failed', tone: 'b-danger' },
  Skipped: { label: 'Skipped (red flag)', tone: 'b-neutral' }
}
const MODE_LABEL = { Full: 'Rules + model', RuleOnly: 'Rules only' }
const DECISION_LABEL = { AcceptedTop: 'Accepted top suggestion', ChoseOther: 'Chose another diagnosis', NoSuggestion: 'No suggestion shown' }
const sec = (ms) => (ms == null ? '—' : (ms / 1000).toFixed(1) + ' s')

export default function AiLogsTab() {
  const [draft, setDraft] = useState(EMPTY)
  const [filters, setFilters] = useState(EMPTY)
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null)

  // Giữ trang đang xem trong lúc tải trang mới.
  const logs = useServerQuery(['ai-logs', filters, page], () => listAiLogs(filters, PAGE, page * PAGE), { keep: true })
  const data = logs.data
  const err = logs.error ?? ''

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1
  const select = (key, values, labels) => (
    <select className="input" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}>
      <option value="">All</option>
      {values.map((v) => (
        <option key={v} value={v}>
          {translate(labels[v]?.label ?? labels[v] ?? v)}
        </option>
      ))}
    </select>
  )

  return (
    <div>
      <p className="muted small mt-0">Every AI run with the knowledge release, model and prompt versions, timing and the doctor’s decision. No patient data is shown.</p>
      <div className="fg3">
        <div className="field">
          <label>From</label>
          <DateField value={draft.from} onChange={(v) => setDraft({ ...draft, from: v })} />
        </div>
        <div className="field">
          <label>To</label>
          <DateField value={draft.to} onChange={(v) => setDraft({ ...draft, to: v })} />
        </div>
        <div className="field">
          <label>Run type</label>
          {select('run_type', AI_RUN_TYPES, RUN_LABEL)}
        </div>
        <div className="field">
          <label>Status</label>
          {select('status', AI_STATUSES, STATUS_META)}
        </div>
        <div className="field">
          <label>Mode</label>
          {select('mode', AI_MODES, MODE_LABEL)}
        </div>
      </div>
      <div className="toolbar mt-12">
        <span className="muted small">
          {data ? (
            <>
              <b className="num">{fmtNum(data.total)}</b> <span>runs</span>
            </>
          ) : (
            '…'
          )}
        </span>
        <div className="toolbar-r">
          <button className="btn btn-ghost btn-sm" onClick={() => (setDraft(EMPTY), setPage(0), setFilters(EMPTY))}>
            Clear filters
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => (setPage(0), setFilters(draft))}>
            <Icon name="search" /> Filter
          </button>
        </div>
      </div>

      <ErrorNote>{err}</ErrorNote>
      {!data && !err && <Skeleton rows={6} cols={4} label="Loading the AI run log" />}
      {data && (
        <div className="tbl-wrap mt-10" tabIndex={0}>
          <div className="tbl-wrap" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Queued</th>
                  <th>Run</th>
                  <th>Status</th>
                  <th>Priority (rule → final)</th>
                  <th>Suggested codes</th>
                  <th className="r num">Time</th>
                  <th>Doctor’s decision</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => {
                  const st = STATUS_META[x.status] ?? { label: x.status, tone: '' }
                  return (
                    <tr className="pointer" key={x.assessment_id + x.run_type} onClick={() => setOpen(open === x.assessment_id ? null : x.assessment_id)}>
                      <td className="num small">{fmtDateTime(x.queued_at)}</td>
                      <td className="small">
                        {translate(RUN_LABEL[x.run_type] ?? x.run_type)}
                        {x.mode && <div className="muted">{translate(MODE_LABEL[x.mode] ?? x.mode)}</div>}
                      </td>
                      <td>
                        <span className={'badge ' + st.tone}>{translate(st.label)}</span>
                        {x.attempt_count > 1 && (
                          <div className="muted small">
                            {x.attempt_count} {translate('attempts')}
                          </div>
                        )}
                      </td>
                      <td className="num small">{x.priority_rule || x.priority_final ? `${x.priority_rule ?? '—'} → ${x.priority_final ?? '—'}` : '—'}</td>
                      <td className="num small">{x.suggested_codes.length ? x.suggested_codes.join(', ') : '—'}</td>
                      <td className="num num small">{sec(x.latency_total_ms)}</td>
                      <td className="small">{x.physician_decision ? translate(DECISION_LABEL[x.physician_decision] ?? x.physician_decision) : <span className="muted">—</span>}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {open &&
            (() => {
              const x = data.items.find((i) => i.assessment_id === open)
              if (!x) return null
              return (
                <div className="card mt-10">
                  <div className="pref-row inline">
                    <span>Knowledge release</span>
                    <b className="num">{x.knowledge_release_label ?? '—'}</b>
                  </div>
                  <div className="pref-row inline">
                    <span>Model / prompt</span>
                    <b className="num">
                      {x.model_name ?? '—'} · {x.prompt_version ?? '—'}
                    </b>
                  </div>
                  <div className="pref-row inline">
                    <span>Time: rules / model / total</span>
                    <b className="num">
                      {sec(x.latency_phase1_ms)} · {sec(x.latency_llm_ms)} · {sec(x.latency_total_ms)}
                    </b>
                  </div>
                  <div className="pref-row inline">
                    <span>Started → finished</span>
                    <b className="num">
                      {fmtDateTime(x.started_at)} → {fmtDateTime(x.completed_at)}
                    </b>
                  </div>
                  <ErrorNote>{x.error_detail}</ErrorNote>
                </div>
              )
            })()}
          {!data.items.length && <p className="muted">No runs match.</p>}
        </div>
      )}
      <div className="toolbar mt-10">
        <span className="small muted">
          <span>Page</span> <span className="num">{page + 1}</span> / <span className="num">{pages}</span>
        </span>
        <div className="toolbar-r">
          <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
            ← Previous
          </button>
          <button className="btn btn-ghost btn-sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>
            Next →
          </button>
        </div>
      </div>
    </div>
  )
}
