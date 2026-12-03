import { useState } from 'react'
import { useApiData } from './useApiData'
import { getLang, translate } from '../i18n'

// Cảnh báo cụm ca (GET /reports/clusters, chỉ Admin và bác sĩ). Đánh dấu "Đã xem" thì ẩn tới khi danh sách cảnh báo đổi.
const SEEN_KEY = 'medassist_cluster_seen'

export const clusterLine = (a, windowDays) => {
  const avg = Number(a.baseline_avg).toLocaleString(getLang() === 'vi' ? 'vi-VN' : 'en-GB', { maximumFractionDigits: 2 })
  const kind = a.kind === 'symptom' ? 'Symptom' : 'Diagnosis'
  return translate(`${kind} ${a.name || a.code}: ${a.cases} cases in ${windowDays} days (previous periods averaged ${avg})`)
}

export const clusterSignature = (r) => r.period_to + ':' + r.alerts.map((a) => a.kind + a.code + a.cases).join(',')

// enabled = false → không gọi API (lễ tân bị 403). Trả về null khi không có cảnh báo hoặc đã xem.
export default function useClusterNotice(enabled) {
  const report = useApiData(enabled ? '/api/v1/reports/clusters' : null).data
  const [seen, setSeen] = useState(() => sessionStorage.getItem(SEEN_KEY))
  const alerts = report?.alerts ?? []
  if (!alerts.length || seen === clusterSignature(report)) return null
  return {
    count: alerts.length,
    lines: alerts.map((a) => clusterLine(a, report.window_days)),
    markSeen: () => {
      sessionStorage.setItem(SEEN_KEY, clusterSignature(report))
      setSeen(clusterSignature(report))
    }
  }
}
