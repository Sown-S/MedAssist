// Tên hiển thị của thuốc: tên thương mại (thiếu thì hoạt chất) + hàm lượng.
// Tên thương mại trong danh mục thường đã có số hàm lượng ("Acemuc 200"), nên chỉ ghép khi số chưa có trong tên.
// Bỏ phần "/5 ml" (nồng độ theo thể tích) vì tên thương mại thường không ghi.
const numbersIn = (s) =>
  String(s)
    .replace(/\/[^+]*/g, '')
    .match(/\d+(?:[.,]\d+)*/g) ?? []
const hasNumber = (text, n) => new RegExp(`(^|[^\\d.,])${n.replace(/[.,]/g, '[.,]')}(?![\\d]|[.,]\\d)`).test(text)

export function drugDisplayName(d) {
  const base = d.trade_name && d.trade_name !== d.generic_name ? d.trade_name : d.generic_name
  const strength = d.strength?.trim()
  if (!base || !strength) return [base, strength].filter(Boolean).join(' ')
  const nums = numbersIn(strength)
  const already = nums.length ? nums.every((n) => hasNumber(base, n)) : base.toLowerCase().includes(strength.toLowerCase())
  return already ? base : `${base} ${strength}`
}
