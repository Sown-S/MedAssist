import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { setLang } from '../src/renderer/src/i18n/index.js'
import AssessmentCard from '../src/renderer/src/features/doctor/AssessmentCard.jsx'
import { missingName } from '../src/renderer/src/api/clinicApi.js'

const pending = [
  { symptom_code: 'vital_signs.spo2_pct', symptom_name: 'spo2_pct' },
  { symptom_code: 'vital_signs.heart_rate_bpm', symptom_name: 'heart_rate_bpm' },
  { symptom_code: 'neuro.co_giat', symptom_name: 'Co giật' },
  { symptom_code: 'resp.tim_tai', symptom_name: 'Tím tái' }
]
const a = { ai_status: 'Ready', alerts: [], candidates: [], complete_now: pending }

afterEach(() => {
  cleanup()
  setLang('en')
})

describe('Dấu hiệu nguy hiểm chưa loại trừ trên thẻ Gợi ý', () => {
  it('thu gọn một dòng có số lượng và sinh hiệu chưa đo; bấm mới xổ danh sách', () => {
    render(<AssessmentCard a={a} decisions={{}} onAccept={() => {}} onDismiss={() => {}} />)
    const head = screen.getByRole('button', { name: /Danger signs not yet ruled out \(4\)/ })
    expect(head.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByText('Not measured: SpO2, Heart rate')).toBeTruthy()
    expect(screen.queryByText('Co giật')).toBeNull()
    fireEvent.click(head)
    expect(document.querySelectorAll('.rf-pending-list li')).toHaveLength(4)
    expect(screen.getByText('Tím tái')).toBeTruthy()
  })

  it('tên sinh hiệu theo ngôn ngữ đang chọn', () => {
    setLang('vi')
    expect(missingName(pending[1])).toBe('Mạch')
    expect(missingName(pending[0])).toBe('SpO2')
  })
})
