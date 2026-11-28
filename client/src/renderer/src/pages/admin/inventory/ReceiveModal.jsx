import { useEffect, useState } from 'react'
import Button from '../../../components/Button'
import Modal, { ModalHeader } from '../../../components/Modal'
import Icon from '../../../components/Icon'
import { useToast } from '../../../context/ToastContext'
import { translate } from '../../../i18n'
import { receiveStock, daysLeft } from '../../../api/inventoryStore'
import { unitLabel } from '../../../domain/units'
import DateField from '../../../components/DateField'
import { fmtMoney, ymd } from '../../../utils/format'

// Nhập kho = tạo một lô mới. Không quản lý nhà cung cấp / công nợ (ngoài phạm vi).
export default function ReceiveModal({ drug, drugs, onClose }) {
  const { showToast } = useToast()
  const [f, setF] = useState(null)
  const [tried, setTried] = useState(false)
  useEffect(() => {
    if (drug) {
      setF({ drugId: drug.id ?? drugs.find((d) => d.active)?.id, lot: '', expiry: '', qty: '', cost: '' })
      setTried(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ đặt lại form khi mở cho thuốc khác; danh sách thuốc làm mới không được xoá dữ liệu đang nhập
  }, [drug])
  if (!drug || !f) return null
  const d = drugs.find((x) => x.id === f.drugId)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const qty = parseInt(f.qty, 10)
  const cost = f.cost === '' ? d?.cost : Number(f.cost)

  const errors = []
  if (!f.lot.trim()) errors.push('Enter the batch (lot) number.')
  if (!f.expiry) errors.push('Enter the expiry date.')
  else if (daysLeft(f.expiry) < 0) errors.push('This batch has already expired — expired stock cannot be received.')
  if (!(qty > 0)) errors.push('Enter a quantity greater than 0.')
  if (!(cost >= 0)) errors.push('Enter the purchase price.')
  const shortLife = f.expiry && daysLeft(f.expiry) >= 0 && daysLeft(f.expiry) < 180

  async function save() {
    setTried(true)
    if (errors.length) return
    // Trả Promise { ok, error } (VD số lô đã có).
    const r = await receiveStock({ drugId: f.drugId, lot: f.lot.trim().toUpperCase(), expiry: f.expiry, qty, cost })
    if (r?.ok === false) return showToast(translate(r.error), 'error')
    showToast('Stock received')
    onClose()
  }

  return (
    <Modal open onClose={onClose}>
      <ModalHeader title="Receive stock" onClose={onClose} />
      <div className="modal-b">
        <div className="fg">
          <div className="field full">
            <label>Drug</label>
            <select className="input" value={f.drugId} onChange={(e) => set('drugId', e.target.value)} disabled={!!drug.id}>
              {drugs
                .filter((x) => x.active)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="field">
            <label>
              Lot number <span className="req">*</span>
            </label>
            <input className="input" value={f.lot} onChange={(e) => set('lot', e.target.value)} />
          </div>
          <div className="field">
            <label>
              Expiry date <span className="req">*</span>
            </label>
            <DateField min={ymd()} value={f.expiry} onChange={(v) => set('expiry', v)} />
          </div>
          <div className="field">
            <label>
              Quantity <span className="muted">({d ? unitLabel(d.unit) : ''})</span> <span className="req">*</span>
            </label>
            <input className="input" type="number" min="1" value={f.qty} onChange={(e) => set('qty', e.target.value)} />
          </div>
          <div className="field">
            <label>Purchase price (per unit)</label>
            <input className="input" type="number" min="0" value={f.cost} placeholder={cost >= 0 ? String(cost) : ''} onChange={(e) => set('cost', e.target.value)} />
          </div>
        </div>

        {qty > 0 && cost >= 0 && (
          <div className="rc-facts">
            <span>
              <span>Receipt value</span> <b className="num">{fmtMoney(qty * cost)}</b>
            </span>
          </div>
        )}
        {shortLife && (
          <div className="banner w">
            <Icon name="alert" />
            <div className="txt">This batch expires in less than 6 months.</div>
          </div>
        )}
        {tried && errors.length > 0 && (
          <div className="banner d">
            <Icon name="ban" />
            <div className="txt">
              {errors.map((e) => (
                <div key={e}>{e}</div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="modal-f">
        <button className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <Button data-shortcut="save" className="btn btn-primary" onClick={save}>
          Receive stock
        </Button>
      </div>
    </Modal>
  )
}
