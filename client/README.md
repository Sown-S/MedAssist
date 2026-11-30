# MedAssist: ứng dụng desktop cho phòng khám ngoại trú

Ứng dụng **Electron + React** (JavaScript, không TypeScript, theo Proposal §10) cho 3 vai trò Lễ tân, Bác sĩ, Quản trị.
Phụ trách: Lê Nhật Anh. Tài liệu dành cho người phát triển; hướng dẫn dùng theo vai trò ở [`docs/huong-dan-su-dung.md`](../docs/huong-dan-su-dung.md).

Ứng dụng luôn nối server: FastAPI + PostgreSQL qua HTTPS, token lưu mã hóa bằng `safeStorage`. Không có chế độ giả lập;
muốn xem giao diện mà không cài máy admin thì bật `deploy/docker-compose.eval.yml` (server kèm dữ liệu mẫu) và chạy `npm run eval`.

Phạm vi theo **Proposal v2.0 §6.2**: không có sổ quỹ / chốt ca, nhà cung cấp & công nợ, kiểm kho / hủy thuốc, hóa đơn bán lẻ,
bàn giao bệnh nhân, giấy nghỉ ốm, tóm tắt bệnh án, phân quyền chỉnh được, đánh giá đơn thuốc (tương tác, liều).

---

## Mục lục

