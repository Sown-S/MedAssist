import { translate } from '../i18n'

// Có BOM UTF-8 để Excel mở đúng tiếng Việt; tiêu đề cột dịch theo ngôn ngữ đang chọn.
export function exportCsv(fileName, headers, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  const text = [headers.map((h) => esc(translate(h))), ...rows.map((r) => r.map(esc))].map((r) => r.join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}
