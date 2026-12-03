import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import VitalsFields from '../src/renderer/src/features/clinical/VitalsFields.jsx'

afterEach(cleanup)

describe('VitalsFields: huyết áp một ô "trên / dưới"', () => {
  it('một nhãn Huyết áp, hai ô nhập vẫn ghi vào hai khoá tâm thu / tâm trương', () => {
    const onChange = vi.fn()
    render(<VitalsFields value={{ systolic_bp_mmhg: '120' }} onChange={onChange} />)
    expect(screen.getAllByText('Blood pressure')).toHaveLength(1)
    expect(screen.getByLabelText('Systolic BP').value).toBe('120')
    fireEvent.change(screen.getByLabelText('Diastolic BP'), { target: { value: '80' } })
    expect(onChange).toHaveBeenCalledWith('diastolic_bp_mmhg', '80')
  })

  it('lỗi ở số dưới tô đỏ ô huyết áp', () => {
    const { container } = render(<VitalsFields value={{}} onChange={() => {}} errorKeys={new Set(['diastolic_bp_mmhg'])} />)
    expect(container.querySelector('.bp-field').className).toContain('invalid')
    expect(container.querySelector('#v-diastolic_bp_mmhg').className).toContain('bad')
  })
})
