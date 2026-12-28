import { useState } from 'react'

const Stroke = ({ children, ...rest }) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" aria-hidden="true" {...rest}>{children}</svg>
const themes = [
  ['light', '浅色', <Stroke strokeLinecap="round"><circle cx="12" cy="12" r="4.25" /><path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.5 4.5l1.8 1.8m11.4 11.4 1.8 1.8m0-15-1.8 1.8M6.3 17.7l-1.8 1.8" /></Stroke>],
  ['dark', '深色', <Stroke strokeLinejoin="round"><path d="M21.2 14.5A9.5 9.5 0 0 1 9.5 2.8a9.5 9.5 0 1 0 11.7 11.7Z" /></Stroke>],
]

// index.html sets the saved palette before the first paint.
export function useTheme() {
  const [theme, setTheme] = useState(document.body.dataset.theme)
  function choose(next) {
    document.body.dataset.theme = next
    setTheme(next)
    try { localStorage.setItem('stack-anyway-v2:appearance', next) } catch {}
  }
  return { theme, choose }
}

export const Appearance = ({ theme, choose }) => <div className="appearance" role="group" aria-label="软件外观">
  {themes.map(([key, name, icon]) => <button key={key} type="button" data-theme-option={key} title={`切换到${name}模式`} aria-label={name + '模式'} aria-pressed={theme === key} onClick={() => choose(key)}>{icon}<span>{name}</span></button>)}
</div>
