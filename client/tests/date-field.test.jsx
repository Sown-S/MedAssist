import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import DateField from '../src/renderer/src/components/DateField.jsx'

afterEach(cleanup)

describe('DateField: lịch tự vẽ', () => {
  it('mở lịch ở tháng của giá trị, chọn ngày trả về ISO và đóng lịch', () => {
    const onChange = vi.fn()
    render(<DateField value="2026-03-10" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Choose from calendar' }))
    expect(screen.getByRole('button', { name: '10/03/2026' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: '15/03/2026' }))
    expect(onChange).toHaveBeenCalledWith('2026-03-15')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('ngày ngoài min/max bị khoá; chuyển tháng bằng nút', () => {
    render(<DateField value="2026-03-10" min="2026-03-05" max="2026-03-20" onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Choose from calendar' }))
    expect(screen.getByRole('button', { name: '04/03/2026' }).disabled).toBe(true)
    expect(screen.getByRole('button', { name: '21/03/2026' }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Previous month' }))
    expect(screen.getByRole('button', { name: '10/02/2026' }).disabled).toBe(true)
  })

  it('Esc đóng lịch', () => {
    render(<DateField value="" onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Choose from calendar' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
