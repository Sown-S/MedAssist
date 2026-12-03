import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon'
import ChangePasswordModal from '../features/auth/ChangePasswordModal'
import HelpModal from './HelpModal'
import SettingsModal from './settings/SettingsModal'
import Modal, { ModalHeader } from '../components/Modal'
import Pager from '../components/Pager'
import useNotifications from '../hooks/useNotifications'
import { OPEN_EVENT } from '../hooks/useGlobalKeys'
import { LANGUAGES, getLang, setLang, translate } from '../i18n'
import { useNavigate } from 'react-router-dom'

const PER_PAGE = 5
// Ca cấp cứu đã tự mở chuông trong phiên này (mỗi ca chỉ tự mở một lần, kể cả khi tải lại trang).
const AUTO_KEY = 'medassist_bell_auto'
const autoShown = () => {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(AUTO_KEY) || '[]'))
  } catch {
    return new Set()
  }
}

// Hộp thoại của một thông báo: tiêu đề, nội dung đầy đủ, nút mở trang liên quan; bấm X để tắt.
function NoticeDialog({ n, onClose, onGo }) {
  return (
    <Modal open size="sm">
      <ModalHeader title={n.title} onClose={onClose} />
      <div className="modal-b notice-b">
        <div className={'ico ' + (n.urgent ? 'd' : (n.tone ?? (n.icon ? 'n' : 'w')))}>
          <Icon name={n.icon ?? 'package-x'} />
        </div>
        <div className="minw-0">
          {(n.lines ?? [n.note]).map((l, i) => (
            <p key={i}>{l}</p>
          ))}
          {n.time && <small className="muted">{n.time}</small>}
        </div>
      </div>
      <div className="modal-f">
        {n.onSeen && (
          <button className="btn btn-outline" onClick={() => (n.onSeen(), onClose())}>
            {translate('Mark as seen')}
          </button>
        )}
        <span className="sp" />
        {n.to && (
          <button className="btn btn-primary" onClick={() => onGo(n.to)}>
            {translate(n.toLabel ?? 'Open')}
          </button>
        )}
      </div>
    </Modal>
  )
}

