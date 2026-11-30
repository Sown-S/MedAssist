import { useEffect, useState, useSyncExternalStore } from 'react'
import { Logo } from '../components/Icon'
import { translate } from '../i18n'
import { useServerOnline, useServerSlow, useAiHealth } from '../api/connectivity'
import { subscribePending, isRequestPending } from '../api/client'

// idle xanh chậm | busy xanh nhanh | warn cam (chậm / AI hỏng) | down đỏ. Giảm hiệu ứng chỉ tắt nhịp, màu vẫn đổi.
const BUSY_AFTER_MS = 300
const BUSY_HOLD_MS = 700 // giữ nhịp nhanh thêm một chút để các lượt tải ngắn liên tiếp không làm logo giật

function useBusy() {
  const pending = useSyncExternalStore(subscribePending, isRequestPending)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setBusy(pending), pending ? BUSY_AFTER_MS : BUSY_HOLD_MS)
    return () => clearTimeout(t)
  }, [pending])
  return busy
}

export const pulseState = ({ online, slow, ai, busy }) => {
  if (!online) return 'down'
  // AI tắt theo cấu hình là chủ ý, không phải sự cố → không báo cam.
  if (slow || (ai && !ai.ok && ai.reason !== 'disabled')) return 'warn'
  return busy ? 'busy' : 'idle'
}

const TIP = {
  idle: 'System running normally',
  busy: 'Loading data…',
  down: 'The clinic server is not responding'
}

export default function BrandPulse() {
  const online = useServerOnline()
  const slow = useServerSlow()
  const ai = useAiHealth()
  const busy = useBusy()
  const state = pulseState({ online, slow, ai, busy })
  const tip = state === 'warn' ? (slow ? 'The server is responding slowly' : 'The AI service is not responding') : TIP[state]
  return (
    <span className={'brand-pulse ' + state} title={translate(tip)} role="img" aria-label={translate(tip)}>
      <Logo />
    </span>
  )
}
