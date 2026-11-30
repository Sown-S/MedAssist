// Thành phần giao diện dùng chung (components/): hành vi người dùng thấy được, không phụ thuộc máy chủ.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react'
import '../src/renderer/src/i18n/index.js'
import Button from '../src/renderer/src/components/Button.jsx'
import ConfirmModal from '../src/renderer/src/components/ConfirmModal.jsx'
import DateField from '../src/renderer/src/components/DateField.jsx'
import PeriodPicker from '../src/renderer/src/components/PeriodPicker.jsx'
import Badge from '../src/renderer/src/components/Badge.jsx'
import EmptyState from '../src/renderer/src/components/EmptyState.jsx'
import { Pager, SortTh } from '../src/renderer/src/components/Table.jsx'
import { paginate } from '../src/renderer/src/lib/paginate.js'
import { periodRange } from '../src/renderer/src/lib/period.js'
import { ymd } from '../src/renderer/src/lib/format.js'

afterEach(() => cleanup())

describe('Button', () => {
  it('khoá nút trong lúc chờ, bấm đúp chỉ chạy một lần, xong thì hiện dấu ✓', async () => {
    let finish
    const onClick = vi.fn(() => new Promise((r) => (finish = r)))
    render(<Button onClick={onClick}>Save</Button>)
    const btn = screen.getByRole('button', { name: 'Save' })
    fireEvent.click(btn)
    fireEvent.click(btn)
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('aria-busy')).toBe('true')
    await act(async () => finish())
    expect(btn.disabled).toBe(false)
    expect(btn.className).toContain('is-done')
  })

  it('hàm trả false (không lưu) thì không hiện dấu ✓', async () => {
    render(<Button onClick={async () => false}>Save</Button>)
    const btn = screen.getByRole('button', { name: 'Save' })
    await act(async () => fireEvent.click(btn))
    expect(btn.className).not.toContain('is-done')
  })

  it('loading từ trang cha cũng khoá nút', () => {
    render(
      <Button loading onClick={() => {}}>
        Send
      </Button>
    )
    expect(screen.getByRole('button', { name: 'Send' }).disabled).toBe(true)
  })
})

