import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'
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
vi.mock('../src/renderer/src/context/AuthContext', () => ({ useAuth: () => ({ user: { roleKey: 'admin', name: 'Quản trị' }, logout: vi.fn() }) }))
const { default: TopActions } = await import('../src/renderer/src/layout/TopActions.jsx')
const { default: BellPortal } = await import('../src/renderer/src/layout/BellPortal.jsx')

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

  it('popup của màn vào chuông: chuông rung + chấm đỏ, bấm mới hiện, mỗi lần một popup có phân trang', async () => {
    render(
      <MemoryRouter>
        <div className="top">
          <TopActions user={user} onSignOut={() => {}} />
        </div>
        <BellPortal>
          {['A', 'B', 'C'].map((t) => (
            <div key={t} className="bell-pop info">
              Popup {t}
            </div>
          ))}
        </BellPortal>
      </MemoryRouter>
    )
    const bell = screen.getByRole('button', { name: 'Notifications' })
    await waitFor(() => expect(bell.className).toContain('ring'))
    expect(document.querySelector('.badge-dot')).toBeTruthy()
    expect(document.querySelector('.bell-panel').hidden).toBe(true)
    fireEvent.click(bell)
    expect(document.querySelector('.bell-panel').hidden).toBe(false)
    const visible = () => [...document.querySelectorAll('.bell-pop')].filter((n) => !n.hidden).map((n) => n.textContent)
    expect(visible()).toEqual(['Popup A'])
    expect(screen.getByText('/ 3')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(visible()).toEqual(['Popup B'])
    const input = screen.getByRole('textbox', { name: 'Alert' })
    fireEvent.change(input, { target: { value: '3' } })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(visible()).toEqual(['Popup C'])
  })
})
