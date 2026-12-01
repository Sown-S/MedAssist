import { describe, it, expect } from 'vitest'
import { drugDisplayName } from '../src/renderer/src/domain/drugName'

const n = (trade_name, strength, generic_name = 'X') => drugDisplayName({ trade_name, strength, generic_name })

describe('drugDisplayName', () => {
  it('ghép hàm lượng khi tên chưa có số', () => {
    expect(n('Panadol', '500 mg')).toBe('Panadol 500 mg')
    expect(n('Maalox', '400 mg + 400 mg')).toBe('Maalox 400 mg + 400 mg')
  })
  it('không lặp khi tên đã có số hàm lượng', () => {
    expect(n('Acemuc 200', '200 mg')).toBe('Acemuc 200')
    expect(n('Acarbose 100 mg', '100 mg')).toBe('Acarbose 100 mg')
    expect(n('Amoxicilin + Clavulanic 250/62,5', '250 mg + 62,5 mg/5 ml')).toBe('Amoxicilin + Clavulanic 250/62,5')
    expect(n('Phenoxymethyl penicilin 1.000.000 IU', '1.000.000 IU')).toBe('Phenoxymethyl penicilin 1.000.000 IU')
  })
  it('không nhầm số nằm trong số khác', () => {
    expect(n('Hapacol 250', '25 mg')).toBe('Hapacol 250 25 mg')
    expect(n('Biseptol 480', '400 mg + 80 mg')).toBe('Biseptol 480 400 mg + 80 mg')
  })
  it('thiếu tên thương mại thì dùng hoạt chất', () => {
    expect(drugDisplayName({ generic_name: 'Paracetamol', strength: '500 mg' })).toBe('Paracetamol 500 mg')
    expect(drugDisplayName({ generic_name: 'Paracetamol', trade_name: 'Paracetamol', strength: '' })).toBe('Paracetamol')
  })
})
