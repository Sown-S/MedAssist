// Không biến CSS gõ nhầm, không class thừa, không khai báo bị ghi đè hoàn toàn.
import { describe, it, expect } from 'vitest'
import { scan as vars } from '../scripts/css/vars.mjs'
import { scan as unused } from '../scripts/css/unused.mjs'
import { scan as shadowed } from '../scripts/css/shadowed.mjs'
import { scan as colors } from '../scripts/css/colors.mjs'

describe('CSS', () => {
  it('mọi var(--x) đều có khai báo và không còn token chết', () => {
    expect(vars()).toEqual({ undefined: [], unused: [] })
  })
  it('không luật nào chỉ chứa class không còn dùng (node scripts/css/unused.mjs --remove)', () => {
    expect(unused()).toEqual([])
  })
  it('không khai báo nào bị luật sau cùng selector ghi đè hoàn toàn (node scripts/css/shadowed.mjs --remove)', () => {
    expect(shadowed()).toEqual([])
  })
  // Màu mới phải thành biến trong tokens.css; mức trần chỉ được giảm.
  it('không thêm mã màu viết thẳng ngoài tokens.css', () => {
    expect(colors().length).toBeLessThanOrEqual(67)
  })
})
