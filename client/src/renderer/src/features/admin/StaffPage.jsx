import { useMemo, useState } from 'react'
import { useAsyncAction } from '../../hooks/useAsyncAction'
import { useServerQuery } from '../../hooks/useApiData'
import Modal from '../../components/Modal'
import ReauthModal from '../auth/ReauthModal'
import ChangePasswordModal from '../auth/ChangePasswordModal'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { LoadingBlock, ErrorBlock } from '../../components/DataState'
import { useToast } from '../../context/ToastContext'
import { useAuth } from '../../context/AuthContext'
import { ROLES, hasDefaultName, listAccounts, createAccount, updateAccount, setActive, resetPassword, unlockAccount } from '../../api/accountStore'
import { listRooms, examRooms } from '../../api/roomStore'
import { EMPTY, FIELD_LABELS, isIdle, matchStatus } from './staff/staffShared'
import StaffSummary from './staff/StaffSummary'
import StaffTable from './staff/StaffTable'
import AccountFormModal from './staff/AccountFormModal'
import SecretPanel from './staff/SecretPanel'

const NO_ROOMS = []

export default function StaffPage() {
  const { showToast } = useToast()
  const { user: me, refreshUser } = useAuth()
  // Tài khoản và phòng khám qua TanStack Query (dùng chung cache ['accounts'] với trang chủ quản trị).
  // Mỗi phòng khám chỉ một bác sĩ đang hoạt động.
  const acc = useServerQuery(['accounts'], listAccounts)
  const roomList = useServerQuery(['rooms'], () => listRooms())
  const accounts = acc.data
  const rooms = roomList.data ? examRooms(roomList.data) : NO_ROOMS
  const error = acc.error || roomList.error || ''
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [form, setForm] = useState(null) // null = đóng; có id = đang sửa
  const [formErr, setFormErr] = useState('')
  const [reauth, setReauth] = useState(null)
  const [secret, setSecret] = useState(null) // mật khẩu tạm, chỉ hiện một lần
  const [ownPw, setOwnPw] = useState(false)

  const refresh = () => Promise.all([acc.reload(), roomList.reload()])

  const editing = form?.id ? accounts?.find((a) => a.id === form.id) : null

  function openCreate(roleKey = 'doctor') {
    setFormErr('')
    setForm({ ...EMPTY, roleKey })
  }
  function openEdit(a) {
    setFormErr('')
    setForm({ ...EMPTY, ...a })
  }
  // Khoá nút Lưu / Tạo tài khoản tới khi server trả lời (chống bấm đúp tạo hai tài khoản).
  const [submitSafe, saving] = useAsyncAction(submitForm)
  function submitForm() {
    if (!form.fullName.trim() || !form.username.trim()) return setFormErr('Please enter a full name and username.')
    if (!editing) {
      if (form.roleKey === 'admin')
        return setReauth({
          title: 'Create an administrator account',
          message: 'Administrators can manage accounts, permissions and all system settings. Confirm with your password.',
          confirmLabel: 'Create account',
          run: doCreate
        })
      return doCreate()
    }
    if (form.roleKey !== editing.roleKey)
      return setReauth({
        title: 'Change role',
        message: 'Changing the role changes what this person can see and do. Their open sessions end and they must sign in again with the new role.',
        roleChange: [editing.roleKey, form.roleKey],
        confirmLabel: 'Change role',
        danger: true,
        run: doUpdate
      })
    return doUpdate()
  }
  async function doCreate() {
    setReauth(null)
    const res = await createAccount(form)
    if (!res.ok) return setFormErr(res.error)
    const a = res.account
    showToast(`Account ${a.username} created`)
    setForm(null)
    setSecret({ account: a, password: res.password })
    refresh()
  }
  async function doUpdate() {
    setReauth(null)
    const res = await updateAccount(form.id, form)
    if (!res.ok) return setFormErr(res.error)
    const { before, account: a } = res
    const fields = Object.keys(FIELD_LABELS).filter((k) => (before[k] ?? '') !== (a[k] ?? ''))
    if (a.id === me.id) refreshUser(a)
    showToast(fields.length || before.roleKey !== a.roleKey ? 'Account updated' : 'No changes')
    setForm(null)
    refresh()
  }

  function askReset(a) {
    setReauth({
      title: `Reset password — ${a.username}`,
      message: 'A new temporary password will be generated and shown once. The account is unlocked, its open sessions end, and the staff member must change the password at next sign-in.',
      confirmLabel: 'Reset',
      danger: true,
      run: async () => {
        setReauth(null)
        const res = await resetPassword(a.id)
        if (!res.ok) return showToast(res.error, 'error')
        setSecret({ account: a, password: res.password, reset: true })
        refresh()
      }
    })
  }
  async function unlock(a) {
    const res = await unlockAccount(a.id)
    if (!res.ok) return showToast(res.error, 'error')
    showToast('Account unlocked')
    refresh()
  }
  async function toggle(a) {
    const res = await setActive(a.id, !a.active)
    if (!res.ok) return showToast(res.error, 'error')
    showToast(a.active ? 'Account disabled' : 'Account re-enabled')
    refresh()
  }

  const counts = useMemo(() => {
    const c = { locked: 0, pending: 0, idle: 0 }
    for (const k of Object.keys(ROLES)) c[k] = { total: 0, active: 0 }
    for (const a of accounts ?? []) {
      c[a.roleKey].total++
      if (a.active) c[a.roleKey].active++
      if (a.locked) c.locked++
      if (a.mustChange) c.pending++
      if (isIdle(a)) c.idle++
    }
    return c
  }, [accounts])

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (accounts ?? []).filter(
      (a) =>
        (roleFilter === 'all' || a.roleKey === roleFilter) &&
        matchStatus(a, statusFilter) &&
        (!t || [a.fullName, a.username, a.staffCode, a.phone, a.licenseNo].some((x) => (x ?? '').toLowerCase().includes(t)))
    )
  }, [accounts, q, roleFilter, statusFilter])

  const noStaffYet = accounts && !accounts.some((a) => a.roleKey !== 'admin')
  const meAccount = accounts?.find((a) => a.id === me.id)

  return (
    <div className="vflow">
      <div className="pg-h">
        <div>
          <h2>Staff accounts</h2>
          <p>Create and manage Doctor, Receptionist and Administrator accounts. Only administrators can create accounts.</p>
        </div>
        <div className="act">
          <button data-shortcut="new" className="btn btn-primary" onClick={() => openCreate()} title="Ctrl+N">
            <Icon name="user-plus" />
            {translate('Create account')}
          </button>
        </div>
      </div>

      {!accounts && !error && <LoadingBlock />}
      {error && <ErrorBlock message={error} />}

      {accounts && (
        <>
          {meAccount && hasDefaultName(meAccount) && (
            <div className="card staff-callout">
              <Icon name="user" />
              <div>
                <b>Your account still has the default name “System Administrator”.</b>
                <div className="muted small">Change it to your real name so the activity log shows who did what.</div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => openEdit(meAccount)}>
                <Icon name="pencil" /> <span>Edit my details</span>
              </button>
            </div>
          )}

          {noStaffYet && (
            <div className="card staff-callout">
              <Icon name="users" />
              <div>
                <b>Create the first accounts for Doctor and Receptionist</b>
                <div className="muted small">Only the administrator account exists so far. Each staff member should have their own account.</div>
              </div>
              <button className="btn btn-primary btn-sm" onClick={() => openCreate('doctor')}>
                + Doctor account
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => openCreate('reception')}>
                + Receptionist account
              </button>
            </div>
          )}

          <StaffSummary counts={counts} roleFilter={roleFilter} setRoleFilter={setRoleFilter} statusFilter={statusFilter} setStatusFilter={setStatusFilter} />

          <StaffTable
            rows={rows}
            me={me}
            q={q}
            setQ={setQ}
            roleFilter={roleFilter}
            setRoleFilter={setRoleFilter}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            onEdit={openEdit}
            onOwnPw={() => setOwnPw(true)}
            onUnlock={unlock}
            onReset={askReset}
            onToggle={toggle}
          />
        </>
      )}

      <AccountFormModal form={form} setForm={setForm} editing={editing} me={me} rooms={rooms} formErr={formErr} onSubmit={(e) => (e.preventDefault(), submitSafe())} saving={saving} />

      <ReauthModal open={!!reauth} title={reauth?.title ?? ''} confirmLabel={reauth?.confirmLabel} danger={reauth?.danger} onClose={() => setReauth(null)} onConfirm={() => reauth.run()}>
        {reauth && <p className="muted">{reauth.message}</p>}
      </ReauthModal>

      {/* Không đóng khi bấm ra ngoài — tránh mất mật khẩu trước khi kịp sao chép. */}
      <Modal open={!!secret} onClose={() => {}}>
        {secret && <SecretPanel secret={secret} onClose={() => setSecret(null)} />}
      </Modal>

      <ChangePasswordModal open={ownPw} onClose={() => setOwnPw(false)} />
    </div>
  )
}
