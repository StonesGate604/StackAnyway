import { engine } from '../bridge.js'
import { Cover } from './Projects.jsx'
import { WorkCard } from './Community.jsx'
import { works } from './works.js'

// Search over every project and the community. Inside a project the studio's own search takes over.
export default function Results({ words, rows, onOpen, communityFirst }) {
  const q = words.toLowerCase(), has = text => text?.toLowerCase().includes(q)
  const projects = rows.flatMap(row => {
    if (has(row.title)) return [{ row }]
    const note = row.nodes.find(n => has(n.text) || has(n.title))
    return note ? [{ row, note: note.text || note.title }] : []
  })
  const found = works.filter(w => has(w.name + w.find + w.facts.join('')))
  const mine = projects.length > 0 && <section className="pbList"><div className="pbBar"><h2>项目</h2></div>
      <div className="pbHits">{projects.map(({ row, note }) => <button key={row.id} type="button" onClick={() => engine.projectList.enter(row.id)}><Cover row={row} /><span><b>{row.title}</b><small>{note ? '便签：' + note.slice(0, 60) : '项目名称'}</small></span></button>)}</div></section>
  const theirs = found.length > 0 && <section className="pbList"><div className="pbBar"><h2>社区</h2></div><div className="pbGrid">{found.map(w => <WorkCard key={w.id} work={w} onOpen={onOpen} />)}</div></section>
  return <>
    <div className="pbTop"><h1>搜索「{words}」</h1></div>
    {communityFirst ? <>{theirs}{mine}</> : <>{mine}{theirs}</>}
    {!projects.length && !found.length && <p className="pbNone">项目和社区里都没有。换个词试试。</p>}
  </>
}
