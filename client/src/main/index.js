import { app, shell, BrowserWindow, protocol, net, ipcMain, safeStorage, session, dialog } from 'electron'
import { join, normalize, sep } from 'path'
import { pathToFileURL } from 'url'
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs'
import { X509Certificate } from 'crypto'
import { verifyAgainstCAs } from './certPin'
import { profileFromArgs } from './profile'
import { fetchLatestRelease, RELEASES_URL, ALL_RELEASES_URL } from './updateCheck'
import { createLogger, diagnosticsText } from './logger'
import { is } from '@electron-toolkit/utils'
// Icon cửa sổ; bản cài cũng lấy resources/icon.png (buildResources) để sinh .ico/.icns.
import icon from '../../resources/icon.png?asset'

// Dùng app:// thay file:// để Origin là "app://medassist" chứ không phải "null", backend đặt CORS chính xác.
const APP_ORIGIN = 'app://medassist'
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }])

const RENDERER_DIR = join(__dirname, '../renderer')
function serveApp() {
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url)
    const file = normalize(join(RENDERER_DIR, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)))
    // Chặn đọc ra ngoài thư mục giao diện (../../...).
    if (file !== RENDERER_DIR && !file.startsWith(RENDERER_DIR + sep)) return new Response('Not found', { status: 404 })
    return net.fetch(pathToFileURL(file).toString())
  })
}

// Lưu trữ riêng từng máy (userData): token mã hoá ở secure.json, cấu hình ở config.json. Phải đặt trước khi app ready.
const PROFILE = profileFromArgs(process.argv)
if (PROFILE) app.setPath('userData', join(app.getPath('appData'), `${app.getName()}-${PROFILE}`))
const fileOf = (name) => join(app.getPath('userData'), name)
const readJson = (name) => {
  try {
    return existsSync(fileOf(name)) ? JSON.parse(readFileSync(fileOf(name), 'utf8')) : {}
  } catch {
    return {}
  }
}
const writeJson = (name, data) => writeFileSync(fileOf(name), JSON.stringify(data), 'utf8')

// Nhật ký lỗi (userData/logs). Lỗi không bắt được ở main và renderer bị sập cũng ghi vào đây.
const log = createLogger(join(app.getPath('userData'), 'logs'))
process.on('uncaughtException', (e) => log.write('error', e?.message ?? String(e), { stack: e?.stack, source: 'main' }))
process.on('unhandledRejection', (e) => log.write('error', e?.message ?? String(e), { stack: e?.stack, source: 'main' }))
app.on('render-process-gone', (_e, _wc, d) => log.write('error', `Renderer dừng: ${d.reason} (exit ${d.exitCode})`, { source: 'main' }))
app.on('child-process-gone', (_e, d) => d.reason !== 'clean-exit' && log.write('warn', `Tiến trình ${d.type} dừng: ${d.reason}`, { source: 'main' }))

// Máy thiếu keyring: giữ token trong bộ nhớ, không ghi chữ thường xuống đĩa.
const memoryOnly = new Map()

