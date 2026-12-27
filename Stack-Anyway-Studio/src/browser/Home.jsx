import { useRef, useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, Markup } from '../lib/ui.jsx'
import { LessonCard, WorkCard, byUse } from './Community.jsx'
import { lessons, works } from './works.js'
import { Card } from './Projects.jsx'

const list = () => engine.projectList
const starters = ['做一个提醒老人吃药的药盒', '做一个会看天气的桌面摆件']

function Start() {
  const box = useRef(null)
  const grow = () => { const t = box.current; t.style.height = ''; t.style.height = t.scrollHeight + 'px' }
  function start(e) {
    e.preventDefault()
    const text = box.current.value.trim()
    if (text) list().start(text)
    else box.current.focus()
  }
  const fill = text => { box.current.value = text; box.current.focus(); grow() }
  return <section className="pbAsk">
    <h1>你想做什么？</h1>
    <div className="pbBox">
      <textarea ref={box} rows={2} maxLength={300} placeholder="说说最近哪件事让你觉得麻烦，或者想做的东西" aria-label="说说你想做什么" onInput={grow} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) start(e) }} />
      <div><button type="button" onClick={() => list().importModel()}><Icon name="Box" size={16} />导入 3D 模型</button><button type="button" onClick={() => list().blank()}><Icon name="Plus" size={16} />空白项目</button>
        <button type="button" className="go" onClick={start} aria-label="开始这个项目" title="开始这个项目"><Icon name="ArrowUp" size={18} /></button></div>
    </div>
    <p>{starters.map(text => <button key={text} type="button" onClick={() => fill(text)}>{text}</button>)}</p>
  </section>
}

// What the team has to say, questions first. Without news the block is not there.
const order = ['ask', 'work', 'done'], words = { ask: '等你决定', work: '正在做', done: '做完了' }
function News({ rows }) {
  const news = rows.filter(row => row.news).sort((a, b) => order.indexOf(a.news.state) - order.indexOf(b.news.state))
  if (!news.length) return null
  return <section className="pbNews" aria-live="polite">
    <div className="pbBar"><h2>小栈的进展</h2></div>
    <ul>{news.map(({ id, title, news: n }) => <li key={id} className={n.state}>
      <Markup className="pbFace" html={engine.portrait(n.who, 'tiny', n.state === 'work')} />
      <div><b>{title}</b><p>{n.who > 0 && engine.roles[n.who] + '：'}{n.text}</p></div>
      <em>{n.label || words[n.state]}</em>
      <span className="pbActs">{n.options ? n.options.map(([name, cost], i) => <button key={name} type="button" onClick={() => list().decide(id, i)}>{name}<small>{cost}</small></button>)
        : <button type="button" onClick={() => list().enter(id)}>{n.state === 'work' ? '打开' : '去看看'}</button>}
        {n.options && <button type="button" className="quiet" onClick={() => list().enter(id)}>打开项目</button>}
        {n.state === 'done' && <button type="button" className="quiet" onClick={() => list().dismiss(id)} aria-label="知道了，收起" title="知道了，收起"><Icon name="X" size={16} /></button>}</span>
    </li>)}</ul>
  </section>
}

// Learn it, then do it in the example. With more projects of one's own it folds to one line.
function Learn({ own, onOpen }) {
  const [open, setOpen] = useState(own < 4)
  return <section>
    <div className="pbBar"><h2>入门</h2><button type="button" className="pbDo" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '收起' : '展开'}<Icon name="ChevronDown" size={15} /></button></div>
    {open && <div className="pbThree">{lessons.slice(0, 3).map(l => <LessonCard key={l.id} lesson={l} onOpen={onOpen} />)}</div>}
  </section>
}

// Only a look. Filters, kits and everything else are in the community itself.
const Popular = ({ onOpen }) => <section>
  <div className="pbBar"><h2>社区热门</h2><button type="button" className="pbDo" onClick={() => onOpen('community')}>更多<Icon name="ChevronRight" size={15} /></button></div>
  <div className="pbHot">{works.filter(w => w.kind === 'whole').sort(byUse).slice(0, 4).map(w => <WorkCard key={w.id} work={w} onOpen={onOpen} tinted />)}</div>
</section>

export default function Home({ rows, onOpen }) {
  const recent = rows.filter(row => row.opened)
  return <div className="pbHome">
    <Start />
    <News rows={rows} />
    {recent.length > 0 && <section>
      <div className="pbBar"><h2>继续上次</h2><button type="button" className="pbDo" onClick={() => onOpen('all')}>全部项目<Icon name="ChevronRight" size={15} /></button></div>
      <div className="pbThree">{recent.slice(0, 3).map(row => <Card key={row.id} row={row} />)}</div>
    </section>}
    <Learn own={rows.filter(row => !row.robo).length} onOpen={onOpen} />
    <Popular onOpen={onOpen} />
  </div>
}
