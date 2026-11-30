import { useEffect, useState } from 'react'
import { useServerQuery } from '../../hooks/useApiData'
import { useDebounced } from '../../hooks/useDebounced'
import Modal, { ModalHeader } from '../../components/Modal'
import PatientAlerts from '../clinical/PatientAlerts'
import Icon from '../../components/Icon'
import { ageOf } from '../../domain/patient'
import { useQueue, isClosed, statusLabel } from '../../api/queueStore'
import { translate } from '../../i18n'
import { ticketNo } from '../../domain/ticket'
import { lookupPatients, getPatient } from '../../api/clinicApi'
import { ErrorNote } from '../../components/DataState'
import EmptyState from '../../components/EmptyState'
import Badge from '../../components/Badge'

// Tìm qua GET /patients/lookup (gõ xong 300 ms), chọn ai thì tải đủ hồ sơ.
function useServerSearch(q, picked) {
  const term = useDebounced(q.trim(), 300)
  const search = useServerQuery(term ? ['patients', 'lookup', term, 'desk'] : null, () => lookupPatients(term), { keep: true })
  const results = q.trim() && term ? (search.data ?? NONE) : NONE
  const id = picked ?? results[0]?.id
  const detail = useServerQuery(id ? ['patients', 'detail', id] : null, () => getPatient(id)).data
  return { results, detail, error: search.error ?? '' }
}
const NONE = []

const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

// readOnly = mất kết nối: vẫn tra cứu được, nút tiếp đón bị khoá.
export default function SearchModal({ open, onClose, onCheckIn, readOnly }) {
  const { visits } = useQueue()
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState(null)

  useEffect(() => {
    if (!open) return
    setQ('')
    setPicked(null)
  }, [open])

  const server = useServerSearch(q, picked)
  const results = server.results
  const sel = server.detail
  // Hàng chờ có cả lượt đã kết thúc hôm nay → ưu tiên lượt còn mở.
  const todayOf = (p) => visits.find((v) => v.patientId === p.id && !isClosed(v)) ?? [...visits].reverse().find((v) => v.patientId === p.id)
  const today = sel && todayOf(sel)
  const busy = today && !isClosed(today)

  return (
    <Modal open={open} onClose={onClose} wide>
      <ModalHeader title="Find patient" onClose={onClose} />
      <div className="modal-b flush">
        <div className="srch">
          <div>
            <div className="search w-full mb-10">
              <Icon name="search" />
              <input
                className="input"
                type="search"
                autoFocus
                placeholder={translate('Name, phone number or record ID…')}
                value={q}
                onChange={(e) => {
                  setQ(e.target.value)
                  setPicked(null)
                }}
                onKeyDown={(e) => {
                  // ↓ từ ô tìm: xuống kết quả đầu tiên; Enter: tiếp đón người đang chọn.
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    e.currentTarget.closest('.srch')?.querySelector('.sr')?.focus()
                  } else if (e.key === 'Enter' && sel && !readOnly && !busy) {
                    e.preventDefault()
                    onCheckIn(sel)
                  }
                }}
              />
            </div>
            {results.map((r) => {
              const v = todayOf(r)
              return (
                <button
                  key={r.id}
                  type="button"
                  className={'sr' + (r.id === sel?.id ? ' on' : '')}
                  onClick={() => setPicked(r.id)}
                  onFocus={() => setPicked(r.id)}
                  onDoubleClick={() => sel?.id === r.id && !readOnly && !busy && onCheckIn(sel)}
                  onKeyDown={(e) => {
                    // Enter trên kết quả đang chọn (đã tải xong chi tiết) = Tiếp đón & cấp số.
                    if (e.key === 'Enter' && sel?.id === r.id && !readOnly && !busy) {
                      e.preventDefault()
                      onCheckIn(sel)
                    }
                  }}
                >
                  <span className="ava">{initials(r.name)}</span>
                  <span className="t">
                    <b>{r.name}</b>
                    <span>
                      <span className="num">{r.code ?? r.id}</span> · {r.dob} · <span className="num">{r.phone}</span>
                    </span>
                  </span>
                  {v && !isClosed(v) && <Badge tone="info">{ticketNo(v.ticket)}</Badge>}
                </button>
              )
            })}
            <ErrorNote>{server.error}</ErrorNote>
            {q.trim() && !results.length && !server.error && <p className="muted small p-10">No patient matches. Register them as a new patient.</p>}
            {!q.trim() && <p className="muted small p-10">Type at least part of a name, phone number or record ID.</p>}
          </div>
          <div>
            {sel ? (
              <>
                <b className="fs-md">{sel.name}</b>
                <div className="muted small">
                  <span className="num">{sel.code ?? sel.id}</span> · {sel.dob} ({ageOf(sel.dob)} {translate('yrs')}) · {translate(sel.gender)} · <span className="num">{sel.phone}</span>
                </div>
                <div className="m-0 mt-12 mb-12">
                  <PatientAlerts p={sel} />
                </div>
                {today && (
                  <div className="muted small">
                    {translate('Today')}: {translate('no.')} <b>{ticketNo(today.ticket)}</b> · {translate(statusLabel(today.status))}
                  </div>
                )}
                <button className="btn btn-primary mt-14" disabled={readOnly || busy} onClick={() => onCheckIn(sel)}>
                  <Icon name="clipboard-plus" />
                  {busy ? translate('Already in today’s queue') : translate('Check in & issue number')}
                </button>
              </>
            ) : (
              <EmptyState icon="user-search">
                <p className="muted small">{translate('Select a patient to see their details.')}</p>
              </EmptyState>
            )}
          </div>
        </div>
      </div>
      <div className="modal-f">
        <span className="muted small">{translate('Not found? Register them as a new patient.')}</span>
        <span className="sp" />
        <button className="btn btn-outline" disabled={readOnly} onClick={() => onCheckIn(null)}>
          <Icon name="user-plus" />
          {translate('Register new patient')}
        </button>
      </div>
    </Modal>
  )
}
