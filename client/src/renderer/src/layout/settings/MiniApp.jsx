import { SIDEBAR_THEMES } from '../../theme/sidebarTheme'

// Bản thu nhỏ của màn hình app theo chế độ màu + màu thanh menu (để chọn bằng mắt, không phải đoán tên màu).
const MODE_COLORS = {
  light: { bg: '#F0F2F5', surface: '#FFFFFF', line: '#E1E4E8', ink: '#C5CCD3' },
  dark: { bg: '#0B1118', surface: '#18222D', line: '#243140', ink: '#3A4A5C' }
}
export default function MiniApp({ mode, sidebar, accent = '#1877F2' }) {
  const m = MODE_COLORS[mode === 'system' ? 'light' : mode]
  const side = sidebar ?? (mode === 'dark' ? { bg: '#0F161E', ink: '#5D6E80', active: 'rgba(59,139,246,.35)' } : SIDEBAR_THEMES[0])
  return (
    <span className={'mini' + (mode === 'system' ? ' split' : '')} style={{ background: m.bg }} aria-hidden="true">
      <span className="mini-side" style={{ background: side.bg, color: side.ink, borderColor: m.line }}>
        <i className="lg" style={{ background: accent }} />
        <i className="act" style={{ background: side.active }} />
        <i />
        <i />
        <i />
      </span>
      <span className="mini-main">
        <span className="mini-top" style={{ background: m.surface, borderColor: m.line }} />
        <span className="mini-row">
          {[0, 1, 2].map((k) => (
            <span key={k} className="mini-card" style={{ background: m.surface, borderColor: m.line }}>
              <i style={{ background: m.ink }} />
            </span>
          ))}
        </span>
        <span className="mini-card wide" style={{ background: m.surface, borderColor: m.line }}>
          <i style={{ background: m.ink }} />
          <i style={{ background: m.ink, width: '60%' }} />
        </span>
      </span>
      {mode === 'system' && (
        <span className="mini-dark" style={{ background: MODE_COLORS.dark.bg }}>
          <span className="mini-main">
            <span className="mini-top" style={{ background: MODE_COLORS.dark.surface, borderColor: MODE_COLORS.dark.line }} />
            <span className="mini-card wide" style={{ background: MODE_COLORS.dark.surface, borderColor: MODE_COLORS.dark.line }}>
              <i style={{ background: MODE_COLORS.dark.ink }} />
            </span>
          </span>
        </span>
      )}
    </span>
  )
}
