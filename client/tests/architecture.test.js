// Giữ cấu trúc thư mục đúng hướng phụ thuộc (README §3):
// - Lớp nền (components, lib, domain, hooks, api, stores, theme, context, i18n) không import từ features/ hay layout/.
// - Một khu vực trong features/ chỉ dùng khu vực khác khi được liệt kê ở ALLOWED; phần dùng chung để ở clinical/ hoặc auth/.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, dirname, relative, resolve } from 'node:path'

const SRC = resolve(__dirname, '../src/renderer/src')
const BASE = ['components', 'lib', 'domain', 'hooks', 'api', 'stores', 'theme', 'context', 'i18n']
const SHARED = ['clinical', 'auth']
const ALLOWED = { reception: ['payment', 'prescriptions'], doctor: ['prescriptions'] }

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) files(p, out)
    else if (/\.(js|jsx)$/.test(name)) out.push(p)
  }
  return out
}
const resolveImport = (from, spec) => ['', '.js', '.jsx', '/index.js'].map((e) => resolve(dirname(from), spec) + e).find((p) => existsSync(p) && statSync(p).isFile())
const top = (p) => relative(SRC, p).replace(/\\/g, '/').split('/')

const imports = files(SRC).flatMap((file) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:from|import\()\s*'(\.{1,2}\/[^']+)'/g)]
    .map((m) => resolveImport(file, m[1]))
    .filter(Boolean)
    .map((target) => ({ file: top(file), target: top(target) }))
)
const show = ({ file, target }) => `${file.join('/')} → ${target.join('/')}`

describe('Cấu trúc thư mục', () => {
  it('lớp nền không import từ features/ hay layout/', () => {
    const bad = imports.filter(({ file, target }) => BASE.includes(file[0]) && ['features', 'layout'].includes(target[0]))
    expect(bad.map(show)).toEqual([])
  })

  it('layout/ chỉ dùng features/auth', () => {
    const bad = imports.filter(({ file, target }) => file[0] === 'layout' && target[0] === 'features' && !SHARED.includes(target[1]))
    expect(bad.map(show)).toEqual([])
  })

  it('các khu vực trong features/ không import chéo ngoài danh sách cho phép', () => {
    const bad = imports.filter(({ file, target }) => {
      if (file[0] !== 'features' || target[0] !== 'features' || file[1] === target[1]) return false
      return !SHARED.includes(target[1]) && !(ALLOWED[file[1]] ?? []).includes(target[1])
    })
    expect(bad.map(show)).toEqual([])
  })

  it('components/ để phẳng, không còn thư mục con', () => {
    const dirs = readdirSync(join(SRC, 'components')).filter((n) => statSync(join(SRC, 'components', n)).isDirectory())
    expect(dirs).toEqual([])
  })
})
