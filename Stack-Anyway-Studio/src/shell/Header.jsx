import { useEffect, useLayoutEffect, useState } from 'react'
import { useStudio } from '../bridge.js'
import { usage } from '../lib/usage.js'
import { Command, Icon, cx } from '../lib/ui.jsx'
import AppMenu from './AppMenu.jsx'
import wordmark from '../../assets/stack-anyway.svg'
import DefaultPortrait from './DefaultPortrait.jsx'
import PageTabs from './PageTabs.jsx'
import { useAvatar } from './avatar.js'

const Stroke = ({ children, ...rest }) => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" aria-hidden="true" {...rest}>{children}</svg>
const themes = [
  ['light', '浅色', <Stroke strokeLinecap="round"><circle cx="12" cy="12" r="4.25" /><path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.5 4.5l1.8 1.8m11.4 11.4 1.8 1.8m0-15-1.8 1.8M6.3 17.7l-1.8 1.8" /></Stroke>],
  ['dark', '深色', <Stroke strokeLinejoin="round"><path d="M21.2 14.5A9.5 9.5 0 0 1 9.5 2.8a9.5 9.5 0 1 0 11.7 11.7Z" /></Stroke>],
]

// index.html sets the saved palette before the first paint.
function Appearance() {
  const [theme, setTheme] = useState(document.body.dataset.theme)
  function choose(next) {
    document.body.dataset.theme = next
    setTheme(next)
    try { localStorage.setItem('stack-anyway-v2:appearance', next) } catch {}
  }
  return <div className="appearance" role="group" aria-label="软件外观">
    {themes.map(([key, name, icon]) => <button key={key} type="button" data-theme-option={key} title={`切换到${name}模式`} aria-label={name + '模式'} aria-pressed={theme === key} onClick={() => choose(key)}>{icon}<span>{name}</span></button>)}
  </div>
}

// The controls for presenting the prototype are not part of the product. They stay hidden
// until asked for, from the personal menu or with Ctrl \. guide.css hides .demoOnly.
function useDemoControls() {
  const [shown, setShown] = useState(() => { try { return localStorage.getItem('stack-anyway-v2:demo-controls') === 'on' } catch { return false } })
  useLayoutEffect(() => {
    document.body.toggleAttribute('data-demo', shown)
    try { localStorage.setItem('stack-anyway-v2:demo-controls', shown ? 'on' : 'off') } catch {}
  }, [shown])
  const toggle = () => setShown(on => !on)
  useEffect(() => {
    const keys = e => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== 'Backslash') return
      e.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', keys, true)
    return () => window.removeEventListener('keydown', keys, true)
  }, [])
  return { shown, toggle }
}

function ResumeDemo() {
  const title = useStudio().demoDeck?.resumeTitle()
  return <Command run="deck:resume" className="menuLabel demoOnly" id="continueDemo" hidden={!title}>{title && <><Icon name="Play" size={13} />继续 · {title}</>}</Command>
}

function ProjectName() {
  const { S, cloud } = useStudio()
  const title = S?.title || '未命名项目'
  return <div className="left">
    <Command run="projects" className="icon" id="back" title="返回我的项目" aria-label="返回我的项目"><Icon name="ArrowLeft" size={19} /></Command>
    <Command run="project" id="project" title={S ? title + ' · 项目设置' : '项目设置'}><span>{title}</span><i><Icon name="ChevronDown" size={16} /></i></Command>
    <div id="cloud" title={cloud?.title || '本地自动保存'}>{cloud && <Icon name={cloud.icon} size={17} />}</div>
  </div>
}

function Usage() {
  useStudio()
  const { percent } = usage
  useEffect(() => {
    document.documentElement.style.setProperty('--usage-color', percent >= 95 ? '#ff837a' : percent >= 80 ? '#ffbf62' : '#59d7ef')
  }, [percent])
  return <svg className="quotaRing" viewBox="0 0 44 44" aria-hidden="true" fill="none" strokeWidth="2.6">
    <circle cx="22" cy="22" r="20" stroke="#41444a" />
    <circle id="usageArc" cx="22" cy="22" r="20" transform="rotate(-90 22 22)" pathLength="100" stroke="currentColor" strokeLinecap="round" strokeDasharray={percent + ' 100'} style={{ visibility: percent ? 'visible' : 'hidden' }} />
  </svg>
}

export default function Header({ onSearch }) {
  const fresh = useStudio().newVersion?.()
  const demo = useDemoControls()
  // One menu is open at a time, under the button that opened it.
  const [menu, setMenu] = useState(null)
  const avatar = useAvatar()
  const trigger = type => ({
    type: 'button', 'data-menu': type, 'aria-haspopup': 'menu', 'aria-controls': 'appMenu', 'aria-expanded': menu?.type === type,
    onClick: e => setMenu(menu?.type === type ? null : { type, owner: e.currentTarget }),
    onKeyDown: e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      e.preventDefault()
      setMenu({ type, owner: e.currentTarget, last: e.key === 'ArrowUp' })
    },
  })
  const used = `Token 已用 ${usage.text}（${usage.percent}%）· 演示数据`
  return <>
    <header>
      <div className="appBar" role="group" aria-label="应用菜单">
        <img src={wordmark} alt="Stack Anyway" className="wordmark" />
        <i className="sep" />
        <button className="menuLabel" {...trigger('file')}>文件</button>
        <button className="menuLabel" {...trigger('edit')}>编辑</button>
        <Command run="deck:menu" className="menuLabel demoMenu demoOnly" aria-haspopup="dialog"><i><Icon name="Contents" size={16} /></i>演示目录</Command>
        <ResumeDemo />
        <Appearance />
      </div>
      <ProjectName />
      <PageTabs />
      <div className="right">
        <button type="button" id="finderOpen" title="搜索这个项目 (Ctrl+K)" aria-label="搜索这个项目" aria-haspopup="dialog" aria-keyshortcuts="Control+K" onClick={onSearch}><i><Icon name="Search" size={16} /></i><span>搜索这个项目</span><kbd>Ctrl K</kbd></button>
        <Command run="history" id="versionHub" className={cx(fresh && 'fresh') || undefined} title={fresh ? '有新版本' : '版本管理'} aria-label={fresh ? '版本管理，有新版本' : '版本管理'} aria-haspopup="dialog" aria-controls="modal">
          <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="5" cy="15" r="2.3" /><circle cx="15" cy="5" r="2.3" /><path d="M5 12.7V3.2M5.2 12.7C6 8 14.8 12.6 15 7.4" /></svg><span>版本</span>
        </Command>
        <button id="avatar" {...trigger('profile')} title={used} aria-label={'个人菜单，' + used}>
          <span className="portrait">{avatar.picture ? <img key="own" alt="" src={avatar.picture} /> : <DefaultPortrait key="default" />}</span>
          <Usage />
        </button>
        <Command run="toggleAI" className="icon" id="expandAI" title="项目 AI" aria-label="打开项目 AI"><Icon name="PanelRight" size={19} /></Command>
      </div>
    </header>
    {menu ? <AppMenu key={menu.type} {...menu} avatar={avatar} demo={demo} onOpen={setMenu} onClose={() => setMenu(null)} /> : <div id="appMenu" role="menu" hidden />}
    <input type="file" id="pickAvatar" ref={avatar.picker} accept="image/jpeg,image/png,image/webp" onChange={avatar.choose} hidden />
  </>
}
