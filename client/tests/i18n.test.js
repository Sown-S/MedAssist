import { describe, it, expect, vi } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'fs'
import { join, relative, resolve } from 'path'
import * as espree from 'espree'
import { VI, PATTERNS } from '../src/renderer/src/i18n/vi.js'

// Đọc mã nguồn giao diện để kiểm tra vi.js: mọi chuỗi tiếng Anh hiển thị phải có bản dịch, và vi.js không có khoá trùng.
// Chuỗi được kiểm: chữ JSX, title / placeholder / aria-label, translate('…'), showToast('…') và các thuộc tính hiển thị
// trong mảng / object dữ liệu (label, hint, msg, title, placeholder, text, desc, note — vd danh sách bộ lọc).
const SRC = resolve(__dirname, '../src/renderer/src')
const VI_DIR = join(SRC, 'i18n/vi')

// Cố ý không dịch: tên riêng, mã, phím tắt, đơn vị.
const KEEP = new Set([
  'M',
  'MedAssist',
  'Med',
  'Assist',
  'Gemma SEA-LION 9B',
  'dd/mm/yyyy',
  '09xx xxx xxx',
  '0xx xxx xxx xxx',
  'FT26…',
  'https://192.168.1.10',
  'https://',
  'F1',
  'F2',
  'Ctrl+N',
  'F3',
  'F3 / Ctrl+K',
  'Alt+D',
  'Alt+L',
  'Alt+N',
  'Alt+T',
  'Ctrl+Enter',
  'Ctrl+Shift+Enter',
  'GET /health',
  'J01CA04',
  'KB',
  'd',
  'v',
  '· v',
  'hash',
  '· prev',
  // Ví dụ trong placeholder: tên thuốc, hàm lượng, mã ATC; nhãn mã chuẩn
  'ICD-10',
  'Paracetamol',
  'Panadol',
  '500 mg',
  'N02BE01'
])
// Có dấu tiếng Việt hoặc placeholder “vd: …” = đã viết sẵn bằng tiếng Việt.
const VIETNAMESE = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]|^vd: /i

function sourceFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) name !== 'i18n' && sourceFiles(p, out)
    else if (/\.jsx?$/.test(name)) out.push(p)
  }
  return out
}

const parse = (file) => espree.parse(readFileSync(file, 'utf8'), { ecmaVersion: 2023, sourceType: 'module', ecmaFeatures: { jsx: true }, loc: true })

function walk(node, fn) {
  if (!node || typeof node.type !== 'string') return
  fn(node)
  for (const key in node) {
    if (key === 'loc') continue
    const v = node[key]
    if (Array.isArray(v)) v.forEach((x) => walk(x, fn))
    else if (v && typeof v === 'object') walk(v, fn)
  }
}

const TEXT_PROPS = new Set(['title', 'text', 'placeholder', 'aria-label'])
// Thuộc tính hiển thị trong object dữ liệu: { key: 'near', label: 'Near expiry' }.
const DATA_PROPS = new Set(['label', 'hint', 'msg', 'title', 'placeholder', 'text', 'desc', 'note'])
const propName = (n) => (n.computed ? null : n.key.name ?? n.key.value)
const isString = (n) => n?.type === 'Literal' && typeof n.value === 'string'

function displayStrings(file) {
  const out = []
  walk(parse(file), (n) => {
    if (n.type === 'JSXText') out.push({ text: n.value, line: n.loc.start.line })
    else if (n.type === 'JSXAttribute' && TEXT_PROPS.has(n.name.name) && isString(n.value)) out.push({ text: n.value.value, line: n.loc.start.line })
    else if (n.type === 'CallExpression' && ['translate', 't', 'showToast'].includes(n.callee.name) && isString(n.arguments[0])) out.push({ text: n.arguments[0].value, line: n.loc.start.line })
    else if (n.type === 'Property' && DATA_PROPS.has(propName(n)) && isString(n.value)) out.push({ text: n.value.value, line: n.loc.start.line })
  })
  // Runtime dịch bỏ khoảng trắng đầu / cuối; JSX gộp xuống dòng thành một dấu cách.
  return out.map((x) => ({ ...x, text: x.text.replace(/\s+/g, ' ').trim() }))
}

const translated = (s) => VI[s] !== undefined || PATTERNS.some(([re]) => re.test(s))

