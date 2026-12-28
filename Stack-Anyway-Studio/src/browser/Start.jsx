import { useEffect, useRef } from 'react'
import { engine } from '../bridge.js'
import { Icon, Markup, cx } from '../lib/ui.jsx'
import { says, words } from './Projects.jsx'

const list = () => engine.projectList
const starters = ['做一个提醒老人吃药的药盒', '做一个会看天气的桌面摆件']
const order = ['ask', 'work', 'done']

// The team on the edge of the box. Whoever has something to do or to say stands up with a label
// that leads to the project's card, the rest only look over the edge.
const team = [6, 3, 4, 0, 2, 5, 1]
const Crew = ({ rows }) => {
  const news = rows.filter(row => row.news).sort((a, b) => order.indexOf(a.news.state) - order.indexOf(b.news.state))
  return <div className="pbCrew" role="group" aria-label="小栈和专家">{team.map(who => {
    const row = news.find(r => r.news.who === who), n = row?.news
    return <div key={who + (n?.state || '')} className={cx('pbOne', !who && 'lead', n ? n.state : who > 0 && 'idle')}>
      <Markup html={engine.portrait(who, who ? 'tiny' : 'hello', n?.state === 'work')} />
      {n && <button type="button" title={says(n)} aria-label={`${row.title}，${words[n.state]}。${says(n)}`} onClick={() => document.querySelector(`[data-news="${row.id}"]`)?.click()}>{n.label || words[n.state]}</button>}
    </div>
  })}</div>
}

// One low band above the projects: say what to make, and the project opens.
export default function Start({ rows }) {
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
  return <section className="pbStart" ref={ask}>
    <div className="pbAsk"><h1>你想做什么？</h1>
      <p>{starters.map(text => <button key={text} type="button" onClick={() => fill(text)}>{text}</button>)}</p></div>
    <div>
      <Crew rows={rows} />
      <div className="pbBox">
        <textarea ref={box} rows={1} maxLength={300} placeholder="说说最近哪件事让你觉得麻烦，或者想做的东西" aria-label="说说你想做什么" onInput={grow} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) start(e) }} />
        <div><button type="button" onClick={() => list().importModel()}><Icon name="Box" size={16} />导入 3D 模型</button><button type="button" onClick={() => list().blank()}><Icon name="Plus" size={16} />空白项目</button>
          <button type="button" className="go" onClick={start} aria-label="开始这个项目" title="开始这个项目"><Icon name="ArrowUp" size={18} /></button></div>
      </div>
    </div>
  </section>
}
