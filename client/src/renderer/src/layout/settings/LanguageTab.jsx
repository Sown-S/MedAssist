import { useEffect, useState } from 'react'
import Icon from '../../components/Icon'
import { LANGUAGES, getLang, setLang, translate } from '../../i18n'
import { hhmm } from '../../lib/format'

const LANG_SAMPLE = { vi: 'Hôm nay 12 bệnh nhân chờ khám', en: '12 patients waiting today' }

// Đồng hồ giờ Việt Nam (cập nhật mỗi 15 giây).
function ClockCard() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(t)
  }, [])
  const tz = 'Asia/Ho_Chi_Minh'
  const time = hhmm(now, tz)
  const day = now.toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz })
  return (
    <div className="clock-card">
      <div className="clock-main">
        <span className="clock-ic">
          <Icon name="clock" />
        </span>
        <div>
          <b className="clock-t num">{time}</b>
          <span className="clock-d">{day}</span>
        </div>
        <span className="clock-tz">
          <Icon name="globe" />
          {translate('Vietnam time (GMT+7)')}
        </span>
      </div>
    </div>
  )
}

// Tab Ngôn ngữ & giờ. Đổi ngôn ngữ: giao diện đổi ngay là đủ, không hiện thêm thông báo.
export default function LanguageTab() {
  const chooseLanguage = (code) => code !== getLang() && setLang(code)
  return (
    <>
      <section className="pset-sec">
        <h4>{translate('Display language')}</h4>
        <p className="hint">{translate('Applies right away to menus, buttons and messages on this computer.')}</p>
        <div className="lang-cards" role="radiogroup" aria-label={translate('Display language')}>
          {LANGUAGES.map((l) => {
            const on = getLang() === l.code
            return (
              <button key={l.code} type="button" role="radio" aria-checked={on} className={'lang-card' + (on ? ' on' : '')} onClick={() => chooseLanguage(l.code)}>
                <span className={'lang-badge ' + l.code}>{l.code.toUpperCase()}</span>
                <span className="lang-txt">
                  <b>{l.name}</b>
                  <span className="lang-sample">{LANG_SAMPLE[l.code]}</span>
                </span>
                <span className="lang-check" aria-hidden="true">
                  <Icon name={on ? 'circle-check' : 'circle'} />
                </span>
              </button>
            )
          })}
        </div>
        <p className="pset-info">
          <Icon name="file-text" />
          {translate('Patient data and printed documents stay in Vietnamese.')}
        </p>
      </section>
      <section className="pset-sec">
        <h4>{translate('Date & time')}</h4>
        <ClockCard />
      </section>
    </>
  )
}
