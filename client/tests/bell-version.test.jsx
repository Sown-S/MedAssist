import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

let serverVersion = null
vi.mock('../src/renderer/src/api/connectivity', () => ({ useServerVersion: () => serverVersion }))
vi.mock('../src/renderer/src/api/queueStore', () => ({
  useQueue: () => ({ redFlags: [], visits: [], stale: [] }),
  isMine: () => false,
  inRoom: () => false,
  atLabs: () => false,
  isPendingFlag: () => false
}))
vi.mock('../src/renderer/src/api/inventoryStore', () => ({ useInventory: () => ({ drugs: [], batches: [] }), stockOf: () => ({ statuses: [] }) }))
let cluster = null
vi.mock('../src/renderer/src/hooks/useClusterNotice', () => ({ default: () => cluster }))
vi.mock('../src/renderer/src/context/AuthContext', () => ({ useAuth: () => ({ user: { roleKey: 'admin', name: 'Quản trị' }, logout: vi.fn() }) }))
const { default: TopActions } = await import('../src/renderer/src/layout/TopActions.jsx')
const { default: Pager } = await import('../src/renderer/src/components/Pager.jsx')

const user = { roleKey: 'admin', name: 'Quản trị', roleLabel: 'Admin' }
const renderBar = () =>
  render(
    <MemoryRouter>
      <div className="top">
        <TopActions user={user} onSignOut={() => {}} />
      </div>
    </MemoryRouter>
  )

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  serverVersion = null
  cluster = null
  delete window.api
})

describe('Chuông trên thanh trên cùng', () => {
  it('chỉ có thông báo công việc: không rung, không có mục cập nhật kể cả khi lệch phiên bản', () => {
    serverVersion = '99.0.0'
    window.api = { updates: { check: vi.fn(async () => null), openReleases: vi.fn() } }
    renderBar()
    const bell = screen.getByRole('button', { name: 'Notifications' })
    expect(bell.className).not.toContain('ring')
    fireEvent.click(bell)
    expect(screen.queryByText('A newer app version is available')).toBeNull()
    expect(document.querySelector('.bell-menu')).toBeTruthy()
  })

  it('danh sách thông báo: chấm đỏ, bấm một mục mở hộp thoại đủ nội dung, X hoặc Đã xem để tắt', async () => {
    const markSeen = vi.fn()
    cluster = { count: 3, lines: ['Dòng A', 'Dòng B', 'Dòng C'], markSeen }
    renderBar()
    expect(document.querySelector('.badge-dot')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(document.querySelectorAll('.bell-panel .bell-pop')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: /Case cluster alert · 3/ }))
    const dlg = await screen.findByRole('dialog', { name: /Case cluster alert · 3/ })
    expect(dlg.textContent).toContain('Dòng A')
    expect(dlg.textContent).toContain('Dòng C')
    fireEvent.click(dlg.querySelector('.modal-close'))
    expect(screen.queryByRole('dialog', { name: /Case cluster alert/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
    fireEvent.click(screen.getByRole('button', { name: /Case cluster alert · 3/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Mark as seen' }))
    expect(markSeen).toHaveBeenCalled()
  })

  it('phân trang ‹ [n] / N ›: nút qua lại và gõ số trang', () => {
    const onChange = vi.fn()
    render(<Pager page={1} total={4} onChange={onChange} />)
    expect(screen.getByText('/ 4')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(onChange).toHaveBeenLastCalledWith(2)
    const input = screen.getByRole('textbox')
    fireEvent.change(input, { target: { value: '9' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onChange).toHaveBeenLastCalledWith(3)
  })
})
