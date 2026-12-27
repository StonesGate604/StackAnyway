import { useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'
import { modules, states, works } from './works.js'
import { pictures } from './pictures.js'

// Modules go into the person's own designs. RoboCam is where most of them come from.
export const targets = rows => rows.filter(row => !row.robo)
export const kindOf = id => id.startsWith('sample-') ? id.slice(7) : ''
// [rank, words, colour]. A project without sizes and power has nothing to check against yet.
export function fitOf(key, id) {
  const fit = modules[key][kindOf(id)]
  return !fit ? [3, '还不能核对', '#aeb4bf'] : fit.no ? [2, '不合适', '#f33442'] : fit.fix.length ? [1, `要改 ${fit.fix.length} 处`, '#ff794d'] : [0, '能直接用', '#3bd27c']
}

export function WorkCard({ work, into, onOpen }) {
  const fit = into && work.module ? fitOf(work.key, into) : null
  const open = () => work.module || work.id === 'robo' ? onOpen('work', work.id) : engine.notify('整机里目前只有 RoboCam 能打开，这件是示意')
  return <article className={cx('pbCard', 'pbWork', fit?.[0] === 2 && 'no')}>
    <button type="button" className="pbOpen" onClick={open} aria-label={work.name}><span className="pbCover"><img src={pictures[work.id]} alt="" draggable="false" /></span></button>
    <div className="pbFoot"><div><b>{work.name}</b><small>{work.facts.at(work.module ? -1 : 0)}</small></div>{fit ? <em style={{ '--c': fit[2] }}>{fit[1]}</em> : <em>{states[work.state]}</em>}</div>
  </article>
}

const kinds = ['全部', '模块', '整机']
export function Community({ rows, into, setInto, onOpen }) {
  const [kind, setKind] = useState('全部'), [state, setState] = useState('')
  const mine = targets(rows), project = mine.find(row => row.id === into)
  const shown = works.filter(w => state === '' || w.state === +state)
  const parts = shown.filter(w => w.module), whole = shown.filter(w => !w.module)
  if (project) parts.sort((a, b) => fitOf(a.key, into)[0] - fitOf(b.key, into)[0])
  const group = (name, items) => items.length > 0 && kind !== (name === '模块' ? '整机' : '模块') && <section className="pbList">
    <div className="pbBar"><h2>{name}</h2>{name === '整机' && <small>打开后，可以只拿走其中一个模块</small>}</div><div className="pbGrid">{items.map(w => <WorkCard key={w.id} work={w} into={project?.id} onOpen={onOpen} />)}</div></section>
  const none = !(kind !== '整机' && parts.length) && !(kind !== '模块' && whole.length)
  return <>
    <div className="pbTop"><h1>拿一个做好的模块，放进你的项目</h1></div>
    <div className="pbChips">
      <div role="group" aria-label="种类">{kinds.map(k => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)}>{k}</button>)}</div>
      <label className="pbPick">验证<select value={state} onChange={e => setState(e.target.value)}><option value="">不限</option>{[2, 1, 0].filter(i => works.some(w => w.state === i)).map(i => <option key={i} value={i}>{states[i]}</option>)}</select></label>
      <label className="pbPick into">放进<select value={project ? into : ''} onChange={e => setInto(e.target.value)}><option value="">先不选项目</option>{mine.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></label>
    </div>
    {group('模块', parts)}
    {group('整机', whole)}
    {none && <p className="pbNone">没有找到。去掉一个条件试试。</p>}
    <p className="pbFine">作品、价格和核对结果均为示意，RoboCam 的数据来自原型。</p>
  </>
}
