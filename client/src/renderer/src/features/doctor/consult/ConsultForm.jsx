import { useEffect, useState } from 'react'
import ConfirmModal from '../../../components/ConfirmModal'
import { useToast } from '../../../context/ToastContext'
import { translate } from '../../../i18n'
import { useInventory } from '../../../api/inventoryStore'
import LabOrderModal from '../LabOrderModal'
import { useAssessment } from '../AssessmentCard'
import { useServiceOrders } from '../../../api/serviceStore'
import CancelOrderItemModal from '../../clinical/CancelOrderItemModal'
import { useServerDrugs } from '../../../api/serverDrugs'
import { printPrescription } from '../printRx'
import { saveDraft, deleteDraft } from '../../../stores/draftStore'
import DocumentModal from '../../clinical/DocumentModal'
import { ReleaseModal, LeaveVisitModal } from '../doctorShared'
import { serverStockIssue, draftOf } from './rxDraft'
import { usePastVisits } from './usePastVisits'
import ConsultHeader from './ConsultHeader'
import ConsultActionBar from './ConsultActionBar'
import LabResultsEntry from './LabResultsEntry'
import RxEditor from './RxEditor'
import { ExamCard, DxCard, SideCard, PlanTab } from './SoapPanel'
import { HistoryTab } from './ConsultTabs'
import Icon from '../../../components/Icon'
import { useRxLines } from './useRxLines'
import { useConsultShortcuts } from './useConsultShortcuts'
import { useLabResults } from './useLabResults'
import { useConsultVitals } from './useConsultVitals'
import { useFinalizeVisit } from './useFinalizeVisit'
import { finalizeCheck } from './finalizeCheck'

