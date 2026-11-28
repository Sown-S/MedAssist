import { useState } from 'react'
import Icon from '../../components/Icon'
import Modal, { ModalHeader } from '../../components/Modal'
import { translate } from '../../i18n'
import LookTab from './LookTab'
import LanguageTab from './LanguageTab'
import AccountTab from './AccountTab'

// Cài đặt cá nhân của máy này (nút bánh răng trên thanh trên): Giao diện, Ngôn ngữ, Tài khoản.
// Mọi lựa chọn áp dụng ngay và chỉ lưu trên máy này — không ảnh hưởng máy khác, không cần nút Lưu.

const TABS = [
  { key: 'look', label: 'Appearance', icon: 'palette' },
  { key: 'lang', label: 'Language & time', icon: 'languages' },
  { key: 'acct', label: 'Account', icon: 'user-round' }
]

export default function SettingsModal({ open, onClose, user, onChangePassword }) {
  const [tab, setTab] = useState('look')

  return (
    <Modal open={open} onClose={onClose} wide>
      <ModalHeader title="Settings" onClose={onClose} />
      <div className="modal-b flush">
        <div className="pset">
          <nav className="pset-nav" role="tablist" aria-label={translate('Settings')}>
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={'vtab' + (tab === t.key ? ' on' : '')} onClick={() => setTab(t.key)}>
                <Icon name={t.icon} />
                {translate(t.label)}
              </button>
            ))}
            <p className="pset-note">
              <Icon name="monitor" />
              <span>{translate('Saved on this computer only and applied right away.')}</span>
            </p>
          </nav>

          <div className="pset-body">
            {tab === 'look' && <LookTab />}
            {tab === 'lang' && <LanguageTab />}
            {tab === 'acct' && <AccountTab user={user} onChangePassword={onChangePassword} />}
          </div>
        </div>
      </div>
      <div className="modal-f">
        <span className="sp" />
        <button className="btn btn-outline" onClick={onClose}>
          {translate('Close')}
        </button>
      </div>
    </Modal>
  )
}