describe('ConfirmModal', () => {
  it('đóng thì không hiện gì', () => {
    render(<ConfirmModal open={false} message="Remove?" onConfirm={() => {}} onCancel={() => {}} />)
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('nút xác nhận và nút Huỷ gọi đúng hàm; nhãn nút xác nhận đổi được', () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    render(<ConfirmModal open message="Re-assess now?" confirmLabel="Re-assess" onConfirm={onConfirm} onCancel={onCancel} />)
    expect(screen.getByRole('alertdialog').textContent).toContain('Re-assess now?')
    fireEvent.click(screen.getByRole('button', { name: 'Re-assess' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

describe('DateField', () => {
  const input = () => screen.getByPlaceholderText('dd/mm/yyyy')

  it('hiện ngày ISO dạng dd/mm/yyyy', () => {
    render(<DateField value="2026-11-05" onChange={() => {}} />)
    expect(input().value).toBe('05/11/2026')
  })

  it('gõ dd/mm/yyyy rồi Enter → trả ISO', () => {
    const onChange = vi.fn()
    render(<DateField value="" onChange={onChange} />)
    fireEvent.change(input(), { target: { value: '7/3/2025' } })
    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(onChange).toHaveBeenCalledWith('2025-03-07')
  })

  it('ngày không có thật hoặc vượt max → trả lại giá trị cũ, không gọi onChange', () => {
    const onChange = vi.fn()
    render(<DateField value="2026-01-10" max="2026-06-30" onChange={onChange} />)
    fireEvent.change(input(), { target: { value: '31/02/2026' } })
    fireEvent.blur(input())
    expect(input().value).toBe('10/01/2026')
    fireEvent.change(input(), { target: { value: '01/07/2026' } })
    fireEvent.blur(input())
    expect(input().value).toBe('10/01/2026')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('xoá trắng → trả chuỗi rỗng', () => {
    const onChange = vi.fn()
    render(<DateField value="2026-01-10" onChange={onChange} />)
    fireEvent.change(input(), { target: { value: '' } })
    fireEvent.blur(input())
    expect(onChange).toHaveBeenCalledWith('')
  })
})

describe('PeriodPicker', () => {
  it('đánh dấu kỳ đang chọn, bấm kỳ khác gọi onChange', () => {
    const onChange = vi.fn()
    render(<PeriodPicker period="week" date="" onChange={onChange} />)
    expect(screen.getByRole('button', { name: 'This week' }).className).toBe('on')
    fireEvent.click(screen.getByRole('button', { name: 'This month' }))
    expect(onChange).toHaveBeenCalledWith('month', '')
  })

  it('periodRange: hôm nay, cả thời gian, một ngày chọn', () => {
    const today = ymd(new Date())
    expect(periodRange('today')).toEqual([today, today])
    expect(periodRange('all')).toEqual(['0000-00-00', '9999-99-99'])
    expect(periodRange('date', '2026-11-01')).toEqual(['2026-11-01', '2026-11-01'])
    const [from] = periodRange('week')
    expect(new Date(from + 'T00:00:00').getDay()).toBe(1) // tuần bắt đầu từ thứ Hai
  })
})

describe('Bảng: paginate, Pager, SortTh', () => {
  const list = Array.from({ length: 47 }, (_, i) => i + 1)

  it('paginate cắt đúng trang và kẹp trang vượt quá', () => {
    expect(paginate(list, 2, 10)).toMatchObject({ rows: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], page: 2, pages: 5, total: 47, from: 11, to: 20 })
    expect(paginate(list, 99, 10)).toMatchObject({ page: 5, from: 41, to: 47 })
    expect(paginate([], 1, 10)).toMatchObject({ pages: 1, total: 0, from: 0, to: 0 })
  })

  it('Pager: nút trang, ‹ › và ô nhảy tới trang', () => {
    const onPage = vi.fn()
    const p = paginate(
      Array.from({ length: 200 }, (_, i) => i),
      1,
      10
    )
    render(<Pager {...p} onPage={onPage} />)
    expect(screen.getByRole('button', { name: '‹' }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: '›' }))
    expect(onPage).toHaveBeenLastCalledWith(2)
    fireEvent.click(screen.getByRole('button', { name: '20' }))
    expect(onPage).toHaveBeenLastCalledWith(20)
    fireEvent.change(screen.getByLabelText('Page number'), { target: { value: '999' } })
    fireEvent.click(screen.getByRole('button', { name: 'Select' }))
    expect(onPage).toHaveBeenLastCalledWith(20)
  })

  it('Pager: danh sách rỗng thì ẩn', () => {
    const { container } = render(<Pager {...paginate([], 1, 10)} onPage={() => {}} />)
    expect(container.innerHTML).toBe('')
  })

  it('SortTh: bấm lần đầu sắp tăng, bấm lại đổi chiều', () => {
    const onSort = vi.fn()
    const table = (sort) => (
      <table>
        <thead>
          <tr>
            <SortTh k="name" sort={sort} onSort={onSort}>
              Name
            </SortTh>
          </tr>
        </thead>
      </table>
    )
    const { rerender } = render(table({ key: 'qty', dir: 'asc' }))
    fireEvent.click(screen.getByText('Name'))
    expect(onSort).toHaveBeenLastCalledWith({ key: 'name', dir: 'asc' })
    rerender(table({ key: 'name', dir: 'asc' }))
    expect(screen.getByText('Name').closest('th').className).toContain('on')
    fireEvent.click(screen.getByText('Name'))
    expect(onSort).toHaveBeenLastCalledWith({ key: 'name', dir: 'desc' })
  })
})

describe('Badge, EmptyState', () => {
  it('Badge đổi tone thành lớp màu', () => {
    render(<Badge tone="danger">Expired</Badge>)
    expect(screen.getByText('Expired').className).toBe('badge b-danger')
  })

  it('EmptyState hiện tiêu đề, giải thích và nội dung thêm', () => {
    render(
      <EmptyState title="No patients yet" text="Patients appear here after check-in.">
        <button>Add</button>
      </EmptyState>
    )
    expect(screen.getByText('No patients yet')).toBeTruthy()
    expect(screen.getByText('Patients appear here after check-in.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy()
  })
})
