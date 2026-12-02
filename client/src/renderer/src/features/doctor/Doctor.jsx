import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useQueueSync } from '../../api/queueStore'
import DoctorHome from './DoctorHome'
import ConsultView from './ConsultView'
import DrugCabinetView from './DrugCabinetView'
import PrescriptionsLive from '../prescriptions/PrescriptionsLive'
import PatientLookup from './PatientLookup'

const VIEWS = {
  home: { icon: 'home', tab: 'Overview', title: 'Doctor dashboard', sub: 'Today’s queue, your patients and prescriptions at a glance' },
  consult: { icon: 'stethoscope', tab: 'Consultation room', title: 'Consultation & Prescribing', sub: 'SOAP-based diagnosis, prescribing with a read-only allergy reminder, and stock checks' },
  prescriptions: { icon: 'clipboard', tab: 'Prescriptions', title: 'Prescriptions', sub: 'Prescriptions by day, week or month — filter by doctor and payment status' },
  drugs: { icon: 'box', tab: 'Drug cabinet', title: 'Drug cabinet', sub: 'Usable stock, expiry and price of each drug — view only' },
  patients: { icon: 'search', tab: 'Patient records', title: 'Patient records', sub: 'Look up any patient’s history, add addenda and print documents' }
}

export default function Doctor() {
  const { user } = useAuth()
  useQueueSync() // hỏi lại hàng đợi vài giây một lần
  const [params, setParams] = useSearchParams()
  const view = VIEWS[params.get('view')] ? params.get('view') : 'home'
  const visitId = params.get('visit')
  const go = (v, visit) => setParams(v === 'home' ? {} : { view: v, ...(visit ? { visit } : {}) })

  return (
    <div className="content view">
      <div className={view === 'home' ? 'rhome' : 'vflow'}>
        {view === 'home' && <DoctorHome go={go} />}
        {view === 'consult' && <ConsultView visitId={visitId} onSelect={(id) => go('consult', id)} />}
        {view === 'prescriptions' && <PrescriptionsLive initialDoctorId={user.id} initialDoctorName={user.name} onRecalled={(id) => go('consult', id)} />}
        {view === 'drugs' && <DrugCabinetView go={go} />}
        {view === 'patients' && <PatientLookup />}
      </div>
    </div>
  )
}
