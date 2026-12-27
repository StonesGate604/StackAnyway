import { useState } from 'react'
import { Icon, cx } from '../lib/ui.jsx'
import { boards, lessons, modules, states, works } from './works.js'
import { pictures } from './pictures.js'

// Modules go into the person's own designs. RoboCam is where most of them come from.
export const targets = rows => rows.filter(row => !row.robo)
export const kindOf = id => id.startsWith('sample-') ? id.slice(7) : ''
// [rank, words, colour]. A project without sizes and power has nothing to check against yet.
export function fitOf(key, id) {
  const fit = modules[key][kindOf(id)]
  return !fit ? [3, '还不能核对', '#aeb4bf'] : fit.no ? [2, '不合适', '#f33442'] : fit.fix.length ? [1, `要改 ${fit.fix.length} 处`, '#ff794d'] : [0, '能直接用', '#3bd27c']
}

export const byUse = (a, b) => b.used - a.used
const dots = ['#055aff', '#8b5cd6', '#0c8f6f', '#c2502b']
// Who made it, and how many projects have taken it.
export const By = ({ work }) => <small className="pbBy"><i style={{ background: work.by === 'Stack Anyway' ? '#181b22' : dots[work.by.charCodeAt(0) % dots.length] }}>{work.by[0]}</i>{work.by}<span>{work.used} 次使用</span></small>

// A work without a good enough picture shows a grey frame of the same size. kind picks a version
// that leaves room for words, or one for a wide frame.
export const Picture = ({ id, kind, alt = '' }) => {
  const src = pictures[id + '-' + kind] || pictures[id]
  return src ? <img src={src} alt={alt} draggable="false" /> : <span className="pbNoPicture"><Icon name="Image" size={22} /></span>
}

export function WorkCard({ work, into, onOpen, wide }) {
  const fit = into && work.kind === 'module' ? fitOf(work.key, into) : null
  return <article className={cx('pbCard', 'pbWork', fit?.[0] === 2 && 'no')}>
    <button type="button" className="pbOpen" onClick={() => onOpen('work', work.id)} aria-label={work.name}><span className="pbCover"><Picture id={work.id} kind={wide && 'wide'} /></span></button>
    <div className="pbFoot"><div><b>{work.name}</b><By work={work} /></div>{fit ? <em style={{ '--c': fit[2] }}>{fit[1]}</em> : work.kind !== 'kit' && <em>{states[work.state]}</em>}</div>
  </article>
}

// A cover with its words inside. size: big (two by two), wide, or nothing.
const Poster = ({ work, size, onOpen }) => <button type="button" className={cx('pbPoster', size)} onClick={() => onOpen('work', work.id)}>
  <Picture id={work.id} kind={size || 'poster'} />
  <span><b>{work.line}</b><small>{work.name}</small></span><By work={work} />
</button>

export const LessonCard = ({ lesson, onOpen, small }) => <button type="button" className={cx('pbLesson', small && 'small')} onClick={() => onOpen('lesson', lesson.id)}>
  <span className="pbCover shot"><img src={pictures['cover-' + lesson.id]} alt="" draggable="false" /></span><span><b>{lesson.name}</b><small>{lesson.about}</small><small>{lesson.steps.length} 步</small></span>
</button>

const find = id => works.find(w => w.id === id)
const featured = [['robo', 'big'], ['kit-eyes', 'wide'], ['lamp', ''], ['speaker', '']]
const kinds = [['', '全部'], ['module', '模块'], ['kit', '入门套件'], ['whole', '整机'], ['lesson', '教程']]
export function Community({ rows, into, setInto, onOpen }) {
  const [kind, setKind] = useState(''), [state, setState] = useState(''), [chip, setChip] = useState(''), [board, setBoard] = useState('')
  const mine = targets(rows), project = mine.find(row => row.id === into)
  const narrowed = state !== '' || chip || board
  const shown = works.filter(w => (state === '' || w.state === +state) && (!chip || w.chips.includes(chip)) && (!board || w.on.includes(board)))
  // The first look: a few picked works on top. Once something is chosen, only what matches.
  const open = !kind && !narrowed && !project
  const of = k => (!kind || kind === k) && shown.filter(w => w.kind === k && !(open && featured.some(([id]) => id === w.id)))
  const parts = of('module') || [], kits = of('kit') || [], whole = of('whole') || []
  parts.sort((a, b) => project ? fitOf(a.key, into)[0] - fitOf(b.key, into)[0] || byUse(a, b) : byUse(a, b))
  const taught = kind === 'lesson' || !kind && !narrowed
  const more = k => !kind && <button type="button" className="pbDo" onClick={() => setKind(k)}>更多<Icon name="ChevronRight" size={15} /></button>
  const choose = (value, set, name, any, options) => <label className="pbPick">{name}<select value={value} onChange={e => set(e.target.value)}><option value="">{any}</option>{options.map(o => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>)}</select></label>
  return <>
    <div className="pbTop"><h1>拿一个做好的模块，放进你的项目</h1><label className="pbPick into">放进<select value={project ? into : ''} onChange={e => setInto(e.target.value)}><option value="">先不选项目</option>{mine.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></label></div>
    <div className="pbChips">
      <div role="group" aria-label="种类">{kinds.map(([k, name]) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)}>{name}</button>)}</div>
      {kind !== 'lesson' && <>
        {choose(chip, v => { setChip(v); setBoard('') }, '芯片', '不限', Object.keys(boards))}
        {choose(board, setBoard, '设备', '不限', chip ? boards[chip] : Object.values(boards).flat())}
        {choose(state, setState, '验证', '不限', [[2, states[2]], [1, states[1]]])}

      </>}
    </div>
    {open && <section className="pbList pbPicked" aria-label="精选">{featured.map(([id, size]) => <Poster key={id} work={find(id)} size={size} onOpen={onOpen} />)}</section>}
    {parts.length > 0 && <section className="pbList"><div className="pbBar"><h2>模块</h2></div>
      <div className="pbGrid">{parts.map(w => <WorkCard key={w.id} work={w} into={project?.id} onOpen={onOpen} />)}</div></section>}
    {kits.length > 0 && <section className="pbList"><div className="pbBar"><h2>入门套件</h2><small>清单和第一步都备好了，照着就能亮起来</small></div>
      <div className={cx('pbKits', open && 'two')}>{kits.map(w => <Poster key={w.id} work={w} size="wide" onOpen={onOpen} />)}</div></section>}
    {whole.length > 0 && <section className="pbList"><div className="pbBar"><h2>整机</h2><small>打开后，可以只拿走其中一个模块</small>{open && more('whole')}</div>
      <div className={open ? 'pbMix' : 'pbGrid'}>{(open ? whole.slice(0, 3) : whole).map((w, i) => <WorkCard key={w.id} work={w} onOpen={onOpen} wide={open && !i} />)}</div></section>}
    {taught && <section className="pbList"><div className="pbBar"><h2>教程</h2></div>
      <div className="pbLearn"><LessonCard lesson={lessons[3]} onOpen={onOpen} /><div>{lessons.slice(0, 3).map(l => <LessonCard key={l.id} lesson={l} onOpen={onOpen} small />)}</div></div></section>}
    {!parts.length && !kits.length && !whole.length && !taught && <p className="pbNone">没有找到。去掉一个条件试试。</p>}
    <p className="pbFine">作者、使用次数、价格和核对结果均为示意，RoboCam 的数据来自原型。</p>
  </>
}
