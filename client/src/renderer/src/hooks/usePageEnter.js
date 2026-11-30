import { useLayoutEffect } from 'react'

// Đổi mục bằng ?view= không dựng lại khung trang nên gỡ rồi gắn lại .pg-stage để animation chạy lại.
export default function usePageEnter(deps) {
  useLayoutEffect(() => {
    const view = document.querySelector('.main .content.view')
    if (!view) return
    view.classList.remove('pg-stage')
    void view.offsetWidth // ép trình duyệt tính lại để lần gắn lớp sau được coi là animation mới
    view.classList.add('pg-stage')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}
