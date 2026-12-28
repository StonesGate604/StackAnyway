import { engine } from '../bridge.js'
import { Cover } from './Projects.jsx'
import { LessonCard, WorkCard } from './Community.jsx'
import { GoodCard } from './Store.jsx'
import { goods } from './goods.js'
import { lessons, works } from './works.js'

// Search over every project and the community. Inside a project the studio's own search takes over.
export default function Results({ words, rows, onOpen, communityFirst }) {
  const q = words.toLowerCase(), has = text => text?.toLowerCase().includes(q)
  const projects = rows.flatMap(row => {
    if (has(row.title)) return [{ row }]
    const note = row.nodes.find(n => has(n.text) || has(n.title))
    return note ? [{ row, note: note.text || note.title }] : []
  })
  const found = works.filter(w => has([w.name, w.find, w.by, w.about, ...w.chips, ...w.on].join(' ')))
  const taught = lessons.filter(l => has([l.name, l.about, l.find].join(' ')))
  const sold = goods.filter(g => has([g.name, g.use, ...g.facts.flat()].join(' ')))
  const mine = projects.length > 0 && <section className="pbList"><div className="pbBar"><h2>我的项目</h2></div>
      <div className="pbHits">{projects.map(({ row, note }) => <button key={row.id} type="button" onClick={() => engine.projectList.enter(row.id)}><Cover row={row} /><span><b>{row.title}</b><small>{note ? '便签：' + note.slice(0, 60) : '项目名称'}</small></span></button>)}</div></section>
  const theirs = found.length > 0 && <section className="pbList"><div className="pbBar"><h2>社区</h2></div><div className="pbGrid">{found.map(w => <WorkCard key={w.id} work={w} onOpen={onOpen} />)}</div></section>
  const learn = taught.length > 0 && <section className="pbList"><div className="pbBar"><h2>教程</h2></div><div className="pbLearn">{taught.map(l => <LessonCard key={l.id} lesson={l} onOpen={onOpen} />)}</div></section>
  const store = sold.length > 0 && <section className="pbList"><div className="pbBar"><h2>商城</h2></div><div className="pbGrid">{sold.map(g => <GoodCard key={g.id} item={g} onOpen={onOpen} />)}</div></section>
  return <>
    <div className="pbTop"><h1>搜索「{words}」</h1></div>
    {communityFirst ? <>{theirs}{mine}</> : <>{mine}{theirs}</>}
    {store}
    {learn}
    {!projects.length && !sold.length && !found.length && !taught.length && <p className="pbNone">项目、社区和商城里都没有。换个词试试。</p>}
  </>
}
