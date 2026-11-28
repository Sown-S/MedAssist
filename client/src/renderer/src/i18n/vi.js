// Bản dịch tiếng Việt. Khoá = đúng chuỗi tiếng Anh đang hiển thị trên giao diện (đã bỏ khoảng trắng 2 đầu).
// Chuỗi nào không có ở đây sẽ giữ nguyên tiếng Anh. Chuỗi có phần thay đổi (tên, số...) khai ở PATTERNS.
import common from './vi/common'
import auth from './vi/auth'
import clinical from './vi/clinical'
import reception from './vi/reception'
import payment from './vi/payment'
import doctor from './vi/doctor'
import admin from './vi/admin'
import reports from './vi/reports'

// Bảng dịch gộp từ các file theo khu vực trong i18n/vi/ (khoá không được trùng giữa các file — test i18n kiểm).
export const VI = { ...common, ...auth, ...clinical, ...reception, ...payment, ...doctor, ...admin, ...reports }

export const PATTERNS = [
  [/^(\d+) minutes$/, '$1 phút'],
  // Khung đề xuất từ lời kể (SymptomPanel / SymptomChecklist)
  [/^Last read: (\d+) s · (\d+) suggestions$/, 'Lần đọc trước: $1 giây · $2 đề xuất'],
  [/^(\d+) ahead in line$/, '$1 lượt phía trước'],
  [/^at most (\d+) s left$/, 'còn tối đa $1 giây'],
  [/^(\d+) s$/, '$1 giây'],
  [/^(\d+) selected$/, '$1 đã chọn'],
  [/^Show (\d+) more$/, 'Hiện thêm $1 mục'],
  [/^e\.g\. (.+)$/, 'VD: $1'],
  [/^Too many failed sign-ins\. Try again in (\d+) minutes\.$/, 'Đăng nhập sai quá nhiều lần. Thử lại sau $1 phút.'],
  [/^At least (\d+) characters$/, 'Tối thiểu $1 ký tự'],
  [/^(\d+) wrong passwords within (\d+) minutes → the account is locked for (\d+) minutes\.$/, 'Sai mật khẩu $1 lần trong $2 phút → khóa tài khoản $3 phút.'],
  [/^This room already belongs to (.+)\. Each consultation room has one doctor\.$/, 'Phòng này đã có bác sĩ $1. Mỗi phòng khám chỉ một bác sĩ.'],
  [/^Rename room (.+)$/, 'Đổi tên phòng $1'],
  // Lỗi sinh hiệu (domain/vitals.js): "<tên>: <a>–<b> <đơn vị>", "<tên>: whole number", "<tên> <giá trị> <đơn vị>" (cảnh báo mềm)
  [/^(Temperature|Heart rate|Respiratory rate|Systolic BP|Diastolic BP|SpO2|Weight|Height): ([\d.]+)–([\d.]+) (.+)$/, (m, a, lo, hi, u) => `${VI[a] ?? a}: ${lo}–${hi} ${u}`],
  [/^(Temperature|Heart rate|Respiratory rate|Systolic BP|Diastolic BP|SpO2|Weight|Height): whole number$/, (m, a) => `${VI[a] ?? a}: số nguyên`],
  [/^(Temperature|Heart rate|Respiratory rate|Systolic BP|Diastolic BP|SpO2|Weight|Height): enter a number$/, (m, a) => `${VI[a] ?? a}: nhập số`],
  // Sinh hiệu ngoài khoảng nhập / bất thường (IntakeModal.vitalCheck)
  [/^Temperature: (.+)$/, 'Nhiệt độ: $1'],
  [/^Pulse: (.+)$/, 'Mạch: $1'],
  [/^Respiratory rate: (.+)$/, 'Nhịp thở: $1'],
  [/^SpO2: (.+)$/, 'SpO2: $1'],
  [/^Weight: (.+)$/, 'Cân nặng: $1'],
  [/^Height: (.+)$/, 'Chiều cao: $1'],
  [/^Temperature ([\d.,]+ °C)$/, 'Nhiệt độ $1'],
  [/^SpO2 ([\d.,]+ %)$/, 'SpO2 $1'],
  [/^Blood pressure (\d+\/\d+)$/, 'Huyết áp $1'],
  [
    /^This account is locked after too many failed sign-ins\. Try again in (\d+) minutes or ask an administrator to unlock it\.$/,
    'Tài khoản đang bị khoá do đăng nhập sai quá nhiều lần. Thử lại sau $1 phút hoặc nhờ quản trị viên mở khoá.'
  ],
  // Danh mục (nhật ký hoạt động, trạng thái ở trang tổng hợp). Bản dịch dạng hàm để dịch cả tên danh mục.
  [
    /^Catalog (added|updated|discontinued|re-activated|imported) — (.+?): (.+)$/,
    (_, verb, title, rest) =>
      ({ added: 'Thêm vào', updated: 'Cập nhật', discontinued: 'Ngừng sử dụng trong', 're-activated': 'Dùng lại trong', imported: 'Nhập file vào' })[verb] +
      ' danh mục ' +
      (VI[title] ?? title).replace(/^Danh mục /, '') +
      ': ' +
      rest
  ],
  [/^(\d+) drugs without ATC code$/, '$1 thuốc chưa có mã ATC'],
  // Kho (cảnh báo dashboard, tủ thuốc)
  [/^Lot (\S+) · (\d+) to write off$/, 'Lô $1 · $2 cần huỷ'],
  [/^Lot (\S+) · (\d+) expired — cannot be prescribed$/, 'Lô $1 · $2 đã hết hạn — không kê / bán được'],
  [/^Lot (\S+) · (\d+) left$/, 'Lô $1 · còn $2'],
  [/^Tue · (.+)$/, 'Th 3 · $1'],
  [/^Wed · (.+)$/, 'Th 4 · $1'],
  [/^Thu · (.+)$/, 'Th 5 · $1'],
  [/^Fri · (.+)$/, 'Th 6 · $1'],
  [/^(\d{2}\/\d{2}\/\d{4}) at (\d{2}:\d{2})$/, '$1 lúc $2'],
  [/^Checked in — (.+)$/, 'Đã check-in — $1'],
  [/^Checked in (.+)$/, 'Đã check-in $1'],
  [/^Account (.+) created$/, 'Đã tạo tài khoản $1'],
  [/^Reset password — (.+)$/, 'Đặt lại mật khẩu — $1'],
  [/^Edit account — (.+)$/, 'Sửa tài khoản — $1'],
  [/^You were signed out after (\d+) minutes of inactivity\.$/, 'Bạn đã được tự động đăng xuất sau $1 phút không thao tác.'],
  [/^New password \(at least (\d+) characters\)$/, 'Mật khẩu mới (tối thiểu $1 ký tự)'],
  [/^(.+) has expired$/, '$1 đã hết hạn'],
  [/^(.+) expires in (-?\d+) days$/, '$1 hết hạn sau $2 ngày'],
  [/^(.+) is below its threshold$/, '$1 dưới ngưỡng tồn kho'],
  [/^Expiry (\S+) · (\d+) in stock$/, 'Hạn dùng $1 · còn $2'],
  [/^(\d+) left · threshold (\d+)$/, 'Còn $1 · ngưỡng $2'],
  [/^(\d+) accounts? ha(?:s|ve) not changed the temporary password$/, '$1 tài khoản chưa đổi mật khẩu tạm'],
  [/^(\d+) failed sign-ins? in the last 24 hours$/, '$1 lần đăng nhập sai trong 24 giờ qua'],
  // Hàng chờ
  [/^Waited (\d+) min$/, 'Đã chờ $1 phút'],
  [/^(\d+) min$/, '$1 phút'],
  [/^In consultation (\d+) min$/, 'Đang khám $1 phút'],
  [/^Visit created — queue number (\d+)$/, 'Đã tiếp đón — số thứ tự $1'],
  // Tủ thuốc
  [/^(-?\d+) days left$/, 'còn $1 ngày'],
  // Cảnh báo cụm ca (ClusterAlerts)
  [/^Diagnosis (.+): (\d+) cases in (\d+) days \(previous periods averaged (.+)\)$/, 'Chẩn đoán $1: $2 ca trong $3 ngày (trung bình các kỳ trước $4)'],
  [/^Symptom (.+): (\d+) cases in (\d+) days \(previous periods averaged (.+)\)$/, 'Triệu chứng $1: $2 ca trong $3 ngày (trung bình các kỳ trước $4)'],
  // Phiên bản (VersionBanners)
  [/^Trying again in (\d+) s$/, 'Thử lại sau $1 giây'],
  [/^MedAssist (.+) is available$/, 'Đã có MedAssist $1']
]
