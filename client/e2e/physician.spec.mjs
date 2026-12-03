// Bác sĩ: mời bệnh nhân kế tiếp (hoặc khám tiếp người đang trong phòng), chọn chẩn đoán và hoàn tất khám không kê thuốc.
import { test, expect, login, nav, apiAs } from './app.mjs'

test('mời bệnh nhân, chẩn đoán và hoàn tất khám', async ({ page }) => {
  await login(page, 'physician')
  await nav(page, 'Khám bệnh & Kê đơn')
  const invite = page.getByRole('button', { name: 'Mời bệnh nhân tiếp theo' }).first()
  // Phòng trống: ngăn kéo hàng chờ mở sẵn nút mời; đang có bệnh nhân: còn nút vuông mở hàng chờ.
  await expect(invite.or(page.locator('.q-fab')).first()).toBeVisible()
  // Chuông tự mở khi dữ liệu mẫu có ca cấp cứu chưa ai mời: bấm X để đóng trước khi thao tác.
  await expect(page.locator('.top .pt-ttl, .queue.open').first()).toBeVisible({ timeout: 20_000 })
  const bellX = page.locator('.bell-x')
  if (await bellX.isVisible().catch(() => false)) await bellX.click()

  // Đã có người trong phòng thì khám tiếp; phòng trống thì ngăn kéo hàng chờ luôn mở để mời người kế.
  const title = page.locator('.top .pt-ttl')
  const startExam = page.getByRole('button', { name: 'Bắt đầu khám' })
  await expect(page.locator('.top .pt-ttl, .queue.open').first()).toBeVisible({ timeout: 20_000 })
  if (!(await title.isVisible())) {
    if (!(await startExam.isVisible().catch(() => false))) await invite.click()
    await expect(startExam).toBeVisible()
    // Server có thể mời người chưa check-in; làm thay lễ tân qua API.
    if (await startExam.isDisabled()) {
      const desk = await apiAs('nurse')
      const called = (await desk.get('/api/v1/queue')).find((v) => v.status === 'Waiting' && v.called_at && v.called_by_name)
      if (called) await desk.patch(`/api/v1/visits/${called.visit_id}/check-in`)
      await desk.dispose()
    }
    await startExam.click({ timeout: 15_000 })
  }
  // Có bệnh nhân thì tên lên thanh trên cùng và ngăn kéo hàng chờ tự thu lại.
  await expect(title).toBeVisible({ timeout: 20_000 })
  await expect(page.locator('.q-fab')).toBeVisible()

  // Bệnh nhân có thể đã là ca cấp cứu vì triệu chứng nên chỉ kiểm thông báo; sinh hiệu nằm sẵn ở khối Khám.
  const save = page.getByRole('button', { name: 'Lưu sinh hiệu' })
  await expect(save).toBeDisabled()
  await page.locator('#v-spo2_pct').fill('88')
  await save.click()
  await expect(page.locator('.toast').filter({ hasText: 'Đã lưu sinh hiệu · Cấp cứu' })).toBeVisible({ timeout: 10_000 })
  await expect(title.locator('h2').getByText('Cấp cứu')).toBeVisible({ timeout: 10_000 })
  await expect(save).toBeDisabled()
  await page.locator('#v-spo2_pct').fill('98')
  await save.click()
  await expect(
    page
      .locator('.toast')
      .filter({ hasText: /^Đã lưu sinh hiệu/ })
      .last()
  ).toBeVisible({ timeout: 10_000 })
  await expect(save).toBeDisabled()

  const icd = page.locator('.icd-picker input').first()
  await icd.fill('B5')
  await page.locator('.icd-opt').first().click()
  await expect(icd).toHaveValue(/ — /)

  await page.getByRole('button', { name: 'Hoàn tất khám', exact: true }).first().click()
  const confirm = page.locator('.modal').getByRole('button', { name: /Xác nhận|Hoàn tất/ })
  if (
    await confirm
      .first()
      .isVisible()
      .catch(() => false)
  )
    await confirm.last().click()
  // Lượt khám rời "Trong phòng tôi" (phòng trống → ngăn kéo hàng chờ mở lại).
  await expect(page.locator('.qa-g').first().locator('.qi')).toHaveCount(0, { timeout: 20_000 })
})
