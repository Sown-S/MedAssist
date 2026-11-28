import { useState } from 'react'
import Modal, { ModalHeader } from '../../components/Modal'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { cancelServiceOrderItem } from '../../api/serviceApi'
import { apiMessage } from '../../api/serviceStore'
import { ErrorNote } from '../../components/DataState'

// Huỷ một dòng chỉ định bệnh nhân không làm (ERD v2.1). Bác sĩ: lượt đang khám; lễ tân: lượt chờ thu tiền
// (hoá đơn tự lập lại). Dòng đã có kết quả thì server từ chối.
export default function CancelOrderItemModal({ item, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (reason.trim().length < 3) return setError(translate('Enter a reason (at least 3 characters).'))
    setBusy(true)
    try {
      await cancelServiceOrderItem(item.itemId, reason.trim())
      onDone()
    } catch (e) {
      setError(translate(apiMessage(e)))
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose}>
      <ModalHeader title={translate('Cancel order line') + ' — ' + item.name} onClose={onClose} />
      <div className="modal-b">
        <p className="muted">The patient did not have this test or service done. It is removed from the invoice; the order keeps the line as cancelled.</p>
        <div className="field">
          <label>Reason *</label>
          <input className="input" type="text" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Patient declined the ultrasound" />
        </div>
        <ErrorNote style={{ marginBottom: 12 }}>{error}</ErrorNote>
      </div>
      <div className="modal-f">
        <button className="btn btn-outline" onClick={onClose}>
          Keep it
        </button>
        <button className="btn btn-primary" disabled={busy} onClick={submit}>
          <Icon name="x" /> Cancel this line
        </button>
      </div>
    </Modal>
  )
}