describe('Bản dịch tiếng Việt (vi.js)', () => {
  it('mọi chuỗi giao diện tiếng Anh đều có bản dịch', () => {
    const missing = []
    for (const file of sourceFiles(SRC))
      for (const { text, line } of displayStrings(file))
        if (/[A-Za-z]/.test(text) && !KEEP.has(text) && !VIETNAMESE.test(text) && !translated(text))
          missing.push(`${relative(SRC, file).replace(/\\/g, '/')}:${line}  ${text}`)
    expect(missing, 'Thêm bản dịch vào i18n/vi.js (hoặc vào KEEP nếu cố ý không dịch)').toEqual([])
  })

  it('vi.js không có khoá trùng (kể cả giữa các file trong i18n/vi/)', () => {
    const seen = new Map()
    const dup = []
    for (const name of readdirSync(VI_DIR)) {
      walk(parse(join(VI_DIR, name)), (n) => {
        if (n.type !== 'ExportDefaultDeclaration' || n.declaration.type !== 'ObjectExpression') return
        for (const p of n.declaration.properties) {
          const key = p.key.type === 'Literal' ? p.key.value : p.key.name
          const at = `${name}:${p.loc.start.line}`
          if (seen.has(key)) dup.push(`${key} (${seen.get(key)} và ${at})`)
          else seen.set(key, at)
        }
      })
    }
    expect(dup).toEqual([])
  })

  // Bỏ chuỗi ở giao diện thì xoá luôn bản dịch, để vi.js không phình theo các tính năng đã bỏ.
  it('vi.js không có khoá thừa', () => {
    const src = sourceFiles(SRC)
      .map((f) => readFileSync(f, 'utf8'))
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/&amp;/g, '&')
    expect(Object.keys(VI).filter((k) => !src.includes(k))).toEqual([])
  })

  // Khoá là câu tiếng Anh nên một từ chỉ có một bản dịch: từ nhiều nghĩa chỉ dùng ở khu vực của nghĩa đó,
  // nơi khác dùng cụm rõ nghĩa hơn (VD cân nặng là “Body weight”).
  it('từ nhiều nghĩa chỉ dùng đúng khu vực', () => {
    const ONLY_IN = {
      Weight: ['features/admin/ai/', 'features/admin/knowledge/'], // "Trọng số" của luật AI
      Item: ['features/admin/ai/'] // "Đối tượng" được đánh giá
    }
    const wrong = []
    for (const file of sourceFiles(SRC)) {
      const rel = relative(SRC, file).replace(/\\/g, '/')
      for (const { text, line } of displayStrings(file))
        if (ONLY_IN[text] && !ONLY_IN[text].some((dir) => rel.startsWith(dir))) wrong.push(`${rel}:${line}  "${text}" → "${VI[text]}"`)
    }
    expect(wrong, 'Dùng cụm tiếng Anh rõ nghĩa hơn cho ngữ cảnh này').toEqual([])
  })
})

describe('Ngôn ngữ mặc định', () => {
  async function freshLang(saved) {
    delete globalThis.__medassistI18n
    if (saved) localStorage.setItem('medassist_lang', saved)
    else localStorage.removeItem('medassist_lang')
    vi.resetModules()
    const { getLang } = await import('../src/renderer/src/i18n/index.js')
    return getLang()
  }

  it('máy chưa chọn ngôn ngữ mở lên tiếng Việt, đã chọn tiếng Anh thì giữ', async () => {
    try {
      expect(await freshLang(null)).toBe('vi')
      expect(await freshLang('en')).toBe('en')
    } finally {
      localStorage.setItem('medassist_lang', 'en')
      delete globalThis.__medassistI18n
    }
  })
})

describe('Dịch chữ trong component bọc children', () => {
  it('chuỗi nằm trong mảng children lồng (Button + Icon) vẫn được dịch', async () => {
    const { localizeProps, setLang } = await import('../src/renderer/src/i18n/index.js')
    setLang?.('vi')
    const out = localizeProps('button', { children: [false, ['icon', ' See the patient now']] })
    expect(out.children[1][1].trim()).toBe('Mời khám ngay')
  })
})

describe('Chuỗi chưa dịch lúc chạy', () => {
  it('ghi lại câu giao diện chưa có bản dịch, bỏ qua dữ liệu và mã', async () => {
    const { setLang, translate, missingTranslations } = await import('../src/renderer/src/i18n/index.js')
    setLang('vi')
    try {
      expect(translate('Save')).not.toBe('Save')
      translate('Some brand new sentence nobody translated')
      translate('Nguyễn Văn An')
      translate('BN00123')
      const missing = missingTranslations()
      expect(missing).toContain('Some brand new sentence nobody translated')
      expect(missing).not.toContain('Nguyễn Văn An')
      expect(missing).not.toContain('BN00123')
    } finally {
      setLang('en')
    }
  })
})