// Bản nháp lưu trên máy (draftStore) sau mỗi thay đổi.
export default function ConsultForm({ visit, user, onDone, onNext, onVisitSaved }) {
  const { showToast } = useToast()
  const inv = useInventory()
  const srv = useServerDrugs({ enabled: true })
  const issueOf = (it) => serverStockIssue(it, srv.drugs)
  const past = usePastVisits(visit)
  const [d, setD] = useState(() => draftOf(visit))
  // Khung dưới: Thuốc · Xét nghiệm · Lời dặn / Kế hoạch · Tiền sử.
  const [tab, setBottomTab] = useState('rx')
  // Chốt đơn báo thiếu sinh hiệu → đưa con trỏ tới ô sinh hiệu đang lỗi (khối Khám luôn hiện).
  const setTab = (t) => {
    if (t !== 'vitals') return setBottomTab(t)
    setTimeout(() => document.querySelector('.vitals-block .invalid input, .vitals-block input')?.focus(), 0)
  }
  const [aiDecision, setAiDecision] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [labOpen, setLabOpen] = useState(false)
  const [handing, setHanding] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [docs, setDocs] = useState(false)
  const [tried, setTried] = useState(false)
  const [cancelRow, setCancelRow] = useState(null)
  // Phiếu chỉ định đọc từ GET /visits/{id}/service-orders.
  const so = useServiceOrders(visit.id)

  const set = (patch) => setD((x) => ({ ...x, ...patch }))
  const setVital = (k, v) => setD((x) => ({ ...x, vitals: { ...x.vitals, [k]: v } }))
  const { setLine, setDose, addDrug, applyLines, applyTemplate } = useRxLines({ d, set, setD, srvDrugs: srv.drugs, invDrugs: inv.drugs })
  const { labOrders, resultOf, conclusionOf, saveLabResults } = useLabResults({ visit, d, set, so })
  useEffect(() => {
    saveDraft(visit.id, d)
  }, [visit.id, d])

  // aiRun tăng khi đã chạy lại AI.
  const [symptoms, setSymptoms] = useState(visit.symptoms ?? [])
  const [aiRun, setAiRun] = useState(0)
  const ai = useAssessment(visit, aiRun)
  function decideAi(c, decision) {
    setAiDecision((x) => ({ ...x, [c.condition_code]: decision }))
    if (decision === 'accepted') set({ diagnosis: [c.icd10_code, c.name_vi].filter(Boolean).join(' — ') })
  }
  // Đơn gần nhất trong mọi lần khám trước, kể cả lượt đã xong hôm nay.
  const last = past.find((v) => v.rx?.length)

  const rerunAi = () => setAiRun((n) => n + 1)
  const { problem, needWeight, vitalErr } = finalizeCheck(visit, d)
  const { vitalsDirty, vitalsTried, saveVitals, reassessLower, ensureSaved } = useConsultVitals({ visit, d, vitalErr, onVisitSaved, onRerun: rerunAi })
  const { runFinalize, finalizing, short } = useFinalizeVisit({ visit, d, srvDrugs: srv.drugs, ai, problem, saveLabResults, ensureVitalsSaved: ensureSaved, setTried, setTab, onDone, onNext })

  const issues = d.rx.map((it) => ({ it, issue: issueOf(it) })).filter((x) => x.issue && x.issue.level !== 'info')
  useConsultShortcuts({
    finalize: runFinalize,
    openLab: () => setLabOpen(true),
    acceptTop: () => {
      const top = ai.candidates[0]
      if (!top) return showToast(translate('No AI suggestion to accept yet.'), 'error')
      if (aiDecision[top.condition_code] !== 'accepted') decideAi(top, 'accepted')
    }
  })

  // In bản nháp đang kê; đơn đã chốt in lại ở Chi tiết đơn (printRx.js).
  function printRx() {
    printPrescription({ ...visit, ...d, weight: d.vitals.weight_kg, rxAt: null }, inv.drugs, user.name)
  }
  const prev = past[0]

  const vitalsProps = {
    vitals: d.vitals,
    onChange: setVital,
    tried: tried || vitalsTried,
    needWeight: tried && needWeight,
    vitalErr,
    dirty: vitalsDirty,
    onSave: saveVitals
  }
  const tabs = [
    ['rx', translate('Medicines'), d.rx.length],
    ['lab', translate('Lab tests'), labOrders.length],
    ['plan', translate('Advice & plan')],
    ['hist', translate('History')]
  ]

  return (
    <div className="doc-main">
      <ConsultHeader visit={visit} alerts={ai.alerts} onVisitSaved={onVisitSaved} onReassessLower={reassessLower} />

      <div className="cgrid">
        <ExamCard visit={visit} d={d} set={set} vitals={vitalsProps} />
        <DxCard visit={visit} symptoms={symptoms} d={d} set={set} tried={tried} ai={ai} aiDecision={aiDecision} decideAi={decideAi} />
        <SideCard visit={visit} symptoms={symptoms} onSymptoms={setSymptoms} onRerunAi={rerunAi} d={d} set={set} prev={prev} onHistory={() => setBottomTab('hist')} />
      </div>

      <div className="card cg ctabs">
        <div className="utabs" role="tablist">
          {tabs.map(([k, label, n]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setBottomTab(k)}>
              {label}
              {n > 0 && <span className="cnt">{n}</span>}
            </button>
          ))}
        </div>
        {tab === 'rx' && (
          <div className="rx-pane">
            <RxEditor
              rx={d.rx}
              tried={tried}
              srvDrugs={srv.drugs}
              issueOf={issueOf}
              issues={issues}
              short={short}
              last={last}
              setLine={setLine}
              setDose={setDose}
              onAdd={addDrug}
              onTemplate={applyTemplate}
              onRepeat={() => applyLines(last.rx)}
              onRemove={setDeleteTarget}
            />
            {tried && problem && <p className="small text-warning m-0 mt-12">{translate(problem)}</p>}
          </div>
        )}
        {tab === 'lab' && (
          <div className="ctab-b">
            {labOrders.length ? (
              <LabResultsEntry
                visit={visit}
                labOrders={labOrders}
                labResults={d.labResults}
                resultOf={resultOf}
                conclusionOf={conclusionOf}
                onResult={(key, value) => set({ labResults: { ...d.labResults, [key]: value } })}
                onConclusion={(id, value) => set({ labConclusions: { ...d.labConclusions, [id]: value } })}
                onCancelRow={setCancelRow}
                onSave={() => saveLabResults({ toast: true })}
                error={so.error}
              />
            ) : (
              <div className="ctab-empty">
                <span className="muted">{translate('No lab tests ordered for this visit.')}</span>
                <button className="btn btn-outline btn-sm" onClick={() => setLabOpen(true)}>
                  <Icon name="flask-conical" />
                  {translate('Order lab tests')}
                </button>
              </div>
            )}
          </div>
        )}
        {tab === 'plan' && (
          <div className="ctab-b">
            <PlanTab d={d} set={set} />
          </div>
        )}
        {tab === 'hist' && (
          <div className="ctab-b">
            <HistoryTab visit={visit} />
          </div>
        )}
      </div>

      <ConsultActionBar
        canPrint={d.rx.length > 0}
        finalizing={finalizing}
        onLeave={() => setLeaving(true)}
        onHandOff={() => setHanding(true)}
        onPrint={printRx}
        onRefer={() => setDocs(true)}
        onLab={() => setLabOpen(true)}
        onFinalize={runFinalize}
      />

      {labOpen && (
        <LabOrderModal
          open
          visit={visit}
          diagnosis={d.diagnosis}
          onClose={() => setLabOpen(false)}
          onSent={() => {
            setLabOpen(false)
            onDone()
          }}
        />
      )}
      {docs && (
        <DocumentModal
          subject={{ ...visit, ...d, rx: d.rx, labOrders }}
          mode="doctor"
          target={{ visitId: visit.id }}
          onDone={() => {
            deleteDraft(visit.id)
            onDone()
          }}
          onClose={() => setDocs(false)}
        />
      )}
      {cancelRow && (
        <CancelOrderItemModal
          item={cancelRow}
          onClose={() => setCancelRow(null)}
          onDone={() => {
            setCancelRow(null)
            so.reload()
            showToast('Order line cancelled')
          }}
        />
      )}
      {leaving && (
        <LeaveVisitModal
          visit={visit}
          onClose={() => setLeaving(false)}
          onDone={() => {
            setLeaving(false)
            onDone()
          }}
        />
      )}
      {handing && (
        <ReleaseModal
          visit={visit}
          onClose={() => setHanding(false)}
          onDone={() => {
            setHanding(false)
            onDone()
          }}
        />
      )}

      <ConfirmModal
        open={!!deleteTarget}
        message="Are you sure you want to remove this drug from the prescription?"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          set({ rx: d.rx.filter((x) => x.id !== deleteTarget) })
          setDeleteTarget(null)
        }}
      />
    </div>
  )
}
