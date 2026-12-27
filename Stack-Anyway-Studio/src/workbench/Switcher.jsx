import { glyphs } from '../lib/glyphs.js'
import { Command, Icon, cx } from '../lib/ui.jsx'

const Mark = ({ icon }) => <svg className="wbMark" viewBox="0 0 24 24" aria-hidden="true">
  <rect width="24" height="24" rx="7" fill="var(--tab-hue)" />
  <g transform="translate(5 5) scale(.583)" fill="none" style={{ stroke: 'var(--mark-ink,#15171c)' }} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: glyphs[icon] }} />
</svg>
const Shut = ({ run, label }) => <Command run={'lab-' + run} className="wbShut" aria-label={label} title={label}><Icon name="X" size={13} /></Command>

const badges = {
  busy: <em className="wbNews wbWait">修改中</em>,
  changed: <em className="wbNews"><Icon name="Check" size={13} />有改动</em>,
  reached: <em className="wbNews">有更新</em>,
  news: <i className="wbDot" />,
}

function Places({ places, here, pending, sayings }) {
  return <div className="wbList wbPlaces" role="group" aria-label="切换界面">
    {places.map(p => <div key={p.key} className={cx(p.key === here && 'chosen')} style={p.style}>
      <Command run={'lab-screen:' + p.key} aria-current={p.key === here || undefined}><Mark icon={p.icon} /><b>{p.name}</b><small>{p.about}</small>{badges[p.badge]}</Command>
      {p.removable && <Command run={'lab-unmake:' + p.key} className="wbShut" title="移除这个界面" aria-label={`移除${p.name}界面`}><Icon name="X" size={13} /></Command>}
    </div>)}
    {!pending && <><p>需要别的界面，说一声就会生成</p><div className="wbSay">{sayings.map(s => <Command key={s.key} run={'lab-say:' + s.key}>{s.text}</Command>)}</div></>}
  </div>
}

const Ideas = ({ ideas, name }) => <div className="wbList" role="group" aria-label={name + '里可以做'}>
  {ideas.map(i => <Command key={i.at} run={'lab-idea:' + i.at}><b>{i.title}</b><small>{i.about}</small></Command>)}
  <p>{ideas.length ? '想要别的，直接在对话里说。' : '这里能做的都加上了。想要别的，直接在对话里说。'}</p>
</div>

// The switcher only changes interfaces. The row beside it holds the functions generated for
// the current interface and nothing else. An interface without functions shows none.
export default function Switcher({ here, tools, pending, working, dot, places, sayings, ideas }) {
  const bare = !tools.length
  return <div className="wbNav" role="navigation" aria-label="工作台界面" style={here.style}>
    <div className="wbWhere">
      {/* A new button per interface, so its colour starts from the right one when it morphs. */}
      <Command key={here.key} run="lab-places" className={cx('wbPlace', working && 'wbBusy')} data-room={here.room} aria-haspopup="true" aria-expanded={!!places} title="切换界面">
        <Mark icon={here.icon} /><b>{here.name}</b><Icon name="ChevronDown" size={15} />{dot && <i className="wbDot" />}
      </Command>
      {places && <Places places={places} here={here.key} pending={pending} sayings={sayings} />}
    </div>
    {(!bare || !pending) && <i className="wbCut" />}
    <div className="wbTabs">{tools.map(t => [
      <Command key={here.key + t.run} run={'lab-' + t.run} className={cx('wbTab', t.on && 'chosen', t.fresh && 'wbNew', t.busy && 'wbBusy')} aria-current={t.on || undefined} data-room={t.room}><Icon name={t.icon} size={16} /><span>{t.name}</span></Command>,
      t.shut && <Shut key={here.key + t.shut} run={t.shut} label={'收起' + t.name} />,
    ])}</div>
    {!pending && <div className="wbAdd">
      <Command run="lab-menu" className="wbMenu" aria-haspopup="true" aria-expanded={!!ideas} aria-label="添加功能" title="添加功能"><Icon name="Plus" size={17} />{bare && <span>添加功能</span>}</Command>
      {ideas && <Ideas ideas={ideas} name={here.name} />}
    </div>}
  </div>
}
