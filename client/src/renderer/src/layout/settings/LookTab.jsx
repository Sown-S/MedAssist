import { useState } from 'react'
import Icon from '../../components/Icon'
import { translate } from '../../i18n'
import { SIDEBAR_THEMES, getSidebarTheme, setSidebarTheme } from '../../theme/sidebarTheme'
import { COLOR_MODES, UI_SCALES, ACCENTS, getColorMode, setColorMode, getUiScale, setUiScale, getReduceMotion, setReduceMotion, getAccent, setAccent } from '../../theme/appTheme'
import MiniApp from './MiniApp'
import PickCarousel from './PickCarousel'

// Tab Giao diện: chế độ màu, màu phòng khám, màu thanh menu, cỡ chữ, giảm chuyển động. Chọn là áp dụng và lưu ngay.
export default function LookTab() {
  const [mode, setMode] = useState(getColorMode)
  const [sidebar, setSidebar] = useState(getSidebarTheme)
  const [scale, setScale] = useState(getUiScale)
  const [calm, setCalm] = useState(getReduceMotion)
  const [accent, setAccentState] = useState(getAccent)
  // Bản xem trước thanh menu theo màu phòng khám đang chọn.
  const accentDef = ACCENTS.find((a) => a.key === accent)
  const accentColor = accentDef?.color
  const tint = (t) => (accentDef?.side ? { ...t, ...(t.key === 'dark' ? { bg: accentDef.side, active: accentDef.color } : { active: accentDef.soft }) } : t)

  const pickMode = (v) => (setMode(v), setColorMode(v))
  const pickSidebar = (v) => (setSidebar(v), setSidebarTheme(v))
  const pickScale = (v) => (setScale(v), setUiScale(v))
  const pickCalm = (v) => (setCalm(v), setReduceMotion(v))
  const pickAccent = (v) => (setAccentState(v), setAccent(v))

  return (
    <>
      <section className="pset-sec">
        <h4>{translate('Color mode')}</h4>
        <p className="hint">{translate('Dark mode is easier on the eyes in dim rooms and at night.')}</p>
        <div className="pick-grid" role="radiogroup" aria-label={translate('Color mode')}>
          {COLOR_MODES.map((m) => (
            <button key={m.key} type="button" role="radio" aria-checked={mode === m.key} className={'pick' + (mode === m.key ? ' on' : '')} onClick={() => pickMode(m.key)}>
              <MiniApp mode={m.key} accent={accentColor} sidebar={m.key === 'light' ? tint(SIDEBAR_THEMES.find((t) => t.key === sidebar)) : null} />
              <span className="pick-l">
                <Icon name={m.icon} />
                {translate(m.label)}
                {mode === m.key && <Icon name="circle-check" className="pick-ok" />}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="pset-sec">
        <h4>{translate('Clinic color')}</h4>
        <p className="hint">{translate('Main color of buttons, links, the selected menu item and the dark menu bar. Status colors stay the same.')}</p>
        <PickCarousel label={translate('Clinic color')}>
          {ACCENTS.map((a) => (
            <button key={a.key} type="button" role="radio" aria-checked={accent === a.key} className={'pick' + (accent === a.key ? ' on' : '')} onClick={() => pickAccent(a.key)}>
              <MiniApp mode="light" accent={a.grad ?? a.color} sidebar={{ ...SIDEBAR_THEMES[0], active: a.soft ?? SIDEBAR_THEMES[0].active }} />
              <span className="pick-l">
                <span className="sw-dot" style={{ background: a.grad ?? a.color }} />
                {translate(a.label)}
                {accent === a.key && <Icon name="circle-check" className="pick-ok" />}
              </span>
            </button>
          ))}
        </PickCarousel>
      </section>

      <section className="pset-sec">
        <h4>{translate('Menu bar color')}</h4>
        <p className="hint">{translate(mode === 'dark' ? 'In dark mode the menu bar follows the dark palette.' : 'Only the left menu bar changes; pages stay light.')}</p>
        <div className="pick-grid" role="radiogroup" aria-label={translate('Menu bar color')}>
          {SIDEBAR_THEMES.map((t) => (
            <button
              key={t.key}
              type="button"
              role="radio"
              aria-checked={sidebar === t.key}
              disabled={mode === 'dark'}
              className={'pick' + (sidebar === t.key ? ' on' : '')}
              onClick={() => pickSidebar(t.key)}
            >
              <MiniApp mode="light" accent={accentColor} sidebar={tint(t)} />
              <span className="pick-l">
                <span className="sw-dot" style={{ background: t.bg }} />
                {translate(t.label)}
                {sidebar === t.key && <Icon name="circle-check" className="pick-ok" />}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="pset-sec">
        <div className="pset-pair">
          <div className="pset-tile">
            <div className="pset-tile-h">
              <Icon name="a-large-small" />
              <h4>{translate('Text size')}</h4>
              <span className="pset-val num">{Math.round(scale * 100)}%</span>
            </div>
            <div className="scale-pick" role="radiogroup" aria-label={translate('Text size')}>
              {UI_SCALES.map((v) => (
                <button key={v} type="button" role="radio" aria-checked={scale === v} className={scale === v ? 'on' : ''} onClick={() => pickScale(v)} title={Math.round(v * 100) + '%'}>
                  <span style={{ fontSize: 10 + (v - 0.9) * 22 }}>{'A'}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="pset-tile">
            <div className="pset-tile-h">
              <Icon name="sparkle" />
              <h4>{translate('Reduce motion')}</h4>
              <label className="sw">
                <input type="checkbox" checked={calm} onChange={(e) => pickCalm(e.target.checked)} aria-label={translate('Reduce motion')} />
                <span />
              </label>
            </div>
            <p className="pset-tile-note">{translate(calm ? 'Transition effects are off.' : 'Transition effects are on.')}</p>
          </div>
        </div>
      </section>
    </>
  )
}