// Cụm nút góc phải thanh trên: chuông thông báo, ngôn ngữ, trợ giúp, cài đặt, tài khoản.
export default function TopActions({ user, onSignOut }) {
  const [open, setOpen] = useState(null)
  const [unread, setUnread] = useState(true)
  const bellRef = useRef(null)
  const langRef = useRef(null)
  const acctRef = useRef(null)
  const { live, all: notifications } = useNotifications(user)
  const [notice, setNotice] = useState(null)
  const [listPage, setListPage] = useState(0)
  const listPages = Math.max(1, Math.ceil(notifications.length / PER_PAGE))
  const shown = notifications.slice(listPage * PER_PAGE, (listPage + 1) * PER_PAGE)
  const navigate = useNavigate()
  const bellOpen = open === 'bell'
  const ringing = !bellOpen && unread && live.length > 0
  // Tự mở khi có ca cấp cứu mới: giữ mở tới khi bác sĩ bấm X, bấm chuông hoặc bấm một mục.
  const [pinned, setPinned] = useState(false)
  const emergencyIds = user.roleKey === 'doctor' ? live.filter((n) => n.emergency).map((n) => n.id) : []
  const emergencyKey = emergencyIds.join('|')
  useEffect(() => {
    const seen = autoShown()
    const fresh = emergencyIds.filter((id) => !seen.has(id))
    if (!fresh.length) return
    fresh.forEach((id) => seen.add(id))
    try {
      sessionStorage.setItem(AUTO_KEY, JSON.stringify([...seen]))
    } catch {
      /* phiên không lưu được: vẫn mở chuông */
    }
    setListPage(0)
    setOpen('bell')
    setPinned(true)
    setUnread(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi danh sách ca cấp cứu đổi
  }, [emergencyKey])
  const closeBell = () => {
    setOpen(null)
    setPinned(false)
  }

  useEffect(() => {
    if (listPage >= listPages) setListPage(listPages - 1)
  }, [listPage, listPages])
  // Đổi ngôn ngữ: giao diện đổi ngay, không hiện thông báo.
  function chooseLanguage(code) {
    if (code !== getLang()) setLang(code)
  }

  // Phím tắt chung (F1 / ? → Trợ giúp, Ctrl+, → Cài đặt).
  useEffect(() => {
    const on = (e) => setOpen(e.detail)
    window.addEventListener(OPEN_EVENT, on)
    return () => window.removeEventListener(OPEN_EVENT, on)
  }, [])

  // Các menu thả xuống (chuông, ngôn ngữ, tài khoản) đóng khi bấm ra ngoài.
  useEffect(() => {
    const ref = { bell: bellRef, lang: langRef, acct: acctRef }[open]
    if (!ref || (open === 'bell' && pinned)) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(null)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open, pinned])

  const ib = (icon, tip, onClick) => (
    <button className="btn btn-ghost btn-icon" title={translate(tip)} aria-label={translate(tip)} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )

  return (
    <>
      <div className="tb bell" ref={bellRef}>
        <button
          className={'btn btn-ghost btn-icon bell-btn' + (ringing ? ' ring' : '')}
          title={translate('Notifications')}
          aria-label={translate('Notifications')}
          aria-haspopup="dialog"
          aria-expanded={bellOpen}
          onClick={() => {
            setOpen(bellOpen ? null : 'bell')
            setPinned(false)
            setUnread(false)
          }}
        >
          <Icon name="bell" />
        </button>
        {(unread || live.length > 0) && notifications.length > 0 && <span className="badge-dot" />}
        <div className="bell-panel" hidden={!bellOpen} role="dialog" aria-label={translate('Notifications')}>
          <div className="bell-scroll">
            {bellOpen && (
              <div className="menu open bell-menu">
                <div className="mh bell-mh">
                  <span>Notifications</span>
                  <button type="button" className="btn btn-ghost btn-icon bell-x" onClick={closeBell} title={translate('Close')} aria-label={translate('Close')}>
                    <Icon name="x" />
                  </button>
                </div>
                {shown.map((n) => (
                  <button
                    type="button"
                    className="ni"
                    key={n.id}
                    onClick={() => {
                      closeBell()
                      setNotice(n)
                    }}
                  >
                    <div className={'ico w-30 h-30 ' + (n.urgent ? 'd' : (n.tone ?? (n.icon ? 'n' : 'w')))}>
                      <Icon name={n.icon ?? 'package-x'} />
                    </div>
                    <div className="minw-0 grow">
                      <b className="ni-t">{n.title}</b>
                      <span className="ni-n muted">
                        {n.note}
                        {n.time ? ' · ' + n.time : ''}
                      </span>
                    </div>
                  </button>
                ))}
                {!notifications.length && <div className="ni muted">No notifications.</div>}
                <div className="bell-pager">
                  <Pager page={listPage} total={listPages} onChange={setListPage} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {notice && (
        <NoticeDialog
          n={notifications.find((x) => x.id === notice.id) ?? notice}
          onClose={() => setNotice(null)}
          onGo={(to) => {
            setNotice(null)
            navigate(to)
          }}
        />
      )}
      <div className="tb" ref={langRef}>
        {ib('languages', 'Language', () => setOpen(open === 'lang' ? null : 'lang'))}
        {open === 'lang' && (
          <div className="menu open">
            <div className="mh">Language</div>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                className={getLang() === l.code ? 'on' : ''}
                onClick={() => {
                  setOpen(null)
                  chooseLanguage(l.code)
                }}
              >
                <Icon name={getLang() === l.code ? 'check' : 'globe'} />
                <span>{l.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="tb">{ib('circle-help', 'Help', () => setOpen('help'))}</div>
      <div className="tb">{ib('settings', 'Settings', () => setOpen('settings'))}</div>
      <div className="tb" ref={acctRef}>
        <button className="acct" onClick={() => setOpen(open === 'acct' ? null : 'acct')} aria-haspopup="menu" aria-expanded={open === 'acct'}>
          <div className="ava">{user.av}</div>
          <div className="who">
            <b>{user.name}</b>
            <span>{user.role}</span>
          </div>
          <Icon name="chevron-down" />
        </button>
        {open === 'acct' && (
          <div className="menu open" role="menu">
            <div className="mh">Account</div>
            <button role="menuitem" onClick={() => setOpen('password')}>
              <Icon name="key-round" />
              <span>Change password</span>
            </button>
            <hr />
            <button
              role="menuitem"
              className="logout-btn text-danger"
              onClick={() => {
                setOpen(null)
                onSignOut?.()
              }}
            >
              <Icon name="log-out" />
              Sign out
            </button>
          </div>
        )}
      </div>

      <HelpModal open={open === 'help'} onClose={() => setOpen(null)} user={user} />

      <SettingsModal open={open === 'settings'} onClose={() => setOpen(null)} user={user} onChangePassword={() => setOpen('password')} />

      <ChangePasswordModal open={open === 'password'} onClose={() => setOpen(null)} />
    </>
  )
}
