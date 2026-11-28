import { useState } from 'react'
import Modal, { ModalHeader } from '../../components/Modal'
import Button from '../../components/Button'
import { useAuth } from '../../context/AuthContext'
import { verifyPassword } from '../../api/accountStore'
import { ErrorNote } from '../../components/DataState'

// Thao tác nhạy cảm (tạo quản trị viên, đặt lại mật khẩu, đổi vai trò) phải nhập lại mật khẩu của chính người đang
// đăng nhập — phòng khi máy để quên chưa khoá màn hình.
export default function ReauthModal({ open, title, confirmLabel = 'Confirm', danger, onConfirm, onClose, children }) {
  const { user } = useAuth()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  function close() {
    setPw('')
    setErr('')
    onClose()
  }
  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const ok = await verifyPassword(user.id, pw, user.username)
    setBusy(false)
    if (!ok) return setErr('Incorrect password.')
    setPw('')
    setErr('')
    onConfirm()
  }

  return (
    <Modal open={open} onClose={close}>
      <form onSubmit={submit}>
        <ModalHeader title={title} onClose={close} />
        <div className="modal-b">
          {children}
          <ErrorNote style={{ marginBottom: 12 }}>{err}</ErrorNote>
          <div className="field mt-12">
            <label>Your password (to confirm)</label>
            <input className="input" type="password" value={pw} autoFocus autoComplete="current-password" onChange={(e) => setPw(e.target.value)} />
          </div>
        </div>
        <div className="modal-f">
          <button type="button" className="btn btn-outline" onClick={close}>
            Cancel
          </button>
          <Button type="submit" className={'btn ' + (danger ? 'btn-danger' : 'btn-primary')} disabled={!pw} loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
