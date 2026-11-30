// Cắt một trang của danh sách; trả thêm số trang, tổng, vị trí từ–đến để hiện ở Pager.
export function paginate(list, page, size) {
  const pages = Math.max(1, Math.ceil(list.length / size))
  const p = Math.min(page, pages)
  return { rows: list.slice((p - 1) * size, p * size), page: p, pages, total: list.length, from: list.length ? (p - 1) * size + 1 : 0, to: Math.min(p * size, list.length) }
}
