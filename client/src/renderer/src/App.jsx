import { lazy, Suspense, useState, useSyncExternalStore } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { getRenderKey, subscribe } from './i18n'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AdminNavProvider, useAdminNav } from './context/AdminNavContext'
import RequireRole from './features/auth/RequireRole'
import Icon, { IconGradients } from './components/Icon'
import TopActions from './layout/TopActions'
import SideNav, { useCurrentLabel, useSideCollapsed } from './layout/SideNav'
import Login from './features/auth/Login'
import { LoadingBlock } from './components/DataState'
import Modal, { ModalHeader } from './components/Modal'
import ErrorBoundary from './components/ErrorBoundary'
import { useQueue, isMine, inRoom, atLabs } from './api/queueStore'
import { translate } from './i18n'
import { OfflineBanner, TopProgress, SlowNotice } from './layout/NetStatus'
import { LeaveVisitModal } from './features/doctor/doctorShared'
import useGlobalKeys from './hooks/useGlobalKeys'
import usePageEnter from './hooks/usePageEnter'

// Trang theo vai trò tách gói riêng (React.lazy): lễ tân không phải tải mã của bác sĩ / quản trị lúc mở app.
const Reception = lazy(() => import('./features/reception/Reception'))
const Doctor = lazy(() => import('./features/doctor/Doctor'))
const Admin = lazy(() => import('./features/admin/Admin'))
const Reports = lazy(() => import('./features/reports/Reports'))

// Menu theo vai trò nằm ở layout/SideNav.jsx. Lịch hẹn, sổ quỹ, chốt ca nằm ngoài phạm vi.

export function Shell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Bác sĩ đăng xuất mà còn bệnh nhân trong phòng / đang đi xét nghiệm → chặn, liệt kê từng ca để xử lý.
  const [leaving, setLeaving] = useState(false)
  // Bệnh nhân đi xét nghiệm không quay lại: đóng lượt ngay từ hộp thoại đăng xuất.
  const [closing, setClosing] = useState(null)
  const { visits } = useQueue()
  if (!user) return <Login />
  const openVisits = user.roleKey === 'doctor' ? visits.filter((v) => (inRoom(v) || atLabs(v)) && isMine(v, user)) : []

  return (
    <AdminNavProvider>
      <ShellLayout user={user} onSignOut={() => (openVisits.length ? setLeaving(true) : logout())}>
        {/* Lễ tân có banner mất kết nối riêng trong trang (kèm danh sách thao tác bị khoá); các vai trò khác dùng banner chung này. */}
        {user.roleKey !== 'reception' && <OfflineBanner className="m-0 mt-12 mx-24" />}
        <SlowNotice />

        {/* Lỗi trong một trang chỉ thay trang đó; thanh trên vẫn dùng được, đổi trang là dựng lại. */}
        <ErrorBoundary resetKey={location.pathname + location.search}>
          <Suspense
            fallback={
              <div className="content">
                <LoadingBlock rows={6} cols={4} />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Navigate to={user.home} replace />} />
              <Route path="/login" element={<Navigate to={user.home} replace />} />
              <Route
                path="/reception"
                element={
                  <RequireRole allow={['reception']}>
                    <Reception />
                  </RequireRole>
                }
              />
              <Route
                path="/doctor"
                element={
                  <RequireRole allow={['doctor']}>
                    <Doctor />
                  </RequireRole>
                }
              />
              <Route
                path="/reports"
                element={
                  <RequireRole allow={['admin']}>
                    <Reports />
                  </RequireRole>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireRole allow={['admin', 'doctor']}>
                    <Admin />
                  </RequireRole>
                }
              />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </ShellLayout>
      {/* Còn ca đã nhận thì không đăng xuất được: xong ca nào thì ca đó biến khỏi danh sách, hết ca mới mở nút. */}
      <Modal open={leaving} onClose={() => setLeaving(false)}>
        <ModalHeader title={translate('Finish your visits before signing out')} onClose={() => setLeaving(false)} />
        <div className="modal-b">
          <p className="muted small mt-0">
            {openVisits.length
              ? translate('You still have patients you took. Finalize each visit, return the patient to the queue, or close the visit if the patient left — then you can sign out.')
              : translate('All your visits are finished. Your unsaved notes on this computer will be deleted when you sign out.')}
          </p>
          {openVisits.map((v) => (
            <div key={v.id} className="signout-row">
              <span className="p-ticket">{String(v.ticket).padStart(3, '0')}</span>
              <span className="alert-txt">
                <b>{v.name}</b>
                <span>{atLabs(v) ? translate('Out for lab tests') : translate('In my room')}</span>
              </span>
              {atLabs(v) ? (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setLeaving(false)
                    setClosing(v)
                  }}
                >
                  Did not come back
                </button>
              ) : (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setLeaving(false)
                    navigate('/doctor?view=consult&visit=' + v.id)
                  }}
                >
                  Open visit <Icon name="chevronRight" />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="modal-f">
          <button className="btn btn-outline" onClick={() => setLeaving(false)}>
            Close
          </button>
          <button
            className="btn btn-primary"
            disabled={openVisits.length > 0}
            title={openVisits.length ? translate('Finish your visits first') : undefined}
            onClick={() => {
              setLeaving(false)
              logout()
            }}
          >
            Sign out
          </button>
        </div>
      </Modal>
      {closing && (
        <LeaveVisitModal
          visit={closing}
          onClose={() => {
            setClosing(null)
            setLeaving(true)
          }}
          onDone={() => {
            setClosing(null)
            setLeaving(true)
          }}
        />
      )}
    </AdminNavProvider>
  )
}

// Khung giao diện: menu bên trái + thanh trên cùng (tiêu đề mục đang mở, thông báo, ngôn ngữ, trợ giúp, cài đặt, tài khoản).
function ShellLayout({ user, onSignOut, children }) {
  const title = useCurrentLabel(user)
  const [collapsed, setCollapsed] = useSideCollapsed()
  useGlobalKeys({ onToggleSidebar: () => setCollapsed((v) => !v) })
  // Đổi mục trên thanh bên (đổi đường dẫn, ?view= hoặc trang Quản trị) → nội dung trang hiện lần lượt lại.
  const location = useLocation()
  const adminNav = useAdminNav()
  usePageEnter([location.pathname, location.search, adminNav.page])
  return (
    <div className={'app' + (collapsed ? ' collapsed' : '')}>
      <SideNav user={user} collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
      <div className="main">
        <header className="top">
          <div className="ttl">
            <h1>{title}</h1>
          </div>
          <div className="top-r">
            <TopActions user={user} onSignOut={onSignOut} />
          </div>
          <TopProgress navKey={location.pathname + location.search + adminNav.page} />
        </header>
        {children}
      </div>
    </div>
  )
}

export default function App() {
  // Đổi ngôn ngữ → đổi key → dựng lại toàn bộ giao diện (phiên đăng nhập vẫn giữ).
  const lang = useSyncExternalStore(subscribe, getRenderKey)
  return (
    <AuthProvider>
      <ToastProvider>
        <IconGradients />
        <ErrorBoundary>
          <Shell key={lang} />
        </ErrorBoundary>
      </ToastProvider>
    </AuthProvider>
  )
}
