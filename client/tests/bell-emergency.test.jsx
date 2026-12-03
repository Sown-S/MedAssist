import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

let redFlags = []
vi.mock('../src/renderer/src/api/connectivity', () => ({ useServerVersion: () => null }))
vi.mock('../src/renderer/src/api/queueStore', () => ({
  useQueue: () => ({ redFlags, visits: [], stale: [] }),
  isMine: () => false,
  inRoom: () => false,
  atLabs: () => false,
  isPendingFlag: (r) => r.outcome === 'queued'
}))
vi.mock('../src/renderer/src/api/inventoryStore', () => ({ useInventory: () => ({ drugs: [], batches: [] }), stockOf: () => ({ statuses: [] }) }))
let cluster = null
vi.mock('../src/renderer/src/hooks/useClusterNotice', () => ({ default: () => cluster }))
vi.mock('../src/renderer/src/context/AuthContext', () => ({ useAuth: () => ({ user: { roleKey: 'doctor', name: 'BS' }, logout: vi.fn() }) }))
const { default: TopActions } = await import('../src/renderer/src/layout/TopActions.jsx')

const doctor = { roleKey: 'doctor', name: 'BS. Khoa', roleLabel: 'Doctor' }
const bar = (user = doctor) => (
  <MemoryRouter>
    <div className="top">
      <TopActions user={user} onSignOut={() => {}} />
    </div>
  </MemoryRouter>
)
const panel = () => document.querySelector('.bell-panel')
const rf = (id, name) => ({ id, name, signs: 'Khó thở', at: '2026-12-03T06:54:00Z', outcome: 'queued' })

afterEach(() => {
  cleanup()
  sessionStorage.clear()
  redFlags = []
  cluster = null
})

describe('Chuông tự mở khi có ca cấp cứu', () => {
  it('ca cấp cứu chưa ai mời: chuông tự mở, bấm ra ngoài không đóng, bấm X thì đóng', () => {
    redFlags = [rf('rf1', 'Dương Ngọc Chi')]
    render(bar())
    expect(panel().hidden).toBe(false)
    expect(panel().textContent).toContain('Dương Ngọc Chi')
    fireEvent.mouseDown(document.body)
    expect(panel().hidden).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(panel().hidden).toBe(true)
  })

  it('mỗi ca chỉ tự mở một lần; ca mới thì mở lại', () => {
    redFlags = [rf('rf1', 'Dương Ngọc Chi')]
    const { rerender } = render(bar())
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    rerender(bar())
    expect(panel().hidden).toBe(true)
    redFlags = [rf('rf1', 'Dương Ngọc Chi'), rf('rf2', 'Văn Thị C')]
    rerender(bar())
    expect(panel().hidden).toBe(false)
    expect(panel().textContent).toContain('Văn Thị C')
  })

  it('ca đã tự mở không bật lại khi tải lại trang trong cùng phiên', () => {
    redFlags = [rf('rf1', 'Dương Ngọc Chi')]
    render(bar())
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    cleanup()
    render(bar())
    expect(panel().hidden).toBe(true)
  })

  it('thông báo khác (cụm ca) và vai trò khác không làm chuông tự mở', () => {
    cluster = { count: 3, lines: ['Dòng A'], markSeen: vi.fn() }
    render(bar())
    expect(panel().hidden).toBe(true)
    cleanup()
    redFlags = [rf('rf1', 'Dương Ngọc Chi')]
    render(bar({ roleKey: 'reception', name: 'Lễ tân', roleLabel: 'Reception' }))
    expect(panel().hidden).toBe(true)
  })

  it('mở bằng tay vẫn đóng khi bấm ra ngoài như trước', () => {
    render(bar())
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(panel().hidden).toBe(false)
    fireEvent.mouseDown(document.body)
    expect(panel().hidden).toBe(true)
  })
})
