import ICDPicker from './ICDPicker'
import Icon from '../../../components/Icon'
import { translate } from '../../../i18n'
import AssessmentCard from '../AssessmentCard'
import { SecondaryDx } from './SecondaryDx'
import { ConfirmedSymptoms } from './ConfirmedSymptoms'
import { ReminderPanel } from './ReminderPanel'
import DateField from '../../../components/DateField'
import ExamSigns from './ExamSigns'
import { VitalsBlock } from './ConsultTabs'
import { dmy, ymd } from '../../../lib/format'
import ErrorBoundary from '../../../components/ErrorBoundary'

// Phiếu khám chia ba khối: Khám (sinh hiệu, O) · Chẩn đoán (lý do, S, chẩn đoán, gợi ý AI) · Cột phụ (dấu hiệu khi khám, tái khám, nhắc, lần trước).
// Bố cục (3 cột hay khám ở trên) do CSS quyết theo bề rộng vùng nội dung.

export function ExamCard({ visit, d, set, vitals }) {
  return (
    <section className="card cg cg-exam" aria-label={translate('Examination')}>
      <div className="cg-sec cg-vitals">
        <VitalsBlock visit={visit} {...vitals} />
      </div>
      <div className="cg-sec field">
        <label htmlFor="soap-o">
          <b>{'O'}</b>
          {translate('— Objective · Physical examination')}
        </label>
        <textarea id="soap-o" className="input" value={d.exam} onChange={(e) => set({ exam: e.target.value })} placeholder="Findings on examination…" />
      </div>
    </section>
  )
}

export function DxCard({ visit, symptoms, d, set, tried, ai, aiDecision, decideAi }) {
  return (
    <section className="card cg cg-dx" aria-label={translate('Diagnosis')}>
      <div className="cg-sec field">
        <span className="lab">{translate('Symptoms confirmed at reception')}</span>
        <p className="story">
          {translate('At check-in')}: “{translate(visit.reason)}”
        </p>
        <ConfirmedSymptoms list={symptoms} />
      </div>
      <div className="cg-sec cg-dx-grid">
        <div className="field">
          <label htmlFor="soap-s">
            <b>{'S'}</b>
            {translate('— Subjective · Chief complaint / reported symptoms')}
          </label>
          <textarea id="soap-s" className="input" value={d.hpi} onChange={(e) => set({ hpi: e.target.value })} placeholder="History of present illness — onset, course, medicines already taken…" />
        </div>
        <div>
          <div className={'field' + (tried && !d.diagnosis.trim() ? ' invalid' : '')}>
            <label>
              {translate('Confirmed diagnosis (ICD-10 code)')}
              <span className="req">*</span>
            </label>
            <ICDPicker value={d.diagnosis} gender={visit.gender} onChange={(v) => set({ diagnosis: v })} />
            <span className="msg">
              <Icon name="circle-alert" />
              {translate('Required')}
            </span>
          </div>
          <div className="field mt-12">
            <label>{translate('Secondary diagnoses / comorbidities')}</label>
            <SecondaryDx list={d.diagnosesExtra} gender={visit.gender} onChange={(diagnosesExtra) => set({ diagnosesExtra })} />
          </div>
        </div>
      </div>
      <div className="cg-sec">
        <ErrorBoundary inline label="The AI suggestion could not be shown.">
          <AssessmentCard a={ai} decisions={aiDecision} onAccept={(c) => decideAi(c, 'accepted')} onDismiss={(c) => decideAi(c, 'dismissed')} />
        </ErrorBoundary>
      </div>
    </section>
  )
}

export function SideCard({ visit, symptoms, onSymptoms, onRerunAi, d, set, prev, onHistory }) {
  const followIn = (days) => {
    const x = new Date()
    x.setDate(x.getDate() + days)
    set({ followUp: ymd(x) })
  }
  return (
    <section className="card cg cg-side" aria-label={translate('Follow-up & reminders')}>
      <div className="cg-sec">
        <ExamSigns visitId={visit.id} gender={visit.gender} symptoms={symptoms} onSaved={onSymptoms} onRerun={onRerunAi} />
      </div>
      <div className="cg-sec field">
        <div className="cg-lab-row">
          <label>{translate('Follow-up visit')}</label>
          {d.followUp && (
            <button type="button" className="cg-link" onClick={() => set({ followUp: '' })}>
              {translate('None')}
            </button>
          )}
        </div>
        <DateField value={d.followUp} onChange={(v) => set({ followUp: v })} />
        <div className="tpl">
          {[3, 7, 14, 30].map((n) => (
            <button key={n} type="button" onClick={() => followIn(n)}>
              +{n} {translate('days')}
            </button>
          ))}
        </div>
      </div>
      <div className="cg-sec field">
        <span className="lab">{translate('Reminder (read-only)')}</span>
        <ReminderPanel visit={visit} />
      </div>
      <div className="cg-sec field">
        <span className="lab">{translate('Last visit')}</span>
        <p className="cg-last">
          {prev ? (
            <>
              <span className="num">{dmy(prev.rxAt ?? prev.statusAt)}</span> · {prev.diagnosis || '—'}
            </>
          ) : (
            translate('First visit')
          )}
        </p>
        {prev && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onHistory}>
            <Icon name="history" /> {translate('View history')}
          </button>
        )}
      </div>
    </section>
  )
}

// Tab "Lời dặn / Kế hoạch" ở khung dưới.
export function PlanTab({ d, set }) {
  return (
    <div className="field">
      <label htmlFor="soap-p">
        <b>{'P'}</b>
        {translate('— Plan · Treatment plan & advice')}
      </label>
      <textarea
        id="soap-p"
        className="input"
        value={d.plan}
        onChange={(e) => set({ plan: e.target.value })}
        placeholder="e.g. Rest, drink plenty of water, come back if the fever lasts more than 3 days…"
      />
    </div>
  )
}
