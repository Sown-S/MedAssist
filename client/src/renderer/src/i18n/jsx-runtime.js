// JSX runtime của app (jsxImportSource: '@i18n'): như react/jsx-runtime, thêm bước dịch chuỗi.
import { jsx as baseJsx, jsxs as baseJsxs, Fragment } from 'react/jsx-runtime'
// Không import './index': kéo theo vi.js thì bản dịch mới không hiện khi dev.
const localizeProps = (type, props) => globalThis.__medassistI18n?.localizeProps?.(type, props) ?? props

export { Fragment }
export const jsx = (type, props, key) => baseJsx(type, localizeProps(type, props), key)
export const jsxs = (type, props, key) => baseJsxs(type, localizeProps(type, props), key)
