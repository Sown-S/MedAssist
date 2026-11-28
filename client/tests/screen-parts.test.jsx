// Các phần tách ra từ màn lớn (Cài đặt cá nhân, thanh thao tác màn khám, cột lâm sàng form tiếp đón): kiểm riêng từng phần.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react'

vi.mock('../src/renderer/src/api/connectivity.js', async (importOriginal) => ({ ...(await importOriginal()), useServerOnline: () => true, isServerOnline: () => true }))

const { getLang, setLang } = await import('../src/renderer/src/i18n/index.js')
const { ToastProvider } = await import('../src/renderer/src/context/ToastContext.jsx')
const { default: SettingsModal } = await import('../src/renderer/src/layout/settings/SettingsModal.jsx')
const { default: LookTab } = await import('../src/renderer/src/layout/settings/LookTab.jsx')
const { default: LanguageTab } = await import('../src/renderer/src/layout/settings/LanguageTab.jsx')
const { default: AccountTab } = await import('../src/renderer/src/layout/settings/AccountTab.jsx')
const { default: ConsultActionBar } = await import('../src/renderer/src/features/doctor/consult/ConsultActionBar.jsx')
const { default: IntakeClinical } = await import('../src/renderer/src/features/reception/intake/IntakeClinical.jsx')
const { vitalCheck } = await import('../src/renderer/src/domain/vitals.js')

const USER = { name: 'Lê Văn Bác Sĩ', av: 'LB', role: 'Physician', roleKey: 'doctor', username: 'bs01', room: 'Phòng 2' }

beforeEach(() => localStorage.removeItem('medassist_color_mode'))
afterEach(() => {
  cleanup()
  setLang('en')
})

describe('Cài đặt cá nhân', () => {
  it('chuyển tab Giao diện → Ngôn ngữ → Tài khoản', () => {
    render(
      <ToastProvider>
        <SettingsModal open onClose={() => {}} user={USER} onChangePassword={() => {}} />
      </ToastProvider>
    )
    expect(screen.getByRole('radiogroup', { name: 'Color mode' })).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Language & time' }))
    expect(screen.getByRole('radiogroup', { name: 'Display language' })).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Account' }))
    expect(screen.getByText('bs01')).toBeTruthy()
    expect(screen.getByRole('tab', { name: 'Account' }).getAttribute('aria-selected')).toBe('true')
  })

  it('Giao diện: chọn chế độ tối áp dụng ngay và lưu trên máy', () => {
    render(<LookTab />)
    const modes = screen.getByRole('radiogroup', { name: 'Color mode' })
    fireEvent.click(within(modes).getByRole('radio', { name: /Dark/ }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('medassist_color_mode')).toBe('dark')
    expect(within(modes).getByRole('radio', { name: /Dark/ }).getAttribute('aria-checked')).toBe('true')
    // Chế độ tối: màu thanh menu theo bảng màu tối, không chọn được.
    const menu = screen.getByRole('radiogroup', { name: 'Menu bar color' })
    within(menu)
      .getAllByRole('radio')
      .forEach((r) => expect(r.disabled).toBe(true))
    fireEvent.click(within(modes).getByRole('radio', { name: /Light/ }))
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('Ngôn ngữ: bấm Tiếng Việt đổi ngôn ngữ giao diện', () => {
    render(<LanguageTab />)
    fireEvent.click(screen.getByRole('radio', { name: /Tiếng Việt/ }))
    expect(getLang()).toBe('vi')
  })

  it('Tài khoản: hiện người đăng nhập, phòng khám, trạng thái kết nối; nút đổi mật khẩu', () => {
    const onChangePassword = vi.fn()
    render(
      <ToastProvider>
        <AccountTab user={USER} onChangePassword={onChangePassword} />
      </ToastProvider>
    )
    expect(screen.getByText('Lê Văn Bác Sĩ')).toBeTruthy()
    expect(screen.getByText('Phòng 2')).toBeTruthy()
    expect(screen.getByText('Connected')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Change password/ }))
    expect(onChangePassword).toHaveBeenCalled()
  })
})

describe('Thanh thao tác màn khám', () => {
  const props = () => ({ canPrint: true, finalizing: false, onLeave: vi.fn(), onHandOff: vi.fn(), onPrint: vi.fn(), onRefer: vi.fn(), onLab: vi.fn(), onFinalize: vi.fn() })

  it('Chốt đơn / Chốt & gọi tiếp gọi onFinalize với andNext đúng', () => {
    const p = props()
    render(<ConsultActionBar {...p} />)
    fireEvent.click(screen.getByRole('button', { name: /^Finalize$/ }))
    fireEvent.click(screen.getByRole('button', { name: /Finalize & call next/ }))
    expect(p.onFinalize.mock.calls).toEqual([[false], [true]])
  })

  it('đang chốt thì khoá cả hai nút chốt', () => {
    render(<ConsultActionBar {...props()} finalizing />)
    expect(screen.getByRole('button', { name: /^Finalize$/ }).disabled).toBe(true)
    expect(screen.getByRole('button', { name: /Finalize & call next/ }).disabled).toBe(true)
  })

  it('menu "…": mở, chọn mục thì đóng menu; bấm ra ngoài cũng đóng', () => {
    const p = props()
    render(<ConsultActionBar {...p} />)
    const more = screen.getByRole('button', { name: 'More actions' })
    fireEvent.click(more)
    expect(more.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(screen.getByRole('menuitem', { name: /Patient left/ }))
    expect(p.onLeave).toHaveBeenCalled()
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(more)
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('chưa kê thuốc thì không in đơn được', () => {
    render(<ConsultActionBar {...props()} canPrint={false} />)
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }))
    expect(screen.getByRole('menuitem', { name: /Print prescription/ }).disabled).toBe(true)
  })
})

describe('Form tiếp đón — cột lâm sàng', () => {
  const base = { sex: 'Male', syms: {}, setSyms: () => {}, setForm: () => {}, onExtract: async () => ({}), vitalProps: { list: [], from: null }, setVitalProps: () => {}, child: false }

  it('sinh hiệu sai chỉ báo lỗi sau khi đã bấm lưu (touched)', () => {
    const form = { reason: '', temperature_c: '55', heart_rate_bpm: '', respiratory_rate_bpm: '', systolic_bp_mmhg: '', diastolic_bp_mmhg: '', spo2_pct: '', weight_kg: '', height_cm: '' }
    const vit = vitalCheck(form)
    expect(vit.errors.length).toBeGreaterThan(0)
    const { rerender, container } = render(<IntakeClinical {...base} form={form} vit={vit} touched={false} />)
    expect(container.querySelector('.text-danger.vit-note')).toBeNull()
    rerender(<IntakeClinical {...base} form={form} vit={vit} touched />)
    expect(container.querySelector('.text-danger.vit-note')).toBeTruthy()
  })
})
