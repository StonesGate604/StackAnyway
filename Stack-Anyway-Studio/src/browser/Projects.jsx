import { useEffect, useRef, useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, Markup, cx } from '../lib/ui.jsx'
import { Picture } from './Picture.jsx'
import Start from './Start.jsx'

export const pages = { canvas: ['Whiteboard', '白板'], engine: ['Bench', '工作台'], ship: ['Carton', '交付'] }
const list = () => engine.projectList

function ago(time) {
  if (!time) return '示例'
  const minutes = Math.floor((Date.now() - time) / 60000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} 小时前`
  return minutes < 43200 ? `${Math.floor(minutes / 1440)} 天前` : `${Math.floor(minutes / 43200)} 个月前`
}

export const Cover = ({ row }) => <span className="pbCover"><Picture id={row.cover} /></span>

// What can be done to a whole project. Opening is the card itself.
function Menu({ row, onRename, onClose }) {
  const box = useRef(null)
  useEffect(() => {
    box.current.querySelector('button').focus()
    const away = e => { if (!box.current.parentElement.contains(e.target)) onClose() }
    document.addEventListener('pointerdown', away, true)
    return () => document.removeEventListener('pointerdown', away, true)
  }, [])
  const keys = e => {
    const all = [...box.current.querySelectorAll('button')], i = all.indexOf(document.activeElement)
    if (e.key === 'Escape') onClose(true)
    else if (e.key === 'ArrowDown') all[(i + 1) % all.length].focus()
    else if (e.key === 'ArrowUp') all.at(i - 1).focus()
    else return
    e.preventDefault()
  }
  const act = (icon, name, run) => <button type="button" role="menuitem" onClick={() => { onClose(true); run() }}><Icon name={icon} size={16} />{name}</button>
  return <div className="pbMenu" role="menu" ref={box} onKeyDown={keys} aria-label={row.title}>
    {act('PenLine', '重命名', onRename)}
    {act('CopyPlus', '创建副本', () => list().duplicate(row.id))}
    {act('Star', row.starred ? '取消星标' : '加星标', () => list().star(row.id))}
    <hr />
    {act('Trash2', '移到回收站', () => { list().trash(row.id); engine.notify(`${row.title}已移到回收站`) })}
  </div>
}

// What the team has to say about a project, on its card. A question opens over the card and is
// answered there. Anything else opens the project.
export const words = { ask: '等你决定', work: '正在做', done: '做完了' }
export const says = n => (n.who > 0 ? engine.roles[n.who] + '：' : '') + n.text
function News({ row }) {
  const { news: n, id } = row
  const [open, setOpen] = useState(false)
  const tag = useRef(null), box = useRef(null)
  const close = back => { setOpen(false); if (back) tag.current?.focus() }
  useEffect(() => {
    if (!open) return
    box.current.querySelector('.pbActs button').focus()
    const away = e => { if (!box.current.contains(e.target) && !tag.current.contains(e.target)) close() }
    document.addEventListener('pointerdown', away, true)
    return () => document.removeEventListener('pointerdown', away, true)
  }, [open])
  return <>
    <span className={cx('pbNews', n.state)} aria-live="polite">
      <button type="button" ref={tag} data-news={id} title={says(n)} aria-label={`${row.title}，${words[n.state]}。${says(n)}`} aria-expanded={n.options ? open : undefined} onClick={() => n.options ? setOpen(!open) : list().enter(id)}>{n.label || words[n.state]}</button>
      {n.state === 'done' && <button type="button" onClick={() => list().dismiss(id)} aria-label="知道了，收起" title="知道了，收起"><Icon name="X" size={14} /></button>}
    </span>
    {open && n.options && <div className="pbQuestion" ref={box} role="dialog" aria-label={row.title} onKeyDown={e => e.key === 'Escape' && close(true)}>
      <div><Markup className="pbFace" html={engine.portrait(n.who, 'tiny')} /><span><small>{row.title} · {engine.roles[n.who]}</small><b>{n.text}</b></span></div>
      <div className="pbActs">{n.options.map(([name, cost], i) => <button key={name} type="button" onClick={() => { close(); list().decide(id, i) }}>{name}<small>{cost}</small></button>)}
        <button type="button" className="quiet" onClick={() => list().enter(id)}>打开项目</button></div>
    </div>}
  </>
}

export function Card({ row }) {
  const [menu, setMenu] = useState(false), [naming, setNaming] = useState(false)
  const more = useRef(null)
  const [icon, page] = pages[row.page]
  const rename = e => {
    const title = e.target.value.trim()
    setNaming(false)
    if (title && title !== row.title) list().rename(row.id, title)
  }
  return <article className={cx('pbCard', menu && 'open')}>
    <button type="button" className="pbOpen" onClick={() => list().enter(row.id)} aria-label={`打开${row.title}，上次停在${page}`}><Cover row={row} /></button>
    {row.news && <News row={row} />}
    <div className="pbFoot">
      <i title={`上次停在${page}`}><Icon name={icon} size={17} /></i>
      <div>
        {naming ? <input autoFocus defaultValue={row.title} maxLength={36} aria-label="项目名称" onFocus={e => e.target.select()} onBlur={rename} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.target.blur(); if (e.key === 'Escape') { e.target.value = row.title; e.target.blur() } }} />
          : <b title={row.title}>{row.title}</b>}
        {row.news ? <small title={says(row.news)}>{row.news.text}</small> : <small>{page} · {ago(row.savedAt)}</small>}
      </div>
      <button type="button" className={cx('pbStar', row.starred && 'on')} aria-pressed={row.starred} title={row.starred ? '取消星标' : '加星标'} aria-label={row.starred ? '取消星标' : '加星标'} onClick={() => list().star(row.id)}><Icon name="Star" size={16} /></button>
      <span className="pbMore">
        <button type="button" ref={more} title="更多操作" aria-label={`${row.title}的更多操作`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="MoreHorizontal" size={16} /></button>
        {menu && <Menu row={row} onRename={() => setNaming(true)} onClose={back => { setMenu(false); if (back) more.current?.focus() }} />}
      </span>
    </div>
  </article>
}

const saved = () => { try { return localStorage.getItem('stack-anyway-v2:project-view') === 'rows' } catch { return false } }
function List({ rows, title, children }) {
  const [asRows, setAsRows] = useState(saved)
  const choose = on => {
    setAsRows(on)
    try { localStorage.setItem('stack-anyway-v2:project-view', on ? 'rows' : 'grid') } catch {}
  }
  return <section className="pbList">
    <div className="pbBar"><h2>{title}</h2><small>{rows.length} 个</small>{children}
      <div className="pbView" role="group" aria-label="显示方式">
        <button type="button" aria-pressed={!asRows} title="网格" aria-label="网格" onClick={() => choose(false)}><Icon name="Grid2X2" size={16} /></button>
        <button type="button" aria-pressed={asRows} title="列表" aria-label="列表" onClick={() => choose(true)}><Icon name="Rows" size={16} /></button>
      </div>
    </div>
    {rows.length ? <div className={asRows ? 'pbRows' : 'pbGrid'}>{rows.map(row => <Card key={row.id} row={row} />)}</div> : <p className="pbNone">还没有项目。在上面写一句想做什么。</p>}
  </section>
}

// The first page. Projects that wait for an answer come first.
const waits = row => row.news?.state === 'ask'
export function All({ rows }) {
  const [by, setBy] = useState('time')
  const sorted = [...rows].sort(by === 'time' ? (a, b) => waits(b) - waits(a) : (a, b) => a.title.localeCompare(b.title, 'zh-CN'))
  return <div className="pbAll">
    <Start rows={rows} />
    <List rows={sorted} title="全部项目">
      <label className="pbPick">排序<select value={by} onChange={e => setBy(e.target.value)}><option value="time">最近编辑</option><option value="name">名称</option></select></label>
    </List>
  </div>
}

export function Trash() {
  const rows = list().rows().filter(row => row.trashedAt)
  const [sure, setSure] = useState('')
  return <>
    <div className="pbTop"><h1>回收站</h1></div>
    {rows.length ? <div className="pbRows pbTrash">{rows.map(row => <article key={row.id} className="pbCard">
      <span className="pbOpen"><Cover row={row} /></span>
      <div className="pbFoot"><div><b>{row.title}</b><small>{sure === row.id ? '永久删除后不能恢复' : `${new Date(row.trashedAt).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}移到这里`}</small></div>
        {sure === row.id ? <><button type="button" className="pbDo bad" onClick={() => list().erase(row.id)}>永久删除</button><button type="button" className="pbDo" autoFocus onClick={() => setSure('')}>取消</button></>
          : <><button type="button" className="pbDo" onClick={() => { list().restore(row.id); engine.notify(`${row.title}已恢复`) }}>恢复</button><button type="button" className="pbDo" onClick={() => setSure(row.id)}>永久删除…</button></>}
      </div>
    </article>)}</div> : <p className="pbNone">回收站是空的。</p>}
  </>
}
