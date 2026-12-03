import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useQueueSync } from '../../api/queueStore'
import DoctorHome from './DoctorHome'
import ConsultView from './ConsultView'
import DrugCabinetView from './DrugCabinetView'
import PrescriptionsLive from '../prescriptions/PrescriptionsLive'
import PatientLookup from './PatientLookup'

// Các màn của Bác sĩ, chọn qua ?view=; tiêu đề hiển thị ở thanh trên.
const VIEWS = new Set(['home', 'consult', 'prescriptions', 'drugs', 'patients'])

export default function Doctor() {
  const { user } = useAuth()
  useQueueSync() // hỏi lại hàng đợi vài giây một lần
  const [params, setParams] = useSearchParams()
  const view = VIEWS.has(params.get('view')) ? params.get('view') : 'home'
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
