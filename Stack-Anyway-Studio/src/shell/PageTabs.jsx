import { useStudio } from '../bridge.js'
import { glyphs } from '../lib/glyphs.js'
import { Command, cx } from '../lib/ui.jsx'

const font = 'Segoe UI, Microsoft YaHei UI, PingFang SC, sans-serif'
const pages = [
  { id: 'canvas', name: '白板', icon: 'Whiteboard', viewBox: '17 0 58 34', x: 18, wide: 62 },
  { id: 'engine', name: '工作台', icon: 'Bench', viewBox: '11 0 71 34', x: 12, wide: 76 },
  { id: 'ship', name: '交付', icon: 'Carton', viewBox: '17 0 58 34', x: 18, wide: 62 },
]

const PageMark = ({ page, icon }) =>
  <svg className="phaseMark" aria-hidden="true" viewBox={page.viewBox} style={{ '--wide': page.wide + 'px' }} fill="#111820" fontFamily={font}>
    <rect width="96" height="34" rx="9" fill="var(--tab-hue)" />
    <g transform={`translate(${page.x} 8) scale(.75)`} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" dangerouslySetInnerHTML={{ __html: glyphs[icon] }} />
    <text x="60" y="22" fontSize="14" fontWeight="600" textAnchor="middle">{page.name}</text>
  </svg>

// The workbench tab mirrors the open interface, so its colour and icon can be read from any
// page. Working agents keep their own signal, the breathing icon.
export default function PageTabs() {
  const { navCurrent, benchAt, activity = {}, benchInk } = useStudio()
  return <nav id="phases" aria-label="项目空间">
    {pages.map(page => {
      const here = navCurrent === page.id
      const open = page.id === 'engine' && benchAt && benchAt.key !== 'home' ? benchAt : null
      const { active, pending } = activity[page.id] || {}
      const label = page.name + (open ? `，当前是${open.name}界面` : '') + (active ? '，正在处理' : pending ? '，有未读协作消息' : '')
      return <Command key={page.id} run={page.id} aria-label={label} title={open ? `工作台当前是${open.name}界面` : undefined}
        className={cx(here && 'here', open && 'synced', active && 'agentRunning', pending && 'hasMail') || undefined}
        style={open ? { '--sync': open.tone } : undefined} data-ink={open ? benchInk(open.tone) : undefined}
        data-state={here ? 'current' : 'available'} aria-current={here ? 'page' : undefined} aria-busy={active ? 'true' : undefined}>
        <span className="phaseLabel"><PageMark page={page} icon={open ? open.icon : page.icon} />{open && <small>{open.name.slice(0, 4)}</small>}</span>
      </Command>
    })}
  </nav>
}
