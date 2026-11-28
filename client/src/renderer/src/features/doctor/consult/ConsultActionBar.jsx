import { useEffect, useRef, useState } from 'react'
import Icon from '../../../components/Icon'
import Button from '../../../components/Button'
import { translate } from '../../../i18n'

// Thanh thao tác cuối phiếu khám. Menu "…" (Bệnh nhân bỏ về, Trả về hàng chờ, In đơn thuốc) đóng khi bấm ra ngoài.
export default function ConsultActionBar({ canPrint, finalizing, onLeave, onHandOff, onPrint, onRefer, onLab, onFinalize }) {
  const [more, setMore] = useState(false)
  const moreRef = useRef(null)
  useEffect(() => {
    if (!more) return
    const close = (e) => !moreRef.current?.contains(e.target) && setMore(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [more])
  return (
    <div className="actbar">
      <div className="tb" ref={moreRef}>
        <button className="btn btn-ghost btn-icon" onClick={() => setMore(!more)} title={translate('More actions')} aria-label={translate('More actions')} aria-haspopup="menu" aria-expanded={more}>
          <Icon name="ellipsis" />
        </button>
        {more && (
          <div className="menu open drop-up" role="menu">
            <button role="menuitem" onClick={() => (setMore(false), onLeave())} title={translate('The patient left or refused — close the visit without an invoice')}>
              <Icon name="log-out" />
              {translate('Patient left')}
            </button>
            <button role="menuitem" onClick={() => (setMore(false), onHandOff())} title={translate('Leaving the room? Send this patient back to the waiting queue')}>
              <Icon name="repeat" />
              {translate('Return to queue')}
            </button>
            <button role="menuitem" disabled={!canPrint} onClick={() => (setMore(false), onPrint())}>
              <Icon name="printer" />
              {translate('Print prescription')}
            </button>
          </div>
        )}
      </div>
      <span className="sp" />
      {/* Chuyển tuyến kết thúc lượt khám — in giấy và đóng lượt, không có hoá đơn. */}
      <button className="btn btn-outline btn-sm" onClick={onRefer} title={translate('Refer & end the visit')}>
        <Icon name="send" />
        {translate('Refer to hospital')}
      </button>
      <button className="btn btn-outline btn-sm" onClick={onLab} title="Alt+L">
        <Icon name="flask-conical" />
        {translate('Order lab tests')}
      </button>
      <Button className="btn btn-outline btn-sm" disabled={finalizing} onClick={() => onFinalize(false)} title="Ctrl+Enter">
        <Icon name="check" /> <span>Finalize</span>
      </Button>
      <Button className="btn btn-primary btn-sm" disabled={finalizing} onClick={() => onFinalize(true)} title="Ctrl+Shift+Enter">
        <Icon name="check-check" /> <span>Finalize &amp; call next</span>
      </Button>
    </div>
  )
}
