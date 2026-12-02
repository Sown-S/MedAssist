import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { useAuth } from '../../context/AuthContext'
import { useQueue, waitingOrder, readyOrder, inRoom, isMine } from '../../api/queueStore'
import { useTakePatient, LeaveVisitModal } from './doctorShared'
import { ServerVisit } from './consult/ServerVisit'
import DoctorQueue, { useQueueGroups } from './consult/DoctorQueue'
import ConsultForm from './consult/ConsultForm'
import EmptyState from '../../components/EmptyState'

// Màn Khám: phiếu khám chiếm toàn bộ bề ngang; hàng chờ là ngăn kéo nổi bám cạnh thanh bên.
// Phòng trống thì ngăn kéo luôn mở; mời / chọn được bệnh nhân thì ngăn kéo tự đóng.
export default function ConsultView({ visitId, onSelect }) {
  const { user } = useAuth()
  const { visits, loaded } = useQueue()
  const [openGroups, toggle, setGroup] = useQueueGroups()
  const [closing, setClosing] = useState(null)
  const select = (id) => {
    if (id) setGroup('_drawer', false)
    onSelect(id)
  }
  const { take, next, dialog } = useTakePatient(select)
  const mine = visits.filter((v) => inRoom(v) && isMine(v, user))
  const current = visits.find((v) => v.id === visitId && inRoom(v) && isMine(v, user)) ?? mine[0] ?? null
  // Chờ tải xong hàng đợi mới tự mở, tránh ngăn kéo bật ra rồi thu lại ngay.
  const open = (loaded && !current) || !!openGroups._drawer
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
    const close = () => setGroup('_drawer', false)
    const onKey = (e) => e.key === 'Escape' && !document.querySelector('.modal') && close()
    const onDown = (e) => {
      const t = e.target
      if (drawerRef.current?.contains(t) || t.closest?.('.q-handle, .ov, .menu, .toast')) return
      close()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
    // setGroup ổn định về hành vi; chỉ gắn lại khi trạng thái mở đổi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          onClose={() => setGroup('_drawer', false)}
        />
      </div>
      {!open && (
        <button className="q-handle" onClick={() => setGroup('_drawer', true)} title={translate('Show the queue')} aria-label={translate('Show the queue')} aria-expanded={false}>
          <Icon name="chevrons-right" />
          <span className="q-handle-t">{translate('Waiting list')}</span>
          {waitingCount > 0 && <span className="q-handle-n">{waitingCount}</span>}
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
