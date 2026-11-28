// Phiếu số thứ tự; khổ giấy theo mục “Hoá đơn” ở Cài đặt › In ấn (mặc định máy in nhiệt 80 mm).
import { printHtml, esc } from '../../lib/print'
import { translate } from '../../i18n'
import { fmtDateTime } from '../../lib/format'
import { ticketNo } from '../../domain/ticket'

const t = translate

export function printTicket(v) {
  printHtml(
    t('Queue ticket') + ' ' + ticketNo(v.ticket),
    `<div class="ticket">
      <div class="lab">${esc(t('Queue ticket'))}</div>
      <div class="no">${ticketNo(v.ticket)}</div>
      ${v.priority ? `<span class="pri">${esc(t('Priority'))}</span>` : ''}
      <div class="nm">${esc(v.name)}</div>
      <div class="meta">${esc(fmtDateTime(v.arrivedAt))}</div>
      <div class="hint">${esc(t('Please wait until your number is called.'))}</div>
    </div>`,
    'invoice'
  )
}
