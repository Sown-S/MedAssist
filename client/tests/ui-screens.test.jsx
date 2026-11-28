import { describe, it, expect, afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { screen, cleanup, waitFor, fireEvent, within } from '@testing-library/react'
import { renderPage } from './render.jsx'
import Reception from '../src/renderer/src/features/reception/Reception.jsx'
import Doctor from '../src/renderer/src/features/doctor/Doctor.jsx'
import Admin from '../src/renderer/src/features/admin/Admin.jsx'
import SideNav from '../src/renderer/src/layout/SideNav.jsx'
import { AdminNavProvider } from '../src/renderer/src/context/AdminNavContext.jsx'
import { useAuth } from '../src/renderer/src/context/AuthContext.jsx'
import PaymentModal from '../src/renderer/src/features/payment/PaymentModal.jsx'
import { syncQueue } from '../src/renderer/src/api/queueStore.js'
import { DOC_A, DOC_B, DESK, ADMIN } from './helpers'
import { installFakeServer, resetCalls, calls } from './fakeServer'

// Test giao diện trên server giả (fakeServer.js): mọi màn chính của 3 vai trò dựng được mà không rơi vào lưới bắt lỗi,
// và vài thao tác chính gọi đúng API. Lưới an toàn khi sửa / chia nhỏ các file lớn.
const FAIL = 'Something went wrong on this screen'

// Trang Quản trị kèm menu bên trái dùng chung (như trong App.jsx).
function AdminWithMenu() {
  const { user } = useAuth()
  return (
    <AdminNavProvider>
      <SideNav user={user} />
      <Admin />
    </AdminNavProvider>
  )
}

// Giữ fetch giả suốt cả file: bộ đếm giờ còn sót của test trước (polling hàng đợi, /health) không được gọi ra mạng thật
// — nếu máy đang bật server, nó trả 401 và làm phiên của test sau bị đăng xuất.
beforeAll(() => installFakeServer())
beforeEach(() => resetCalls())
afterEach(() => cleanup())
afterAll(() => vi.unstubAllGlobals())

// Chờ trang dựng xong; bỏ qua ô thông báo (luôn có sẵn dấu ✓) để không coi là đã dựng khi chưa đăng nhập xong.
const pageText = () =>
  [...document.body.querySelectorAll('body > div > :not(.toasts)')]
    .map((el) => el.textContent)
    .join('')
    .trim()
async function rendered() {
  await waitFor(() => expect(pageText()).not.toBe(''))
  expect(screen.queryByText(FAIL)).toBeNull()
}

describe('Các màn chính dựng được', () => {
  it.each(['home', 'queue', 'invoices', 'prescriptions'])('Lễ tân › %s', async (view) => {
    renderPage(<Reception />, { user: DESK, path: '/reception?view=' + view })
    await rendered()
  })

  it.each(['home', 'consult', 'prescriptions', 'drugs', 'patients'])('Bác sĩ › %s', async (view) => {
    renderPage(<Doctor />, { user: DOC_A, path: '/doctor?view=' + view })
    await rendered()
  })

  it('Quản trị › mọi mục trên menu trái', async () => {
    renderPage(<AdminWithMenu />, { user: ADMIN, path: '/admin' })
    await rendered()
    const items = ['AI configuration', 'Rooms', 'Stock & expiry', 'Catalog management', 'Activity history', 'Staff accounts', 'Settings', 'Roadmap', 'Home']
    for (const label of items) {
      fireEvent.click(screen.getByText(label, { selector: '.side .nav .t' }))
      await rendered()
    }
  })

  // Mỗi tab là một file riêng — bấm qua hết để chắc tab nào cũng dựng được.
  it.each([
    ['Settings', ['Printing & numbering', 'Security', 'Connection & AI', 'Patient call board', 'Operations', 'Clinic']],
    ['Stock & expiry', ['Stock movements', 'Stock by batch']]
  ])('Quản trị › %s › từng tab', async (page, tabs) => {
    renderPage(<AdminWithMenu />, { user: ADMIN, path: '/admin' })
    await rendered()
    fireEvent.click(screen.getByText(page, { selector: '.side .nav .t' }))
    await rendered()
    for (const tab of tabs) {
      fireEvent.click(screen.getByText(tab, { selector: 'button, button *' }))
      await rendered()
    }
  })
})

describe('Luồng chính trên giao diện', () => {
  it('bác sĩ mở phiếu khám của bệnh nhân đang trong phòng (tải chi tiết lượt từ server)', async () => {
    await syncQueue()
    renderPage(<Doctor />, { user: DOC_A, path: '/doctor?view=consult&visit=v-exam' })
    await rendered()
    expect((await screen.findAllByText('Nguyễn Văn An')).length).toBeGreaterThan(0)
    await waitFor(() => expect(calls.some((c) => c.path === '/api/v1/visits/v-exam')).toBe(true))
    // Chip triệu chứng dùng symptom_name server trả kèm, không hiện mã thô.
    expect(await screen.findByText('Da xanh xao, vàng da')).toBeTruthy()
    expect(screen.queryByText('anemia_pallor_jaundice')).toBeNull()
    // "Last visit" lấy từ GET /patients/{id}/history, không chỉ hàng đợi hôm nay.
    expect(await screen.findByText(/J02\.9 — Viêm họng cấp/)).toBeTruthy()
  })

  it('bác sĩ áp đơn mẫu → dòng thuốc lấy từ danh mục server (chốt được)', async () => {
    await syncQueue()
    renderPage(<Doctor />, { user: DOC_A, path: '/doctor?view=consult&visit=v-exam' })
    await rendered()
    const template = await screen.findByText('Pharyngitis / tonsillitis')
    // Danh mục thuốc nạp bất đồng bộ: bấm lại tới khi có (dòng trùng không thêm lần hai).
    await waitFor(() => {
      fireEvent.click(template)
      expect(screen.getByText('Amoxicilin 500 500 mg')).toBeTruthy()
    })
    expect(await screen.findByText('Panadol 500 mg')).toBeTruthy()
    expect(screen.queryByText(/Not in the drug catalog/)).toBeNull()
  })

  it('bác sĩ thu hồi đơn còn chờ thanh toán của mình → POST …/prescription/reopen', async () => {
    renderPage(<Doctor />, { user: DOC_B, path: '/doctor?view=prescriptions' })
    await rendered()
    fireEvent.click(await screen.findByText('Lê Văn Cường'))
    fireEvent.click(await screen.findByText('Recall to edit (not yet paid)'))
    fireEvent.click(await screen.findByText('Recall', { selector: 'button, button *' }))
    await waitFor(() => expect(calls).toContainEqual(expect.objectContaining({ method: 'POST', path: '/api/v1/visits/v-paid-wait/prescription/reopen' })))
  })

  it('bệnh nhân đi xét nghiệm chỉ hiện ở màn Khám của bác sĩ đã chỉ định', async () => {
    await syncQueue()
    renderPage(<Doctor />, { user: DOC_B, path: '/doctor?view=consult' })
    await rendered()
    expect(await screen.findByText('Hoàng Thị Em')).toBeTruthy()
    cleanup()
    renderPage(<Doctor />, { user: DOC_A, path: '/doctor?view=consult&visit=v-exam' })
    await rendered()
    await screen.findAllByText('Nguyễn Văn An')
    expect(screen.queryByText('Hoàng Thị Em')).toBeNull()
  })

  it('lễ tân thấy lượt chờ thanh toán ở Hàng chờ và ca chuyển viện tại quầy ở ô Ca cấp cứu', async () => {
    await syncQueue()
    expect(calls).toContainEqual(expect.objectContaining({ method: 'GET', path: '/api/v1/queue?include_closed=true' }))
    renderPage(<Reception />, { user: DESK, path: '/reception' })
    await rendered()
    await waitFor(() => expect(document.querySelector('.tile.rt.r .val').textContent).toBe('1'))
    // Ca đã chuyển viện không hiện thông báo nổi đầu trang.
    expect(document.querySelector('.redflag-alert')).toBeNull()
    cleanup()
    renderPage(<Reception />, { user: DESK, path: '/reception?view=queue' })
    await rendered()
    fireEvent.click(screen.getByText('Awaiting payment'))
    expect(await screen.findByText('Lê Văn Cường')).toBeTruthy()
    expect(screen.getByText('Transferred — doctors alerted')).toBeTruthy()
  })

  it('lễ tân check-in bệnh nhân đang chờ → PATCH /visits/{id}/check-in', async () => {
    await syncQueue()
    renderPage(<Reception />, { user: DESK, path: '/reception?view=queue' })
    await rendered()
    // Hàng chờ dạng bảng: nút check-in nằm ngay trên dòng của bệnh nhân.
    const row = (await screen.findAllByText('Trần Thị Bình')).map((el) => el.closest('tr')).find(Boolean)
    fireEvent.click(within(row).getByText('Mark present — check in'))
    await waitFor(() => expect(calls).toContainEqual(expect.objectContaining({ method: 'PATCH', path: '/api/v1/visits/v-wait/check-in' })))
  })

  it('lượt đang tiếp đón hiện mờ ở Hàng chờ, nhãn “Intake in progress…”, không có nút check-in, không tính vào số chờ', async () => {
    await syncQueue()
    renderPage(<Reception />, { user: DESK, path: '/reception?view=queue' })
    await rendered()
    const card = (await screen.findByText('Phạm Văn Dũng')).closest('tr')
    expect(card.classList.contains('dim')).toBe(true)
    expect(card.textContent).toContain('Intake in progress…')
    expect(card.textContent).not.toContain('Mark present')
    const waitingTab = [...document.querySelectorAll('.seg button')].find((b) => b.firstChild.textContent === 'Waiting')
    expect(waitingTab.querySelector('.c').textContent).toBe('1')
    // Không lên khung gọi bệnh nhân.
    expect(document.querySelector('.calling').textContent).not.toContain('003')
  })
})

describe('Cấp phát & thu tiền (PaymentModal)', () => {
  it('hai tab dựng được; đổi tab không mất phần đang nhập dở', async () => {
    renderPage(<PaymentModal open onClose={() => {}} patient={{ id: 'v-pay', name: 'Lê Văn Cường', ticket: 7 }} />, { user: DESK, path: '/reception' })
    expect(await screen.findByText('Paracetamol 500mg', { selector: '.panel.on b' })).toBeTruthy()
    expect(screen.getByText('Dispensed', { selector: 'button, button *' })).toBeTruthy()
    fireEvent.click(screen.getByText('Invoice & payment'))
    expect(screen.getByText('Collect payment')).toBeTruthy()
    expect(screen.getByText('HD-PAY', { exact: false })).toBeTruthy()
    // Phí khám lấy từ hoá đơn; gõ dở một dịch vụ ngoài danh mục rồi đổi tab qua lại.
    expect(screen.getByLabelText('Consultation fee').value).toBe('30000')
    const name = screen.getByPlaceholderText('Other service, e.g. ultrasound at partner clinic')
    fireEvent.change(name, { target: { value: 'Siêu âm' } })
    fireEvent.click(screen.getByText('Dispensing'))
    fireEvent.click(screen.getByText('Invoice & payment'))
    expect(screen.getByPlaceholderText('Other service, e.g. ultrasound at partner clinic').value).toBe('Siêu âm')
  })
})
