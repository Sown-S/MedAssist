import { describe, it, expect, afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { screen, cleanup, waitFor, fireEvent } from '@testing-library/react'
import { renderPage } from './render.jsx'
import Doctor from '../src/renderer/src/features/doctor/Doctor.jsx'
import { syncQueue } from '../src/renderer/src/api/queueStore.js'
import { DOC_A, DOC_B } from './helpers'
import { installFakeServer, resetCalls } from './fakeServer'

// Màn Khám: hàng chờ là ngăn kéo; có bệnh nhân thì thu lại còn tab, phòng trống thì mở sẵn.
beforeAll(() => installFakeServer())
beforeEach(() => {
  resetCalls()
  localStorage.removeItem('medassist_doc_queue_groups')
})
afterEach(() => cleanup())
afterAll(() => vi.unstubAllGlobals())

const queue = () => document.querySelector('.queue')

describe('Màn Khám bệnh: bố cục mới', () => {
  it('có bệnh nhân trong phòng: ngăn kéo hàng chờ thu lại, bấm tab thì mở, Esc thì thu', async () => {
    await syncQueue()
    renderPage(<Doctor />, { user: DOC_A, path: '/doctor?view=consult&visit=v-exam' })
    const handle = await screen.findByRole('button', { name: 'Show the queue' })
    expect(queue().classList.contains('open')).toBe(false)
    // Tên bệnh nhân ở khối tiêu đề (trên thanh trên cùng khi có khung ứng dụng).
    await waitFor(() => expect(document.querySelector('.pt-ttl')?.textContent).toContain('Nguyễn Văn An'))
    fireEvent.click(handle)
    expect(queue().classList.contains('open')).toBe(true)
    expect(screen.queryByRole('button', { name: 'Show the queue' })).toBeNull()
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(queue().classList.contains('open')).toBe(false))
    // Trạng thái nhớ theo máy.
    expect(JSON.parse(localStorage.getItem('medassist_doc_queue_groups'))._drawer).toBe(false)
  })

  it('phiếu khám có đủ khối Khám, Chẩn đoán, cột phụ và khung dưới bốn tab', async () => {
    await syncQueue()
    renderPage(<Doctor />, { user: DOC_A, path: '/doctor?view=consult&visit=v-exam' })
    await screen.findByRole('button', { name: 'Save vitals' })
    expect(document.querySelector('.cg-exam #v-spo2_pct')).toBeTruthy()
    expect(document.querySelector('.cg-dx .ai')).toBeTruthy()
    expect(document.querySelector('.cg-side .reminder')).toBeTruthy()
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent)
    expect(tabs).toEqual(['Medicines', 'Lab tests', 'Advice & plan', 'History'])
    fireEvent.click(screen.getByRole('tab', { name: 'Advice & plan' }))
    expect(document.querySelector('#soap-p')).toBeTruthy()
  })

  it('phòng trống: ngăn kéo hàng chờ mở sẵn, không có nút thu', async () => {
    await syncQueue()
    renderPage(<Doctor />, { user: DOC_B, path: '/doctor?view=consult' })
    await screen.findByText('No patient in your room')
    await waitFor(() => expect(queue().classList.contains('open')).toBe(true))
    expect(screen.queryByRole('button', { name: 'Collapse the queue' })).toBeNull()
  })
})
