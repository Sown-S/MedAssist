// Đếm mã màu viết thẳng trong luật CSS (ngoài styles/tokens.css). Màu mới nên thêm thành biến trong tokens.css rồi dùng var(--…).
//   node scripts/css/colors.mjs   → in danh sách
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const STYLES = resolve(dirname(fileURLToPath(import.meta.url)), '../../src/renderer/src/styles')
const files = (d, out = []) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n)
    if (statSync(p).isDirectory()) files(p, out)
    else if (n.endsWith('.css') && n !== 'tokens.css') out.push(p)
  }
  return out
}
export function scan() {
  const found = []
  for (const f of files(STYLES)) {
    const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '))
    // @property cần giá trị đầu cố định (không dùng var() được) nên bỏ qua.
    const body = css.replace(/@property[^{]*\{[^}]*\}/g, (c) => c.replace(/[^\n]/g, ' '))
    for (const m of body.matchAll(/(?<![\w-])(#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d[^)]*\))/g)) found.push(`${relative(STYLES, f).replace(/\\/g, '/')}  ${m[1]}`)
  }
  return found
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) console.log(scan().join('\n') + `\n${scan().length} mã màu viết thẳng`)
