import { useEffect, useRef, useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, Markup, cx } from '../lib/ui.jsx'
import { LessonCard, Poster } from './Community.jsx'
import { lessons, works } from './works.js'
import { Card } from './Projects.jsx'

const list = () => engine.projectList
const starters = ['做一个提醒老人吃药的药盒', '做一个会看天气的桌面摆件']

// What the team has to say, questions first.
const order = ['ask', 'work', 'done'], words = { ask: '等你决定', work: '正在做', done: '做完了' }
const newsOf = rows => rows.filter(row => row.news).sort((a, b) => order.indexOf(a.news.state) - order.indexOf(b.news.state))
const says = n => (n.who > 0 ? engine.roles[n.who] + '：' : '') + n.text
const answer = id => document.querySelector(`[data-ask="${id}"] button`)?.focus()

// The team on the edge of the box. Whoever has something to do or to say stands up with a label,
// the rest only look over the edge. The label leads to the project, or to the question below.
const team = [6, 3, 4, 0, 2, 5, 1]
const Crew = ({ rows }) => {
  const news = newsOf(rows)
  return <div className="pbCrew" role="group" aria-label="小栈和专家">{team.map(who => {
    const row = news.find(r => r.news.who === who), n = row?.news
    return <div key={who + (n?.state || '')} className={cx('pbOne', !who && 'lead', n ? n.state : who > 0 && 'idle')}>
      <Markup html={engine.portrait(who, who ? 'tiny' : 'hello', n?.state === 'work')} />
      {n && <button type="button" title={says(n)} aria-label={`${row.title}，${words[n.state]}。${says(n)}`} onClick={() => n.options ? answer(row.id) : list().enter(row.id)}>{n.label || words[n.state]}</button>}
    </div>
  })}</div>
}

function Start({ rows }) {
  const box = useRef(null), ask = useRef(null)
  useEffect(() => { engine.installPortraitMotion(ask.current, box.current) }, [])
  const grow = () => { const t = box.current; t.style.height = ''; t.style.height = t.scrollHeight + 'px' }
  function start(e) {
    e.preventDefault()
    const text = box.current.value.trim()
    if (text) list().start(text)
    else box.current.focus()
  }
  const fill = text => { box.current.value = text; box.current.focus(); grow() }
  return <section className="pbAsk" ref={ask}>
    <h1>你想做什么？</h1>
    <Crew rows={rows} />
    <div className="pbBox">
      <textarea ref={box} rows={2} maxLength={300} placeholder="说说最近哪件事让你觉得麻烦，或者想做的东西" aria-label="说说你想做什么" onInput={grow} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) start(e) }} />
      <div><button type="button" onClick={() => list().importModel()}><Icon name="Box" size={16} />导入 3D 模型</button><button type="button" onClick={() => list().blank()}><Icon name="Plus" size={16} />空白项目</button>
        <button type="button" className="go" onClick={start} aria-label="开始这个项目" title="开始这个项目"><Icon name="ArrowUp" size={18} /></button></div>
    </div>
    <p>{starters.map(text => <button key={text} type="button" onClick={() => fill(text)}>{text}</button>)}</p>
  </section>
}

// The first question gets the room and its answers, everything else is one line.
function News({ rows }) {
  const news = newsOf(rows)
  if (!news.length) return null
  const ask = news.find(row => row.news.options), rest = news.filter(row => row !== ask)
  return <section className="pbNews" aria-live="polite">
    <div className="pbBar"><h2>小栈的进展</h2></div>
    {ask && <div className="pbQuestion" data-ask={ask.id}>
      <Markup className="pbFace" html={engine.portrait(ask.news.who, 'tiny')} />
      <div><small>{ask.title} · {engine.roles[ask.news.who]}</small><b>{ask.news.text}</b></div>
      <span className="pbActs">{ask.news.options.map(([name, cost], i) => <button key={name} type="button" onClick={() => list().decide(ask.id, i)}>{name}<small>{cost}</small></button>)}
        <button type="button" className="quiet" onClick={() => list().enter(ask.id)}>打开项目</button></span>
    </div>}
    {rest.length > 0 && <ul>{rest.map(({ id, title, news: n }) => <li key={id} className={n.state}>
      <button type="button" title={says(n)} onClick={() => list().enter(id)}><em>{n.label || words[n.state]}</em><b>{title}</b><span>{n.text}</span></button>
      {n.state === 'done' && <button type="button" className="quiet" onClick={() => list().dismiss(id)} aria-label="知道了，收起" title="知道了，收起"><Icon name="X" size={15} /></button>}
    </li>)}</ul>}
  </section>
}

// Learn it, then do it in the example. With more projects of one's own it folds to one line.
function Learn({ own, onOpen }) {
  const [open, setOpen] = useState(own < 4)
  return <section>
    <div className="pbBar"><h2>入门</h2><button type="button" className="pbDo" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '收起' : '展开'}<Icon name="ChevronDown" size={15} /></button></div>
    {open && <div className="pbLearn">{lessons.map(l => <LessonCard key={l.id} lesson={l} onOpen={onOpen} />)}</div>}
  </section>
}

// Only one work. Filters, kits and everything else are in the community itself.
const Popular = ({ onOpen }) => <section>
  <div className="pbBar"><h2>社区热门</h2><button type="button" className="pbDo" onClick={() => onOpen('community')}>更多<Icon name="ChevronRight" size={15} /></button></div>
  <Poster work={works.find(w => w.id === 'robo')} size="hero" onOpen={onOpen} />
</section>

export default function Home({ rows, onOpen }) {
  const recent = rows.filter(row => row.opened)
  return <div className="pbHome">
    <div className="pbFirst"><Start rows={rows} /><News rows={rows} /></div>
    {recent.length > 0 && <section>
      <div className="pbBar"><h2>继续上次</h2><button type="button" className="pbDo" onClick={() => onOpen('all')}>全部项目<Icon name="ChevronRight" size={15} /></button></div>
      <div className="pbRecent">{recent.slice(0, 6).map(row => <Card key={row.id} row={row} />)}</div>
    </section>}
    <Learn own={rows.filter(row => !row.robo && !row.sample).length} onOpen={onOpen} />
    <Popular onOpen={onOpen} />
  </div>
}
