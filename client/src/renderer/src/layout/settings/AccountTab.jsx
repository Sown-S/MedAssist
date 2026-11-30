import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { getBaseUrl } from '../../api/serverConfig'
import { useServerOnline } from '../../api/connectivity'
import { version as appVersion } from '../../../../../package.json'
import { useToast } from '../../context/ToastContext'
import { canExportDiagnostics, exportDiagnostics } from '../../lib/errorReport'

const ROLE_ICON = { doctor: 'stethoscope', reception: 'clipboard-list', admin: 'shield' }

// Trạng thái kết nối máy chủ (chỉ chạy khi mở tab Tài khoản).
function ConnState() {
  const online = useServerOnline()
  return (
    <>
      <span className={'acct-dot' + (online ? ' ok' : '')} />
      {translate(online ? 'Connected' : 'Offline')}
    </>
  )
}

// Lưu nhật ký lỗi của máy này thành một file .txt để gửi nhóm phát triển khi báo lỗi.
function DiagnosticsButton() {
  const { showToast } = useToast()
  return (
    <button
      className="btn btn-outline btn-sm acct-act"
      title={translate('Errors recorded on this computer, with the app and system version — no passwords or patient records')}
      onClick={async () => {
        const r = await exportDiagnostics()
        if (r?.ok) showToast(translate('Error details saved') + ': ' + r.path, 'success')
      }}
    >
      <Icon name="download" />
      {translate('Save error details')}
    </button>
  )
}

// Tab Tài khoản: người đang đăng nhập, đổi mật khẩu, thông tin máy này.
export default function AccountTab({ user, onChangePassword }) {
  return (
    <>
      <section className="pset-sec">
        <div className="acct-hero">
          <span className="acct-ava">{user.av}</span>
          <div className="acct-id">
            <b>{user.name}</b>
            <div className="acct-tags">
              <span className="acct-tag is-role">
                <Icon name={ROLE_ICON[user.roleKey] ?? 'user-round'} />
                {user.role}
              </span>
              {user.room && (
                <span className="acct-tag">
                  <Icon name="door-open" />
                  {user.room}
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
      <section className="pset-sec acct-grid">
        <div className="acct-box">
          <div className="acct-box-h">
            <span className="acct-box-ic">
              <Icon name="shield-check" />
            </span>
            <b>{translate('Sign-in & security')}</b>
          </div>
          <dl className="acct-dl">
            <dt>{translate('Username')}</dt>
            <dd className="num">{user.username}</dd>
            <dt>{translate('Role')}</dt>
            <dd>{user.role}</dd>
            <dt>{translate('Password')}</dt>
            <dd className="acct-pw">••••••••</dd>
          </dl>
          <button className="btn btn-outline btn-sm acct-act" onClick={onChangePassword}>
            <Icon name="key-round" />
            {translate('Change password')}
          </button>
        </div>
        <div className="acct-box">
          <div className="acct-box-h">
            <span className="acct-box-ic">
              <Icon name="monitor" />
            </span>
            <b>{translate('This computer')}</b>
          </div>
          <dl className="acct-dl">
            <dt>{translate('Server URL')}</dt>
            <dd className="num" title={getBaseUrl()}>
              <span className="acct-url">{getBaseUrl()}</span>
            </dd>
            <dt>{translate('Connection')}</dt>
            <dd>
              <ConnState />
            </dd>
            <dt>{translate('Version')}</dt>
            <dd className="num">{appVersion}</dd>
          </dl>
          {canExportDiagnostics() && <DiagnosticsButton />}
        </div>
      </section>
    </>
  )
}