function registerIpc() {
  // Linux không keyring vẫn báo mã hoá được (basic_text, khoá cố định) → coi như không mã hoá được.
  const canEncrypt = async () => (await safeStorage.isAsyncEncryptionAvailable()) && !(process.platform === 'linux' && safeStorage.getSelectedStorageBackend?.() === 'basic_text')
  const save = async (key, value) => {
    const all = readJson('secure.json')
    all[key] = (await safeStorage.encryptStringAsync(String(value))).toString('base64')
    writeJson('secure.json', all)
  }
  ipcMain.handle('secure:get', async (_e, key) => {
    if (!(await canEncrypt())) return memoryOnly.get(key) ?? null
    const v = readJson('secure.json')[key]
    if (!v) return null
    try {
      const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(Buffer.from(v, 'base64'))
      // Khoá của hệ điều hành đã đổi: mã hoá lại bằng khoá mới.
      if (shouldReEncrypt) await save(key, result)
      return result
    } catch {
      return null
    }
  })
  ipcMain.handle('secure:set', async (_e, key, value) => {
    if (!(await canEncrypt())) {
      memoryOnly.set(key, String(value))
      return true
    }
    await save(key, value)
    return true
  })
  ipcMain.handle('secure:remove', (_e, key) => {
    memoryOnly.delete(key)
    const all = readJson('secure.json')
    delete all[key]
    writeJson('secure.json', all)
    return true
  })
  ipcMain.handle('config:get', () => readJson('config.json'))
  ipcMain.handle('config:set', async (_e, patch) => {
    const next = { ...readJson('config.json'), ...patch }
    writeJson('config.json', next)
    // Đổi server: bỏ kết nối cũ (đã bắt tay theo địa chỉ trước) để lần gọi sau kết nối lại, không phải mở lại app.
    if ('serverUrl' in patch) await session.defaultSession.closeAllConnections()
    return next
  })
  // GitHub giới hạn 60 lần/giờ mỗi IP nên mỗi lần mở app chỉ hỏi một lần; lỗi → null, không báo.
  let latestRelease = null
  ipcMain.handle('update:check', () => (latestRelease ??= fetchLatestRelease((url, init) => net.fetch(url, init), app.getVersion())))
  // Không nhận đường dẫn từ renderer: chỉ mở đúng trang Releases của dự án.
  ipcMain.handle('update:open', (_e, which) => shell.openExternal(which === 'all' ? ALL_RELEASES_URL : RELEASES_URL))
  // Renderer ghi lỗi: chỉ nhận chuỗi, logger tự cắt độ dài và che token.
  ipcMain.handle('log:write', (_e, level, message, extra) => log.write(String(level), String(message ?? ''), { stack: extra?.stack, context: extra?.context, source: 'renderer' }))
  // Gộp phiên bản, môi trường và nhật ký thành một file .txt để gửi nhóm.
  ipcMain.handle('log:export', async (e) => {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')
    const { canceled, filePath } = await dialog.showSaveDialog(BrowserWindow.fromWebContents(e.sender), {
      title: 'Lưu thông tin lỗi',
      defaultPath: join(app.getPath('documents'), `medassist-thong-tin-loi-${stamp}.txt`),
      filters: [{ name: 'Văn bản', extensions: ['txt'] }]
    })
    if (canceled || !filePath) return { ok: false, canceled: true }
    const text = diagnosticsText({
      app: app.getVersion(),
      versions: process.versions,
      platform: `${process.platform} ${process.getSystemVersion?.() ?? ''} (${process.arch})`,
      serverUrl: readJson('config.json').serverUrl,
      profile: PROFILE,
      logs: log.read()
    })
    writeFileSync(filePath, text, 'utf8')
    return { ok: true, path: filePath }
  })
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    // Giao diện thiết kế cho màn từ 1024px; hẹp hơn thì thẻ, bảng và thanh bên Admin bị chèn ép.
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // Renderer không chạm Node.js; mọi việc của desktop đi qua preload (window.api).
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // Chỉ mở link https: bằng trình duyệt mặc định, không mở cửa sổ mới trong app
  mainWindow.webContents.setWindowOpenHandler((details) => {
    if (/^https:\/\//i.test(details.url)) shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // Dev tải từ Vite dev server, bản build tải qua app://medassist.
  const appUrl = is.dev && process.env['ELECTRON_RENDERER_URL'] ? process.env['ELECTRON_RENDERER_URL'] : APP_ORIGIN

  // Chỉ cho điều hướng trong app; so cả giao thức + máy + cổng (localhost:5173 không được khớp localhost:51730).
  const appOrigin = originOf(appUrl)
  mainWindow.webContents.on('will-navigate', (e, url) => {
    if (originOf(url) !== appOrigin) e.preventDefault()
  })

  mainWindow.loadURL(appUrl === APP_ORIGIN ? APP_ORIGIN + '/index.html' : appUrl)
}

// URL.origin của giao thức riêng app:// là "null" nên tự ghép giao thức + máy + cổng; địa chỉ không đọc được → null.
function originOf(url) {
  try {
    const u = new URL(url)
    return u.protocol + '//' + u.host
  } catch {
    return null
  }
}

// Từ chối mọi quyền, trừ ghi clipboard (nút sao chép mật khẩu tạm).
function denyPermissions() {
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback) => callback(permission === 'clipboard-sanitized-write'))
}

// Chỉ tin chứng chỉ do CA dự án ký với máy chủ đã cấu hình; dev thiếu CA dùng kiểm tra mặc định, bản cài thiếu CA thì chặn.
const CERT_DIR = app.isPackaged ? join(process.resourcesPath, 'certs') : join(__dirname, '../../certs')
function loadProjectCAs() {
  try {
    return readdirSync(CERT_DIR)
      .filter((f) => /\.(crt|pem)$/i.test(f))
      .map((f) => new X509Certificate(readFileSync(join(CERT_DIR, f))))
      .filter((c) => c.ca)
  } catch {
    return []
  }
}
const PROJECT_CAS = loadProjectCAs()
// Máy mới cài chưa lưu serverUrl: renderer dùng địa chỉ mặc định này, main phải ghim CA cho đúng địa chỉ đó.
const DEFAULT_SERVER_URL = import.meta.env.VITE_API_BASE_URL || 'https://localhost'
const serverHost = () => {
  try {
    return new URL(readJson('config.json').serverUrl || DEFAULT_SERVER_URL).hostname
  } catch {
    return null
  }
}
function pinServerCertificate() {
  session.defaultSession.setCertificateVerifyProc((req, callback) => {
    // Nhận chứng chỉ CA dự án ở mọi địa chỉ để ô Server kiểm được địa chỉ đang gõ trước khi Lưu.
    try {
      if (PROJECT_CAS.length && verifyAgainstCAs(req, PROJECT_CAS)) return callback(0)
    } catch {
      /* rơi xuống nhánh dưới */
    }
    if (req.hostname !== serverHost()) return callback(-3) // máy khác (không phải máy chủ phòng khám): kiểm tra mặc định
    // Máy chủ phòng khám mà không qua CA dự án → chặn ở bản cài (không để Windows tin thay).
    callback(app.isPackaged || PROJECT_CAS.length ? -2 : -3)
  })
}

// Ô chọn ngày hiển thị dd/mm/yyyy (mặc định theo máy có thể là mm/dd/yyyy, dễ đọc nhầm ngày hẹn).
app.commandLine.appendSwitch('lang', 'en-GB')

app.whenReady().then(() => {
  log.write('info', `Mở app ${app.getVersion()}`, { source: 'main' })
  serveApp()
  registerIpc()
  pinServerCertificate()
  denyPermissions()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
