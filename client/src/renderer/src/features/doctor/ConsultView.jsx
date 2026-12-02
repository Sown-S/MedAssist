import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { useAuth } from '../../context/AuthContext'
import { useQueue, waitingOrder, readyOrder, inRoom, isMine } from '../../api/queueStore'
import { useQueueDrawer, setQueueDrawer } from '../../stores/queueDrawer'
import { useTakePatient, LeaveVisitModal } from './doctorShared'
import { ServerVisit } from './consult/ServerVisit'
import DoctorQueue, { useQueueGroups } from './consult/DoctorQueue'
import ConsultForm from './consult/ConsultForm'
import EmptyState from '../../components/EmptyState'

// Icon hàng ghế chờ có đồng hồ cho nút mở hàng chờ.
function WaitingIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="4.8" r="2.8" />
      <path d="M12 3.4v1.6h1.2" />
      <path d="M5.2 15.6v-4.4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v4.4M10.2 15.6v-4.4a1 1 0 0 1 1-1h1.6a1 1 0 0 1 1 1v4.4M13.8 15.6v-4.4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v4.4" />
      <path d="M3 13.2h2.2v2.4M21 13.2h-2.2v2.4M3 13.2v4.4h18v-4.4M5.2 17.6v3M18.8 17.6v3" />
    </svg>
  )
}

// Màn Khám: phiếu khám chiếm toàn bộ bề ngang; hàng chờ là ngăn kéo nổi bên phải, mở bằng nút vuông nhỏ đè lên mép phải màn hình.
// Phòng trống thì ngăn kéo luôn mở; mời / chọn được bệnh nhân thì ngăn kéo tự đóng.
export default function ConsultView({ visitId, onSelect }) {
  const { user } = useAuth()
  const { visits, loaded } = useQueue()
  const [openGroups, toggle] = useQueueGroups()
  const drawer = useQueueDrawer()
  const [closing, setClosing] = useState(null)
  const select = (id) => {
    if (id) setQueueDrawer(false)
    onSelect(id)
  }
  const { take, next, dialog } = useTakePatient(select)
  const mine = visits.filter((v) => inRoom(v) && isMine(v, user))
  const current = visits.find((v) => v.id === visitId && inRoom(v) && isMine(v, user)) ?? mine[0] ?? null
  // Chờ tải xong hàng đợi mới tự mở, tránh ngăn kéo bật ra rồi thu lại ngay.
  const open = (loaded && !current) || drawer
  const waitingCount = readyOrder(visits).length
  const nextRef = useRef(next)
  nextRef.current = next
  useEffect(() => {
    const onKey = (e) => {
      if (e.altKey && !e.ctrlKey && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        nextRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Ngăn kéo đang mở đè lên phiếu: Esc hoặc bấm ra ngoài (không phải hộp thoại) thì đóng.
  const drawerRef = useRef(null)
  const canClose = !!current
  useEffect(() => {
    if (!open || !canClose) return
    const close = () => setQueueDrawer(false)
    const onKey = (e) => e.key === 'Escape' && !document.querySelector('.modal') && close()
    const onDown = (e) => {
      const t = e.target
      if (drawerRef.current?.contains(t) || t.closest?.('.q-fab, .ov, .menu, .toast')) return
      close()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open, canClose])

  return (
    <div className={'doc' + (open ? ' qopen' : '')}>
      <div ref={drawerRef} className="q-drawer">
        <DoctorQueue
          visits={visits}
          user={user}
          mine={mine}
          current={current}
          onSelect={select}
          take={take}
          next={next}
          onCloseLab={setClosing}
          openGroups={openGroups}
          toggle={toggle}
          open={open}
          canClose={canClose}
          onClose={() => setQueueDrawer(false)}
        />
      </div>
      {!open && (
        <button className="q-fab" onClick={() => setQueueDrawer(true)} title={translate('Show the queue')} aria-label={translate('Show the queue')} aria-expanded={false}>
          <WaitingIcon />
          {waitingCount > 0 && <span className="q-fab-n">{waitingCount}</span>}
        </button>
      )}
      {current ? (
        <ServerVisit key={current.id} visit={current}>
          {(v, update) => <ConsultForm key={v.id} visit={v} onVisitSaved={update} user={user} onDone={() => onSelect(null)} onNext={next} />}
        </ServerVisit>
      ) : (
        <div className="doc-main">
          <div className="card">
            <EmptyState icon="stethoscope" title="No patient in your room" text="Call the next patient, or pick someone from the queue on the left.">
              <button className="btn btn-primary mt-14" onClick={next} disabled={!waitingOrder(visits).length}>
                <Icon name="megaphone" /> Call next patient
              </button>
            </EmptyState>
          </div>
        </div>
      )}
      {closing && <LeaveVisitModal visit={closing} onClose={() => setClosing(null)} onDone={() => setClosing(null)} />}
      {dialog}
    </div>
  )
}