1. [Chạy dự án](#1-chạy-dự-án)
2. [Công nghệ và kiến trúc](#2-công-nghệ-và-kiến-trúc)
3. [Cấu trúc thư mục](#3-cấu-trúc-thư-mục)
4. [Vai trò, điều hướng và các màn hình](#4-vai-trò-điều-hướng-và-các-màn-hình)
5. [Luồng nghiệp vụ chính](#5-luồng-nghiệp-vụ-chính)
6. [Lớp dữ liệu](#6-lớp-dữ-liệu)
7. [Đa ngôn ngữ (i18n)](#7-đa-ngôn-ngữ-i18n)
8. [Quy ước giao diện](#8-quy-ước-giao-diện)
9. [Phân quyền và nhật ký](#9-phân-quyền-và-nhật-ký)
10. [Bảng ghép API](#10-bảng-ghép-api)
11. [Tích hợp module AI](#11-tích-hợp-module-ai)
12. [Kiểm thử](#12-kiểm-thử)
13. [Lưu ý quan trọng và lỗi hay gặp](#13-lưu-ý-quan-trọng-và-lỗi-hay-gặp)
14. [Tình trạng và giới hạn đã biết](#14-tình-trạng-và-giới-hạn-đã-biết)
15. [Vận hành: nhật ký lỗi, cập nhật, quay lại bản trước](#15-vận-hành-nhật-ký-lỗi-cập-nhật-quay-lại-bản-trước)
16. [Quyết định kiến trúc (ADR)](#16-quyết-định-kiến-trúc-adr)

---

## 1. Chạy dự án

Yêu cầu: **Node.js 22.12+** (Vite 8, Vitest 5; CI dùng Node 22). Electron mở cửa sổ thật nên phải chạy trên máy, không chạy trong trình duyệt.

```powershell
cd client
npm install        # lần đầu hơi lâu vì Electron khá nặng
npm run dev        # Vite dev server + cửa sổ Electron, sửa code thấy ngay
```

| Lệnh | Tác dụng |
|---|---|
| `npm run dev` | Chạy dev, có hot reload |
| `npm run lint` | ESLint + Stylelint, cảnh báo cũng tính là lỗi (CI chặn PR) |
| `npm test` | Bộ test trong `tests/` (Vitest, API giả lập bằng `vi.doMock` / `tests/fakeServer.js`, không cần server). `npm run test:watch` chạy lại khi sửa code |
| `npm run e2e` | Build bản eval rồi chạy test đầu cuối Playwright trên Electron thật với **máy chủ thật** (đã seed `scripts/seed_eval.py`, cổng 8000), xem [§12](#12-kiểm-thử). Linux không màn hình: `xvfb-run -a npm run e2e` |
| `npm run e2e:update` | Chụp lại ảnh so sánh (giao diện, mẫu in) khi **cố ý** đổi giao diện; xem kỹ ảnh mới trong diff trước khi commit |
| `npm run build` | Build ra `out/` (main, preload, renderer); dùng để kiểm tra cú pháp trước khi commit |
| `npm start` | Chạy thử bản đã build trong `out/` |
| `npm run build:win` | Build + đóng gói bản cài Windows (NSIS) vào `dist/`, kèm `certs/*.crt`. `:mac`, `:linux` tương tự |
| `npm run eval` | Build theo `.env.eval` (nối `http://127.0.0.1:8000` của `deploy/docker-compose.eval.yml`) rồi mở app: kiểm thử trên một máy, xem [`docs/huong-dan-kiem-thu.md`](../docs/huong-dan-kiem-thu.md) |
| `npm run smoke` | Build bản eval, mở Electron thật và kiểm tra màn khởi động (chưa có server) + màn đăng nhập (server giả trên cổng 8000) vẽ kín cửa sổ, không trắng; ảnh chụp ở `out/smoke/`. Cổng 8000 phải trống (tắt Docker eval trước). Linux không có màn hình: `xvfb-run -a npm run smoke` |
| `npm run dist:eval` | Bản cài kiểm thử cho hệ điều hành đang dùng. Bản Windows + macOS do workflow `.github/workflows/release.yml` build khi merge vào `main` |

**Biến môi trường**: chép `.env.example` thành `.env` (file riêng của máy, không commit), sửa rồi chạy lại `npm run dev`:

| Biến | Ý nghĩa |
|---|---|
| `VITE_API_BASE_URL` | Địa chỉ server **mặc định** khi máy chưa đặt. Mỗi máy đổi được lúc chạy: nút **Máy chủ** ở màn đăng nhập hoặc Cài đặt › Kết nối (lưu ở `userData/config.json`) |
| `VITE_DEV_TOOLS` | `true` = hiện công cụ cho dev (vd giả lập mất mạng ở Tiếp đón). Để trống khi dùng thật |

**Chạy trên máy dev**

1. Chạy backend theo `server/README.md` (API ở `http://127.0.0.1:8000`, worker AI ở terminal thứ hai),
   hoặc bật server kèm dữ liệu mẫu: `docker compose -f deploy/docker-compose.eval.yml --env-file deploy/eval.env up -d`.
2. `client/.env`: `VITE_API_BASE_URL=http://127.0.0.1:8000`.
3. `server/.env` cho phép nguồn của dev server: `CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]`.
4. Đăng nhập bằng tài khoản tạo bằng `scripts.create_user` (`admin`, `bs01`, `yta01`).

**Mở nhiều vai trò trên một máy (test)**: thêm tham số `--profile=<tên>` (chữ, số, gạch ngang) vào shortcut, vd
`"…\MedAssist.exe" --profile=bacsi`. Mỗi hồ sơ có thư mục dữ liệu riêng `%APPDATA%\MedAssist-<tên>` (token, địa chỉ máy chủ,
cài đặt của máy), nên lễ tân, bác sĩ, quản trị đăng nhập song song không đè phiên nhau. Không có tham số thì app dùng thư mục mặc định
như cũ. Xóa thư mục `MedAssist-<tên>` để bỏ một hồ sơ.

**Bản cài cho phòng khám**: `npm run build:win` với file CA trong `certs/` (xem `certs/README.md`).
Bản đóng gói tải giao diện từ `app://medassist`, nên server phải có `CORS_ORIGINS=["app://medassist"]` (mặc định của `deploy/.env.example`)
và chỉ nhận địa chỉ `https://` khi server không phải máy này.

---

## 2. Công nghệ và kiến trúc

| Thành phần | Dùng gì |
|---|---|
| Vỏ desktop | Electron 45 (`src/main`, `src/preload`) |
| Build | electron-vite 6 + Vite 8 + `@vitejs/plugin-react`; đóng gói bằng electron-builder 26 |
| Giao diện | React 18, react-router-dom 7 (**HashRouter**) |
| Font | Be Vietnam Pro (`@fontsource`), IBM Plex Mono cho số — đóng gói cùng app, không tải từ Internet |
| CSS | `global.css` nạp các file trong `styles/` theo thứ tự cascade; component mới dùng CSS Modules (`*.module.css`); không dùng framework CSS |
| Dữ liệu đọc | TanStack Query v5 cho **mọi** dữ liệu đọc từ server (`lib/queryClient.js`, gọi `useQuery(opts, queryClient)` — không cần Provider); hàm ngoài React đọc cache qua `lib/queryStore.js` |
| Kiểm hình dạng | zod: schema sinh từ OpenAPI (`api/schemas.gen.js`), chỉ cảnh báo ở bản dev/eval |
| Form | react-hook-form + zod (`lib/zodForm.js`, `components/Field.jsx`) |
| Đa ngôn ngữ | JSX runtime tự viết (`@i18n`) dịch chuỗi lúc render, xem [§7](#7-đa-ngôn-ngữ-i18n) |
| Test | Vitest + jsdom (unit, hợp đồng API), Playwright `_electron` (e2e, ảnh so sánh, axe-core) |

```
┌─────────────── Electron ────────────────┐
│ main (Node.js)    preload (cầu nối)      │
│ mở cửa sổ,   ◄──► contextBridge  ◄──►    │  renderer = app React (Chromium),
│ in ấn, file...    window.api.xxx()       │  KHÔNG truy cập Node trực tiếp
└──────────────────────────────────────────┘
```

- `src/main/index.js`: cửa sổ 1360×860 (`contextIsolation: true`, `nodeIntegration: false`); bản build tải giao diện qua giao thức riêng
  **`app://medassist`**; lưu token mã hóa bằng `safeStorage` (`userData/secure.json`; máy không có kho khóa của hệ điều hành thì chỉ giữ trong bộ nhớ) và cấu hình riêng máy (`userData/config.json`);
  ép locale `en-GB` để ô ngày hiện `dd/mm/yyyy`; **chỉ tin chứng chỉ CA của dự án** khi nói chuyện với máy chủ đã cấu hình
  (`setCertificateVerifyProc` + `src/main/certPin.js`, Architecture TC03).
- `src/preload/index.js`: `window.api.secureStore` (get/set/remove token), `window.api.config` (địa chỉ server),
  `window.api.updates` (bản mới, trang phát hành), `window.api.log` (nhật ký lỗi, lưu thông tin lỗi — [§15](#15-vận-hành-nhật-ký-lỗi-cập-nhật-quay-lại-bản-trước)).
- **CSP** (`index.html`): `default-src 'self'`, không `'unsafe-inline'` cho script lẫn style. Không thêm thẻ `<style>` / thuộc tính
  `style="…"` trong HTML; phiếu in nạp CSS bằng `CSSStyleSheet` dựng sẵn. Chỉ `npm run dev` mới nới (plugin `dev-inline-scripts`).
- Trang theo vai trò tải lười (`React.lazy` trong `App.jsx`): gói khởi động ~240 KB.
- `src/renderer/`: app React; mọi nghiệp vụ nằm ở đây.

---

## 3. Cấu trúc thư mục

```
client/
├─ electron.vite.config.js   Build 3 phần; alias @renderer, @i18n; JSX runtime dịch; optimizeDeps (xem §13)
├─ package.json              Mục "build" cho electron-builder (appId, productName, extraResources: certs)
├─ vitest.config.mjs, tests/ Test unit, hợp đồng API (tests/contract), mẫu in (tests/__print__) — §12
├─ playwright.config.mjs, e2e/  Test đầu cuối trên Electron + máy chủ thật, ảnh so sánh (e2e/__screenshots__)
├─ stylelint.config.mjs, eslint.config.mjs
├─ scripts/contract/         Chụp fixture, xuất OpenAPI, sinh schema zod
├─ scripts/css/              Kiểm CSS chết / bị ghi đè / biến, dấu vân tay computed style
├─ docs/adr/                 Quyết định kiến trúc (§16)
├─ .env.example
├─ certs/                    Chứng chỉ gốc CÔNG KHAI của CA dự án (*.crt) — KHÔNG đặt *.key ở đây
└─ src/
   ├─ main/index.js, main/certPin.js   Tiến trình chính, kiểm tra chuỗi chứng chỉ máy chủ
   ├─ main/logger.js, main/updateCheck.js   Nhật ký lỗi trên máy, kiểm tra bản mới + ghi chú phát hành (§15)
   ├─ preload/index.js                 contextBridge → window.api
   └─ renderer/src/
      ├─ main.jsx            Khởi động: nạp i18n TRƯỚC, đọc cấu hình server, rồi HashRouter + App
      ├─ App.jsx             Khung app: thanh trên, tab theo vai trò, Routes + RequireRole
      ├─ global.css          Điểm vào CSS: import styles/ theo đúng thứ tự cascade
      ├─ styles/             tokens.css (mọi biến màu / cỡ chữ / bo góc), design/ (kiểu chuẩn từng vùng), app/ (phần riêng của app), utilities.css
      ├─ api/                CHỈ mã gọi server (§6, §10)
      │  ├─ client.js          apiGet / apiPost / apiRequest, ApiError, refresh token, checkHealth
      │  ├─ errors.js          errorMessage, failure, isStaleConflict (409 dữ liệu cũ)
      │  ├─ schemas.gen.js, validate.js   Schema zod sinh từ OpenAPI, checkShape (chỉ cảnh báo)
      │  ├─ serverConfig.js    Địa chỉ server của máy, tokenStore (safeStorage)
      │  ├─ connectivity.js    Hỏi /health ~3 giây một lần; mất kết nối → chỉ đọc
      │  ├─ authApi.js, accountStore.js     Đăng nhập, đổi mật khẩu, tài khoản nhân viên
      │  ├─ clinicApi.js, examApi.js, billingApi.js, emrApi.js   Lượt khám, kết thúc khám, thu tiền, hồ sơ
      │  ├─ knowledgeApi.js, auditApi.js, reportsApi.js          Tri thức, nhật ký, báo cáo
      │  ├─ queueStore.js, roomStore.js, inventoryStore.js, serverDrugs.js   Hàng chờ, phòng khám, kho, thuốc
      │  ├─ serviceApi.js, serviceStore.js, serviceCatalogLive.js   Dịch vụ, xét nghiệm, gói khám, phiếu chỉ định
      │  ├─ prescriptionApi.js, conditionCatalog.js, symptoms.js   Đơn thuốc, bệnh ICD-10, triệu chứng
      │  └─ settingsStore.js   Tham số server (GET / PUT /admin/settings) + cài đặt của máy này
      ├─ stores/             Lưu trên máy: draftStore.js (phiếu khám dở), deviceSettings.js (khổ giấy, bảng gọi)
      ├─ theme/              appTheme.js, sidebarTheme.js, motion.js (giao diện riêng của máy, hiệu ứng)
      ├─ domain/             Nghiệp vụ không gọi server: vitals, patient (ageOf), units, stock, billing, services, ticket
      ├─ lib/                format.js, print.js (in ấn), csv.js, paginate.js, period.js, queryClient.js, zodForm.js, errorReport.js
      ├─ context/            AuthContext (phiên, tự đăng xuất), ToastContext, AdminNavContext
      ├─ hooks/              useApiData (TanStack Query), useAsyncAction, useDelayedFlag, useGlobalKeys, usePageEnter…
      ├─ i18n/               index.js, jsx-runtime.js, vi.js (gộp từ vi/ theo khu vực: common, auth, reception, doctor…)
      ├─ components/         CHỈ thành phần giao diện dùng chung: Button, Modal, ConfirmModal, Icon, DataState,
      │                      Skeleton, DateField, PeriodPicker, Table (Pager, SortTh), StatCard, MiniStat, LineChart, Clip,
      │                      ErrorBoundary, EmptyState, Badge, Field
      ├─ layout/             Khung app: SideNav, TopActions, chuông, NetStatus, BootGate, Cài đặt cá nhân, Trợ giúp
      └─ features/           Mỗi khu vực một thư mục: màn hình + modal + hook riêng của khu vực đó
         ├─ auth/                      Login, đổi mật khẩu, nhập lại mật khẩu, chọn máy chủ, RequireRole
         ├─ clinical/                  Dùng chung tiếp đón + bác sĩ: triệu chứng, sinh hiệu, cảnh báo bệnh nhân, DocumentModal, huỷ chỉ định
         ├─ reception/                 Reception.jsx + Dashboard, QueueView, CallPanel, IntakeModal, WaitingVisitModals,
         │                             SearchModal, RedFlagModal, BillingLiveView, queuePrint.js (phiếu số)
         ├─ payment/                   PaymentModal, cấp phát, dòng hoá đơn, printReceipt.js (biên lai)
         ├─ prescriptions/             Màn Đơn thuốc dùng chung cho lễ tân và bác sĩ
         ├─ doctor/                    Doctor.jsx + DoctorHome, ConsultView, consult/ (form khám, kê đơn, ICD, thuốc), hồ sơ
         ├─ admin/                     Admin.jsx + các trang quản trị; knowledge/, catalogs/, inventory/, settings/, staff/
         └─ reports/                   Báo cáo vận hành (GET /reports/summary)
```

**Quy tắc chia file**

- **Mỗi vai trò = 1 file khung** trong `features/<khu vực>/` (`Reception.jsx`, `Doctor.jsx`, `Admin.jsx`). Màn con chọn bằng **query string** (`?view=queue`).
- **Mọi đọc/ghi dữ liệu đi qua `api/*`**; trang không tự gọi `fetch` hay `localStorage`.
- `components/` chỉ chứa thành phần giao diện không gắn nghiệp vụ; thứ chỉ một khu vực dùng để trong `features/<khu vực>/`, thứ tiếp đón và bác sĩ cùng dùng để ở `features/clinical/`. Lớp nền không import từ `features/`; khu vực chỉ import khu vực khác theo danh sách trong `tests/architecture.test.js`.
- `api/` chỉ chứa mã gọi server; lưu trên máy để ở `stores/`, giao diện ở `theme/`, tiện ích nghiệp vụ ở `domain/`.
- **Định dạng code**: Prettier (`.prettierrc.json`) bắt buộc cho JS / JSX — `npm run lint` (và CI) chạy `format:check`; sửa bằng `npm run format`. CSS không qua Prettier (viết gọn mỗi luật một dòng, Stylelint kiểm).
- Chú thích trong code viết **tiếng Việt**, tối đa một dòng, nói **vì sao** chứ không kể lại code làm gì; không ghi lịch sử phiên bản (đã có git). Chuỗi giao diện viết **tiếng Anh** (được dịch, §7).

---

## 4. Vai trò, điều hướng và các màn hình

3 vai trò cố định: `reception` (Nurse trên server), `doctor` (Physician), `admin` (Admin). Tab theo mảng `TABS` trong `App.jsx`,
route chặn bằng `<RequireRole allow={[...]}>`. Ẩn tab chỉ để dễ dùng; server mới là nơi chặn thật (403).

| Route | Vai trò | Nội dung |
|---|---|---|
| `/reception` | Lễ tân | Tiếp đón, hàng chờ, check-in, bảng gọi, cấp phát & thu tiền, hóa đơn, đơn thuốc |
| `/doctor` | Bác sĩ | Tổng quan, phòng khám, đơn thuốc, tủ thuốc, tra cứu bệnh nhân |
| `/reports` | Quản trị | Báo cáo vận hành |
| `/admin` | Quản trị; Bác sĩ (chỉ **Duyệt tri thức**) | Khu quản trị (menu trái) |

### Lễ tân: `features/reception/Reception.jsx` (`?view=`)

| view | Màn | Chức năng |
|---|---|---|
| `home` | `Dashboard` | Thẻ tổng quan (hóa đơn đã thu, đơn thuốc, hàng chờ, cờ đỏ), thao tác nhanh, bảng gọi, danh sách **chờ cấp phát & thu tiền** |
| `queue` | `QueueView` | Hàng chờ theo 6 trạng thái; nút **Có mặt – check-in**; sửa / hủy lượt đang chờ |
| `invoices` | `BillingLiveView` | Hóa đơn theo ngày |
| `prescriptions` | `BillingLiveView` | Đơn thuốc trong ngày, chờ cấp phát / thu tiền |

Phím tắt: **F2** đăng ký mới, **F3 / Ctrl+K** tra cứu. Mất kết nối → **chỉ đọc**. Đầu trang báo **lượt chưa đóng từ ngày trước** (`StaleVisitsModal`).

### Bác sĩ: `features/doctor/Doctor.jsx` (`?view=` + `&visit=`)

| view | Màn | Chức năng |
|---|---|---|
| `home` | `DoctorHome` | Chờ khám (người đã check-in trước), trong phòng tôi, đơn của tôi |
| `consult` | `ConsultView` | Hàng đợi; **Mời bệnh nhân tiếp theo** (Alt+N); chip triệu chứng lễ tân đã xác nhận; thẻ **Gợi ý tham khảo**; SOAP; ICD-10; kê đơn (Alt+T tìm thuốc); phiếu chỉ định xét nghiệm (Alt+L); chốt đơn (Ctrl+Enter); giấy chuyển tuyến; trả về hàng chờ |
| `prescriptions` | `PrescriptionsLive` | Đơn theo kỳ (`GET /prescriptions`), mặc định lọc theo chính bác sĩ |
| `drugs` | `DrugCabinetView` | Tủ thuốc (chỉ xem): tồn dùng được, hạn gần nhất, giá; **+ Thêm vào đơn** |
| `patients` | `PatientLookup` | Tra cứu bệnh nhân và hồ sơ khám cũ (EMR) |

Bác sĩ gắn với **một phòng khám cố định** (Quản trị › Tài khoản nhân viên); đăng nhập là khám ở phòng đó, bảng gọi hiện *"Mời số X vào phòng Y"*.
Phiếu khám dở lưu xuống máy (`draftStore`, theo ngày). Đăng xuất khi còn bệnh nhân trong phòng / đang đi xét nghiệm thì app nhắc trước.

### Quản trị: `features/admin/Admin.jsx` + `layout/SideNav.jsx`

Trang chủ · **Cấu hình AI / Tri thức** · Phòng khám · **Tồn kho & hạn dùng** ·
Quản lý danh mục · Lịch sử hoạt động · Tài khoản nhân viên · Cài đặt · Lộ trình. Quản trị không xem dữ liệu bệnh nhân và hóa đơn
(doanh thu xem ở Báo cáo).
Thêm trang = thêm component vào `PAGES` trong `Admin.jsx` + thêm mục vào `NAV` trong `AdminSidebar.jsx`.

**Cấu hình AI** là `knowledge/KnowledgeLive`: bản phát hành (soạn, gửi duyệt, duyệt / từ chối), danh mục mục tri thức
(xem phiên bản, soạn nháp, xem mục phụ thuộc, **tắt khẩn cấp**), nguồn, nhật ký AI. Bác sĩ vào tab **Duyệt tri thức** chỉ thấy phần duyệt;
không được duyệt bản mình soạn (Architecture 5.1.10).

---

## 5. Luồng nghiệp vụ chính

### 5.1 Vòng đời một lượt khám (máy trạng thái backend, `queueStore`)

```
 Tiếp đón (IntakeModal) ── POST /visits
        ▼
   Waiting ──check-in──► CheckedIn ──start-exam──► Examining ──confirm / complete-exam──► Prescribed ──thu tiền + cấp phát xong──► Finished
   (sửa được)                ▲  │                       │  ▲                                   │
        │                    │  └── release ◄───────────┘  └── prescription/reopen ◄────────────┘
        └──── cancel ────────┴──────────────────► Cancelled ◄── bỏ về / cờ đỏ chuyển tuyến / hủy khi chưa trả tiền
```

| Trạng thái | Ý nghĩa | Ai đổi |
|---|---|---|
| `Waiting` | Đã tiếp đón, ngồi chờ; chỉ ở đây mới sửa được lời kể, triệu chứng | Lễ tân |
| `CheckedIn` | Tới lượt, **có mặt** — bác sĩ chỉ mời được người ở trạng thái này; vẫn đo lại sinh hiệu được | Lễ tân |
| `Examining` | Bác sĩ đã nhận (bác sĩ khác bị `409 VISIT_TAKEN`). Đi xét nghiệm vẫn là `Examining`, đánh dấu `labOut` | Bác sĩ |
| `Prescribed` | Đã chốt đơn (đã **trừ kho**) hoặc hoàn tất khám không kê đơn; có **hóa đơn chờ thu** | Bác sĩ |
| `Finished` | Đã thu tiền và mọi dòng thuốc đã cấp / bỏ qua | Lễ tân |
| `Cancelled` | Hủy lượt / bỏ về / cờ đỏ chuyển tuyến / bỏ về khi chưa trả tiền (kèm lý do) | Lễ tân, Bác sĩ |

- **Gọi bệnh nhân**: lễ tân check-in người tới lượt → bác sĩ *Mời bệnh nhân tiếp theo* (người đã check-in đứng đầu: Cấp cứu → Ưu tiên → theo số)
  → bảng gọi hiện *"Mời số X vào phòng Y"* → *Đã vào phòng* hoặc *Không có mặt* (release, về cuối nhóm đã check-in).
- **Sang ngày mới**: lượt chưa đóng không tự đóng; lễ tân đóng kèm lý do hoặc thu nốt tiền (`GET /visits/stale`, `POST /visits/stale/cancel`).

### 5.2 Tiếp đón theo HITL (FR12, FR14, Architecture 5.1.2)

1. **Lời kể** (văn bản tự do) → *Đề xuất triệu chứng từ lời kể* (`POST /visits/{id}/symptom-extraction` + polling). Lỗi / quá hạn → tiếp tục bằng danh sách, không chặn.
2. Đề xuất hiện thành **chip chờ xác nhận** (✓ / ✕ / đổi Có–Không / Xác nhận tất cả). **Chip chưa xác nhận không bao giờ vào luật / AI.**
3. **Danh sách triệu chứng ba trạng thái** Có / Không / Chưa rõ (danh mục Active của server, `GET /symptoms`); nguồn ghi `Form | Extracted | Prompt`.
4. **Sinh hiệu 8 khóa** (`domain/vitals.js`): `temperature_c, heart_rate_bpm, respiratory_rate_bpm, systolic_bp_mmhg, diastolic_bp_mmhg, spo2_pct, weight_kg, height_cm`
   — ngoài khoảng nhập → chặn; ngoài cảnh báo mềm → hỏi lại; trẻ < 12 tuổi bắt buộc cân nặng.
5. Lưu: `PUT /visits/{id}/symptoms` rồi `POST /visits/{id}/assessment` — server chạy **Node 1** ngay (cờ đỏ → *Cấp cứu*, mức sàn → *Ưu tiên cao*, còn lại *Thường*)
   và xếp việc AI cho worker. Node 1 không phụ thuộc LLM hay worker.
6. Luật cờ đỏ còn thiếu dữ liệu (`complete_now`) → mục **"Hỏi ngay"** tô vàng để lễ tân hỏi thêm.
7. **Cờ đỏ**: chuyển viện ngay ở quầy, hoặc lưu lên đầu hàng chờ mức Cấp cứu; thẻ gợi ý AI của ca cờ đỏ là `Skipped`.


### 5.3 Chốt đơn → hóa đơn → cấp phát → thu tiền

1. **Bác sĩ chốt đơn**: đồng bộ chẩn đoán → lưu đơn nháp → `POST …/prescription/confirm`. Server trừ kho **FEFO trong một giao dịch**, chỉ dùng lô còn hạn qua hết đợt dùng
   (hạn > hôm nay + max(số ngày dùng, khoảng an toàn hạn dùng)). Thiếu bất kỳ dòng nào → **không trừ gì**, trả `409` kèm từng thuốc thiếu.
   Không kê đơn → `POST …/complete-exam`.
2. **Hóa đơn chờ thu tự tạo**: phí khám + thuốc + phí cận lâm sàng (nhập tay ở quầy). Một lượt chỉ một hóa đơn chưa hủy.
3. **Cấp phát & thu tiền** (`PaymentModal`): *Đã cấp* / *Bỏ qua* (lý do, hoàn kho đúng lô, lập lại hóa đơn) từng dòng hoặc *Cấp hết*;
   thêm dòng dịch vụ / xét nghiệm; thu tiền mặt hoặc chuyển khoản. Thu xong và cấp xong → `Finished`.
4. **Mở lại đơn**: chỉ khi chưa thu tiền và chưa cấp dòng nào → hoàn kho, hủy hóa đơn chờ thu, lượt về `Examining`.

Không có giảm giá, BHYT, làm tròn. **Hóa đơn đã thu là trạng thái cuối** trên server.

### 5.4 Chỉ định xét nghiệm (làm thủ công)

Bác sĩ *Chỉ định xét nghiệm* → `LabOrderModal` (danh mục, gói từ server) → `POST visits/{id}/service-orders` và in phiếu; lượt vẫn `Examining`, server đánh dấu đi xét nghiệm (`lab_out_at`).
Bệnh nhân cầm kết quả giấy về → bác sĩ của lượt bấm *Khám tiếp* (`PATCH …/lab-return`) và nhập kết quả. Phí xét nghiệm tự vào hóa đơn từ phiếu chỉ định (ERD v2.1).

### 5.5 Kê đơn: KHÔNG đánh giá đơn (Proposal FR03)

Màn kê đơn chỉ có **khung nhắc chỉ đọc** (dị ứng, bệnh nền, mang thai) kèm câu *"hệ thống không kiểm tra tương tác thuốc"*.
Chốt đơn chỉ chặn khi thiếu chẩn đoán, số lượng + cách dùng, cân nặng trẻ < 12 tuổi, sinh hiệu sai, hoặc thiếu thuốc dùng được.

---

## 6. Lớp dữ liệu

Các file `*Api.js` gọi FastAPI và đổi dữ liệu server sang đúng hình dạng màn hình dùng. **Mọi dữ liệu đọc từ server đi qua cache
TanStack Query** — `*Store.js` chỉ là lớp bọc quanh cache đó (vd `queueStore` tải `GET /queue` 3 giây một lần bằng `refetchInterval`).
Mời bệnh nhân, đi xét nghiệm, chuyển tuyến đều qua server (ERD v2.0), mọi máy thấy như nhau. Dữ liệu nghiệp vụ không lưu trên máy.
Ngoại lệ có chủ ý: `settingsStore` (cài đặt cần có ngay lúc khởi động, kể cả khi chưa kết nối, nên lưu kèm trên máy) và
`connectivity.js` / `BootGate` (kiểm tra kết nối, không phải dữ liệu).

**`client.js`**

- Gửi `Authorization: Bearer …`; gặp `401` thì `POST /api/v1/auth/refresh` một lần rồi gọi lại; refresh cũng `401` → về màn đăng nhập.
  Sai mật khẩu ở `/auth/login` cũng là `401` nhưng không bị hiểu là hết phiên.
- `403 PASSWORD_CHANGE_REQUIRED` → về màn đổi mật khẩu.
- Lỗi thành `ApiError { status, code, details, requestId }` theo định dạng `{error: {code, message, details, request_id}}`;
  tô đỏ ô theo `details[].field`; lỗi 500 hiện `request_id`.
- `connectivity.js` hỏi `/health` ~3 giây một lần; không trả lời → banner, khóa mọi thao tác ghi; có lại thì tự mở.

**Đọc dữ liệu bằng TanStack Query** (`lib/queryClient.js`):
- Trong component: `useServerQuery(key, fn, { poll, keep })` hoặc `useApiData(path)` (`hooks/useApiData.js`) trả `{ data, loading, error, reload }`;
  ô tìm kiếm dùng thêm `useDebounced`. Không tự viết `useEffect` + `useState` để tải dữ liệu.
- Dữ liệu dùng chung cả app (hàng chờ, kho, danh mục, triệu chứng): hook của store gọi `useQuery`; hàm nghiệp vụ ngoài React đọc
  đồng bộ bằng `queryClient.getQueryData` (`lib/queryStore.js`: `watch`, `memoRead`, `keepForSession` giữ dữ liệu suốt phiên).
- Sau một thao tác ghi: `reload()` / `fetchQuery` / `invalidateQueries` khoá tương ứng. Thao tác do người dùng bấm (lưu, gọi khám…)
  vẫn gọi hàm API trực tiếp.
- Test xoá cache sau mỗi test, trừ dữ liệu giữ suốt phiên (`tests/setup.js`).

**Lỗi** (`api/errors.js`): `errorMessage(e)` cho câu hiển thị; `failure(e, { resync })` cho kết quả `{ ok: false, error, stale }` của
hàm ghi — `409` do người khác vừa đổi trạng thái (VISIT_TAKEN, chuyển trạng thái…) thì đồng bộ lại danh sách và báo
"Người khác vừa cập nhật…". Khối lỗi tải dữ liệu dùng `<ErrorBlock message onRetry>`.

**Hợp đồng API**: `tests/contract/openapi.json` là ảnh chụp OpenAPI của server (CI phía server kiểm khớp); fixture là response
thật (`scripts/contract/capture_fixtures.py`). Server đổi schema → chạy lại `python client/scripts/contract/export_openapi.py`
(trong `server/`) và `node scripts/contract/gen_zod.mjs` để sinh lại `api/schemas.gen.js`.

**Khuôn mẫu một store**

```js
const KEY = ['x']
keepForSession('x')                                                     // dữ liệu dùng chung, giữ suốt phiên
const fetchX = () => apiGet('/api/v1/x')
export const getX = () => queryClient.getQueryData(KEY) ?? []           // đọc ngoài React
export const useX = () => useQuery({ queryKey: KEY, queryFn: fetchX }, queryClient).data ?? []   // đọc trong React
export const syncX = () => queryClient.fetchQuery({ queryKey: KEY, queryFn: fetchX, staleTime: 0 })
export const doSomething = (id) => apiRequest(`/api/v1/x/${id}`, 'PATCH', {…}).then(syncX, (e) => failure(e, { resync: syncX }))
```

- Hàm ghi trả `{ ok, error }` khi có thể thất bại; `error` là câu tiếng Việt của server hoặc chuỗi **tiếng Anh** của client (dịch khi hiển thị).
- Nhật ký hoạt động do server ghi (`audit_log`); client không ghi nhật ký riêng.
- Không xóa bản ghi nghiệp vụ: hóa đơn, phiếu và danh mục được "hủy" hoặc "ngừng dùng" kèm lý do.
- Ngày tính theo **giờ máy** (`ymd`, `todayISO`), không theo UTC.

**Khóa lưu trên máy**

| Khóa | Ghi chú |
|---|---|
| `medassist_settings_v1` | Bản sao tham số server và cài đặt in ấn của máy |
| `medassist_client_config_v1` | Bản đệm `GET /auth/client-config` (thông tin phòng khám, logo / tiêu đề / chân trang phiếu in, phút tự đăng xuất) để in và tự đăng xuất khi mất kết nối |
| `medassist_consult_drafts_v1` | Phiếu khám dở của bác sĩ, chỉ giữ trong ngày |
| `medassist_device_v1` | Cài đặt riêng máy: khổ giấy (tab In ấn › Riêng máy này), bảng gọi bệnh nhân |
| `medassist_lang` | `en` / `vi` |
| `userData/secure.json` | Token access / refresh, mã hóa `safeStorage`, không ở `localStorage` |
| `userData/config.json` | Địa chỉ server của máy |

Đổi cấu trúc dữ liệu thì **tăng hậu tố `_vN`** để bản cũ trong máy người dùng được tạo lại thay vì đọc sai cấu trúc.

---

## 7. Đa ngôn ngữ (i18n)

**Nguyên tắc:** viết chuỗi giao diện bằng **tiếng Anh** ngay trong JSX. Khi người dùng chọn tiếng Việt, chuỗi được **tự dịch lúc tạo phần tử**, trang **không phải gọi `t()`** ở từng chỗ.

Cơ chế:

1. `electron.vite.config.js` khai báo `react({ jsxImportSource: '@i18n' })`. Mọi JSX đi qua `i18n/jsx-runtime.js`.
2. Runtime gọi `localizeProps()`. Hàm này dịch **chuỗi con trực tiếp** của thẻ HTML và các thuộc tính `placeholder`, `title`, `aria-label`, `defaultValue` (cùng `value` của ô `readOnly`).
3. Bảng dịch: `i18n/vi.js` gộp các file theo khu vực trong `i18n/vi/` (`common`, `auth`, `clinical`, `reception`, `payment`,
   `doctor`, `admin`, `reports`):
   - `VI`: khoá = **đúng chuỗi tiếng Anh** (đã bỏ khoảng trắng 2 đầu). Khoá chỉ dùng ở một khu vực để ở file khu vực đó.
   - `PATTERNS`: chuỗi có biến, viết dạng `[/^Waited (\d+) min$/, 'Đã chờ $1 phút']`.
4. Đổi ngôn ngữ thì đổi `key` của Shell, toàn bộ giao diện dựng lại mà vẫn giữ phiên đăng nhập.
5. Mặc định **tiếng Việt**; tiếng Anh là tùy chọn, lưu riêng từng máy (`localStorage` khoá `medassist_lang`). Test chọn sẵn tiếng Anh trong `tests/setup.js`.

**Những chỗ KHÔNG tự dịch, phải gọi `translate()` thủ công:**

- Chuỗi ghép bằng template literal: `` `${n} ${translate('paid')}` ``.
- Chuỗi truyền vào **component** (không phải thẻ HTML) rồi được render như chuỗi con của component đó, ví dụ `NavLink`. Cách xử lý: bọc chuỗi trong `<span>`.
- Nội dung in (`printHtml`), `document.title`, `window.confirm`, giá trị `value` của ô đang sửa.

**Thêm chuỗi mới:** viết tiếng Anh trong JSX, rồi thêm khoá vào file khu vực tương ứng trong `i18n/vi/`.

**Kiểm tra bản dịch** (`tests/i18n.test.js`, chạy trong `npm test` và CI):
- mọi chuỗi giao diện tiếng Anh trong mã nguồn có bản dịch: chữ JSX, `title` / `placeholder` / `aria-label`, `translate('…')`,
  `showToast('…')` và thuộc tính hiển thị trong mảng / object dữ liệu (`label`, `hint`, `msg`, `title`, `text`, `desc`, `note`…);
- không khoá trùng giữa các file, không khoá thừa.
- Chuỗi ghép động test tĩnh không thấy được: khi chạy dev, chuỗi tiếng Anh chưa dịch hiện cảnh báo `[i18n] Chưa có bản dịch` trên
  console (DevTools); `missingTranslations()` trong `i18n/index.js` trả cả danh sách.

---

## 8. Quy ước giao diện

- **Design tokens** (màu, bo góc, bóng, cỡ chữ) đặt ở `styles/tokens.css` (một file cho mọi chế độ sáng / tối và màu phòng khám); giao diện tối ghi đè ở `[data-theme="dark"]`. Dùng biến (`var(--surface)`, `var(--ink)`, `var(--primary)`, `var(--danger)`…) thay vì mã màu viết cứng để cả hai giao diện sáng / tối đều đúng.
- **Lớp CSS dùng lại**: `card`, `card-title` (+ `.cnt`), `btn btn-primary|btn-ghost|btn-sm`, `icon-btn sm|danger`, `badge ok|warn|low|muted|info`, `dt` (bảng), `field`, `form-grid cols-2|cols-4`, `itabs/itab`, `ai-seg` (nút phân đoạn), `cash-filters` (thanh lọc), `empty-state`, `warn-banner danger|caution`, `dash-cards/dash-card`, `dash-actions`, `rev-cards`, `inv-stats`, `status-row`, `meter`, `drug-grid`.
- **Component dùng chung** (`components/`): `EmptyState` (ô không có dữ liệu), `Badge tone=` (nhãn trạng thái),
  `Field` (nhãn + gợi ý + lỗi, tự nối `aria-invalid` / `aria-describedby`).
- **Form mới**: `useZodForm(schema)` + `<Field error={errors.x}>` (mẫu: `ChangePasswordModal`); thông báo lỗi trong schema viết tiếng Anh, tự dịch.
- **Icon**: `<Icon name="…" />` (SVG theo `currentColor`). **Không dùng emoji.**
- **Modal**: dùng `Modal` + `ModalHeader`; xác nhận thì dùng `ConfirmModal`; thao tác nhạy cảm thì dùng `ReauthModal` (nhập lại mật khẩu). Không dùng `alert/confirm` của trình duyệt.
  Modal tự lo focus (vào trong khi mở, Tab đi vòng trong hộp, trả focus khi đóng) và **Esc** = nút X của hộp trên cùng.
- **Bàn phím**: nút Lưu của form có `data-shortcut="save"` (Ctrl+S), nút Thêm của trang có `data-shortcut="new"` (Ctrl+N);
  trong bảng ↑ ↓ đi giữa các dòng. Phím tắt mới thì ghi vào Trợ giúp (`HelpModal.jsx`).
- **Tiếp cận (WCAG AA)**: ô nhập / ô chọn không có `<label>` thì đặt `aria-label`; bảng cuộn (`.tbl-wrap`) có `tabIndex={0}`;
  chữ trên nền màu đạt 4.5:1 (`e2e/a11y.spec.mjs` chạy axe-core trên các trang chính, sáng và tối).
- **Thông báo**: `const { showToast } = useToast()`.
- **Tiền**: `toLocaleString('vi-VN') + 'đ'` (`fmt` trong `reception/shared.js`, `money` trong `lib/format.js`). **Ngày** hiện `dd/mm/yyyy`, **giờ** 24h.
- **In ấn**: `printHtml(title, bodyHtml, docKind)` trong `lib/print.js` (dựng trang bằng `buildPrintDocument`, in qua iframe ẩn), khổ giấy lấy theo **Cài đặt › In ấn** cho từng loại chứng từ (`prescription`, `labOrder`, `invoice`, `other`). Luôn `esc()` dữ liệu người dùng.
  Đổi mẫu in thì cập nhật `tests/__print__/*.html` (`npx vitest run tests/print-templates.test.js -u`) và ảnh so sánh (`npm run e2e:update`).
- **Dropdown tìm kiếm**: dùng `onMouseDown` cho lựa chọn (chạy trước `onBlur` của ô nhập).
- **CSS mới** viết vào file phù hợp trong `styles/design/` (kiểu chuẩn) hoặc `styles/app/`; màu mới thêm thành biến trong `styles/tokens.css` rồi dùng `var(--…)`, không viết mã màu trong luật. Thứ tự import trong `global.css` là thứ tự cascade, không đổi.
  `tests/css.test.js` chặn mã màu viết thẳng ngoài `tokens.css`, biến CSS gõ nhầm / bỏ quên, luật có class không còn dùng và khai báo bị ghi đè hoàn toàn (sửa bằng `node scripts/css/unused.mjs --remove`, `shadowed.mjs --remove`).
  Dọn / gộp CSS mà muốn chắc không đổi giao diện: chạy `scripts/css/fingerprint.spec.mjs` trước và sau rồi so bằng `fpdiff.mjs`.
- **Style inline** (`style={{...}}`) chỉ dùng cho giá trị theo dữ liệu (độ rộng %, toạ độ, màu theo trạng thái); khoảng cách / cỡ cố định dùng lớp trong `styles/utilities.css` (`mt-14`, `w-160`, `text-danger`…).
- **Định dạng** tiền, số, ngày giờ dùng hàm trong `lib/format.js` (`money`, `fmtNum`, `fmtDateTime`, `hhmm`…), không tự gọi `toLocaleString`.
- Màn hình hẹp: các lưới có `@media (max-width:1100px)` để chuyển còn 1–2 cột.

---

## 9. Phân quyền và nhật ký

- **Quyền cố định theo 3 vai trò**: tab và route chọn theo `user.roleKey` (`App.jsx`, `RequireRole`).
- **Quyền tối thiểu**: Quản trị **không xem dữ liệu bệnh nhân**, không khám, không kê đơn; Lễ tân quản lý kho cùng Quản trị; Bác sĩ chỉ xem kho.
- Ẩn nút chỉ để dễ dùng; server kiểm tra vai trò ở từng endpoint (`require_roles`, trả 403).
- **Nhật ký**: mọi thao tác ghi và mọi lần xem dữ liệu bệnh nhân do server ghi (`audit_log`, chỉ ghi thêm);
  màn Lịch sử hoạt động đọc `GET /admin/audit-logs`. Client không ghi nhật ký riêng.

## 10. Bảng ghép API

Tiền tố `/api/v1`. Danh sách đầy đủ và quyền: `server/README.md` mục 9, hoặc Swagger `/docs` của máy dev.

| File client | Endpoint |
|---|---|
| `authApi.js`, `accountStore.js` | `auth/login`, `auth/refresh`, `auth/logout`, `auth/change-password`, `auth/me`, `auth/password-policy`; `admin/users…` (tạo, sửa, đặt lại mật khẩu, mở khóa) |
| `clinicApi.js` | `patients` (tìm, tạo, sửa), `patients/lookup`; `visits` (tạo, sửa, `check-in`, `start-exam`, `release`, `cancel`); `queue`; `symptoms`, `visits/{id}/symptoms`; `visits/{id}/symptom-extraction`; `visits/{id}/assessment` |
| `queueStore.js` | `GET queue` (polling ~3 s); `visits/stale`, `visits/stale/cancel` |
| `examApi.js` | `visits/{id}/diagnoses`, `diagnoses/{id}`, `…/retract`; `visits/{id}/prescription` (PUT nháp), `…/confirm`, `…/reopen`; `visits/{id}/complete-exam` |
| `billingApi.js` | `billing/awaiting`, `billing/invoices`; `visits/{id}/invoice` (xem, sửa phí), `…/print`, `…/pay`; `prescription-items/{id}/dispense`, `visits/{id}/dispense-all` |
| `emrApi.js` | `patients/{id}/history`, `visits/{id}/record` |
| `serverDrugs.js`, `inventoryStore.js` | `drugs`, `drugs/{id}`; `inventory/stock`; `inventory/batches`, `…/{id}/movements` |
| `roomStore.js` | `rooms`, `admin/rooms`, `admin/rooms/{id}` |
| `settingsStore.js` | `admin/settings`, `admin/settings/{key}` |
| `auditApi.js` | `admin/audit-logs`, `admin/audit-logs/export` (xlsx / csv, đọc dạng blob) |
| `reportsApi.js` | `reports/summary?date_from&date_to` (số thô, client tự định dạng), `admin/ai-logs` |
| `knowledgeApi.js` | `admin/knowledge/releases…` (tạo, gửi duyệt, duyệt, từ chối), `…/sources`, `…/{loại}`, `…/{loại}/{mã}/versions`, `…/draft`, `…/dependents`, `…/deactivate` |
| `client.checkHealth` | `GET /health` → `{ status, database: {ok, detail}, ai: {ok, detail}, version }` (AI lỗi vẫn 200, chỉ CSDL lỗi mới 503) |

Không cần API riêng cho ca cờ đỏ: lấy từ `is_red_flag`, `red_flag_reason` trong `GET /queue`.
Chức năng chỉ desktop làm được (máy in, file): viết ở `src/main` → expose qua `src/preload` (`window.api.xxx`) → gọi từ renderer.

## 11. Tích hợp module AI

Module AI chạy **trong backend**: Node 1 tất định chạy ngay khi xếp hàng; Node 2–4 (truy xuất, LLM xếp hạng + giải thích, kiểm tra đầu ra)
chạy nền trong `worker`. **Client không gọi thẳng Ollama** (runtime không có xác thực, chỉ container `worker` gọi được; QA03, TC05).

| Điểm tích hợp | File client | API |
|---|---|---|
| Trích xuất triệu chứng từ lời kể | `features/clinical/SymptomPanel.jsx`, `features/reception/IntakeModal.jsx` | `POST` + polling `GET visits/{id}/symptom-extraction`; trả `suggestions[{symptom_code, symptom_name, status}]`, luôn `requires_confirmation` |
| Node 1: cờ đỏ, mức sàn, "Hỏi ngay" | `IntakeModal.jsx`, `queueStore.js` | Kết quả của `POST visits/{id}/assessment`: `priority`, `is_red_flag`, `alerts`, `complete_now` |
| Gợi ý chẩn đoán | `features/doctor/AssessmentCard.jsx` | Polling `GET visits/{id}/assessment` tới khi khác `Pending` |
| Quyết định của bác sĩ | `ConsultView.jsx` | Gửi `assessment_id` kèm `POST visits/{id}/diagnoses` |
| Quản trị tri thức | `features/admin/knowledge/` | `knowledgeApi.js` |
| Trạng thái AI | `admin/settings/ConnectionTab.jsx`, `admin/DashboardPage.jsx` | `GET /health` |

Thẻ **Gợi ý tham khảo** theo `ai_status`: `Pending` (đang phân tích), `Ready` (`mode` `Full`: có lý do của LLM), `Degraded` (`RuleOnly`: chỉ xếp hạng theo luật),
`Skipped` (cờ đỏ, không gợi ý). Tối đa 3 ứng viên, mỗi ứng viên có bằng chứng ủng hộ / phản bác / còn thiếu, kèm phiên bản tri thức và mô hình.

## 12. Kiểm thử

**Unit** — `npm test` chạy bộ test trong `tests/` (Vitest + jsdom, không cần server). API được giả lập: các test `*-live` thay
`clinicApi` / `examApi` bằng "server" nhỏ trong bộ nhớ làm đúng luật backend (`vi.doMock`); test giao diện thay `fetch` bằng `tests/fakeServer.js`.

| File | Nội dung |
|---|---|
| `desk-live.test.js` | Quầy và phòng khám: check-in, huỷ lượt, lượt ngày cũ, trả về hàng chờ, thu hồi đơn |
| `invite-referral-live.test.js` | Mời bệnh nhân, chuyển tuyến, ca cờ đỏ |
| `labs-live.test.js`, `service-orders.test.js` | Đi xét nghiệm, phiếu chỉ định, danh mục dịch vụ / xét nghiệm / gói khám |
| `mappers.test.js`, `vitals.test.js` | Đổi dữ liệu server ↔ màn hình, sinh hiệu |
| `contract/contract.test.js` | Response thật khớp OpenAPI; mapper chỉ đọc trường có trong schema; `schemas.gen.js` khớp OpenAPI |
| `data-layer.test.jsx`, `validate.test.js` | Hook TanStack Query, xử lý lỗi / 409 dữ liệu cũ, cảnh báo lệch hợp đồng |
| `forms.test.jsx` | `Field`, `useZodForm`, schema đổi mật khẩu |
| `print-templates.test.js` | 4 mẫu in với dữ liệu cố định → `tests/__print__/*.html` |
| `css.test.js` | CSS gọn (biến, luật chết, khai báo bị ghi đè) |
| `logger.test.js`, `update-check.test.js` | Nhật ký lỗi (xoay vòng, che token), kiểm tra bản mới, ghi chú phát hành |
| `ui-screens.test.jsx`, `ui-error-boundary.test.jsx` | Mọi màn chính của 3 vai trò dựng được; lưới bắt lỗi giao diện (cả trang và từng phần) |
| `i18n.test.js`, `profile.test.js` | Mọi chuỗi giao diện có bản dịch; tham số `--profile` |

**Đầu cuối** — `npm run e2e` (Playwright `_electron`, `e2e/`): mở bản eval thật, nói chuyện với server thật đã seed.

| File | Nội dung |
|---|---|
| `roles`, `reception`, `physician`, `billing`, `admin` | Đăng nhập theo vai trò, tiếp đón cấp số, mời – khám – hoàn tất, cấp phát – thu tiền, quản trị |
| `keyboard`, `forms` | Phím tắt, ↑↓ trong bảng, Esc / focus hộp thoại; kiểm dữ liệu form ngay tại ô |
| `visual`, `print` | Ảnh so sánh 3 kiểu giao diện và 4 mẫu in (`e2e/__screenshots__/`) |
| `a11y`, `perf`, `csp` | axe-core 0 vi phạm WCAG AA (sáng / tối); không long task > 300 ms, DOM < 3000; không vi phạm CSP |
| `diagnostics` | Nhật ký lỗi, Lưu thông tin lỗi, thông báo vừa cập nhật |

Bản eval còn cảnh báo khi response lệch hợp đồng (zod); e2e coi cảnh báo đó là lỗi.

**CI** (`.github/workflows/ci.yml`): job *Client* chạy `npm run lint`, `npm test`, `npm audit` (phụ thuộc chạy thật, mức high)
và `npm run smoke`; job *Client e2e* dựng PostgreSQL + server + worker, seed dữ liệu kiểm thử rồi chạy `npm run e2e` (lỗi thì tải ảnh /
báo cáo ở mục Artifacts). Job server kiểm OpenAPI còn khớp `client/tests/contract/openapi.json`.

## 13. Lưu ý quan trọng và lỗi hay gặp

1. **Chuỗi mới thêm vào `vi.js` mà giao diện vẫn hiện tiếng Anh khi chạy dev**: Electron cache bản runtime dịch mà Vite đóng gói sẵn.
   Đã xử lý bằng `optimizeDeps.exclude: ['@i18n/jsx-runtime', '@i18n/jsx-dev-runtime']` trong `electron.vite.config.js`; **không xóa cấu hình này**.
   Nếu vẫn gặp: tắt app, xóa `node_modules/.vite`, chạy lại; nếu cần xóa thêm thư mục `Cache` trong `%APPDATA%/medassist-app`.
2. **HashRouter là bắt buộc**: bản build chạy từ `app://medassist`, không có server phục vụ `/doctor`.
3. **`main.jsx` phải import `./i18n` đầu tiên**, trước mọi component.
4. **Không lưu chuỗi đã dịch vào dữ liệu**: lưu chuỗi tiếng Anh / mã, dịch lúc hiển thị.
5. **Ngày theo giờ máy**: so sánh bằng chuỗi `YYYY-MM-DD` từ `ymd()` / `todayISO()`, không dùng `toISOString().slice(0,10)` (lệch UTC+7).
6. **Kho trừ một lần, lúc bác sĩ chốt đơn.** "Đã cấp" ở quầy không trừ lần nữa; mọi lần hoàn kho về **đúng lô đã trừ**.
7. **Bác sĩ của lượt khám** lưu cả họ tên (hiển thị) và id; "Của tôi" so theo id.
8. **Chứng chỉ máy chủ** (TC03): với máy chủ đã cấu hình, app chỉ nhận chứng chỉ có chuỗi đi đúng tới CA trong `certs/`, khớp tên máy / IP, còn hạn.
   Bản đóng gói thiếu file CA → từ chối kết nối; không bao giờ tắt kiểm tra chứng chỉ.
9. **Lỗi CORS khi nối server lúc dev**: thêm `http://localhost:5173` vào `CORS_ORIGINS` của `server/.env`, khởi động lại uvicorn.
10. **Đăng nhập được nhưng bị đưa về màn đổi mật khẩu**: tài khoản do Admin tạo / vừa đặt lại mật khẩu (`403 PASSWORD_CHANGE_REQUIRED`), đổi rồi đăng nhập lại.

## 14. Tình trạng và giới hạn đã biết

- [x] Luồng nghiệp vụ khớp backend: máy trạng thái, check-in, trừ kho khi chốt đơn, hóa đơn chờ thu, cấp phát từng dòng.
- [x] Tiếp đón HITL: triệu chứng ba trạng thái, chip đề xuất phải xác nhận, sinh hiệu 8 khóa.
- [x] Nối server: đăng nhập, bệnh nhân, hàng đợi, khám, kê đơn, cấp phát, thu tiền, EMR, phòng khám, kho, cài đặt, nhật ký, báo cáo, tri thức.
- [x] Gợi ý AI thật qua `GET /visits/{id}/assessment`; client không gọi thẳng LLM; ghim chứng chỉ CA dự án.
- [ ] Đóng gói: `icon` cho electron-builder, chữ ký số cho bản cài.
- [x] Thu hồi đơn chờ thanh toán để sửa: nút ở màn Đơn thuốc của bác sĩ (`PrescriptionsLive`), gọi `POST …/prescription/reopen`.
- [x] Chạy `npm run lint` và `npm test` trong CI; bản cài Windows / macOS build tự động khi đẩy tag.

Giới hạn:

- **Vai trò Lễ tân** (hệ thống cố định 3 vai trò) đảm nhận cả tiếp đón, cấp phát và thu tiền (thực tế do dược sĩ đứng quầy).
- **Không đánh giá đơn thuốc** (tương tác, liều, trùng đơn), đúng Proposal FR03.
- **Xét nghiệm làm ngoài hệ thống**: không nhận kết quả điện tử; bác sĩ nhập kết quả từ phiếu giấy.
- **Hóa đơn đã thu không hủy được** trên server; lịch hẹn ngoài phạm vi v2.0.

## 15. Vận hành: nhật ký lỗi, cập nhật, quay lại bản trước

- **Nhật ký lỗi trên máy** (`src/main/logger.js`): `userData/logs/medassist.log` (Windows: `%APPDATA%/medassist-app/logs`), mỗi dòng
  một JSON, xoay vòng 1 MB × 3 file. Ghi lỗi không bắt được ở main, renderer bị dừng, lỗi giao diện (ErrorBoundary, `window.onerror`,
  promise không `catch`) và API trả 5xx (kèm `request_id` để đối chiếu log server). **Không ghi** token, mật khẩu (đã che), thân yêu cầu
  hay dữ liệu bệnh nhân.
- **Báo lỗi**: người dùng bấm **Lưu thông tin lỗi** (Cài đặt › Tài khoản, hoặc trên màn lỗi) → một file `.txt` gồm phiên bản app,
  Electron / Chromium, hệ điều hành, địa chỉ máy chủ và nhật ký. Gửi file này cùng mô tả thao tác cho nhóm.
- **Bản mới**: app hỏi GitHub Releases một lần mỗi lần mở (chỉ thông báo, không tự cài), kèm ghi chú phát hành rút gọn.
  Sau khi cài bản mới, chuông cập nhật báo một lần "đã cập nhật lên X".
- **Quay lại bản trước** khi bản mới có lỗi: nút **Các phiên bản** (thông báo vừa cập nhật) mở trang mọi bản phát hành → tải bản
  cài của phiên bản trước → cài đè (dữ liệu nằm trên máy chủ; token và cấu hình máy ở `userData` được giữ). Nếu máy chủ đã lên bản
  mới hơn, app cũ sẽ hiện thông báo lệch phiên bản — báo quản trị viên trước khi quay lại.

## 16. Quyết định kiến trúc (ADR)

Mỗi quyết định lớn của client ghi một trang ngắn ở [`docs/adr/`](docs/adr/) (bối cảnh, quyết định, hệ quả). Đổi một quyết định
thì thêm ADR mới thay thế, không sửa ADR cũ.
