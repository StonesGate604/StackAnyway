import { useEffect, useRef, useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'
import { Picture } from './Picture.jsx'
import { pictures } from './pictures.js'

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

// A small copy of the real whiteboard, with every note where it lies. Empty picture frames are left out.
function BoardCopy({ nodes: all, links }) {
  const nodes = all.filter(n => n.src !== pictures.blank)
  if (!nodes.length) return <span className="pbBlank">空白画布</span>
  const wide = n => n.w || 240, high = n => n.h || (n.type === 'picture' ? wide(n) * .7 : n.heading ? 60 : 190)
  const x = Math.min(...nodes.map(n => n.x)), y = Math.min(...nodes.map(n => n.y))
  const w = Math.max(...nodes.map(n => n.x + wide(n))) - x, h = Math.max(...nodes.map(n => n.y + high(n))) - y
  return <svg className="pbBoard" viewBox={`${x - 30} ${y - 30} ${w + 60} ${h + 60}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    {links.map(([a, b, from, to]) => {
      const [p, q] = [[a, from], [b, to]].map(([id, side]) => { const n = nodes.find(n => n.id === id); return n && [n.x + wide(n) * [.5, 1, .5, 0][side], n.y + high(n) * [0, .5, 1, .5][side]] })
      return p && q && <path key={a + b} d={`M${p}L${q}`} />
    })}
    {nodes.map(n => n.type === 'picture' && n.src
      ? <image key={n.id} href={n.src} x={n.x} y={n.y} width={wide(n)} height={high(n)} />
      : <foreignObject key={n.id} x={n.x} y={n.y} width={wide(n)} height={high(n)}><div className={cx('pbNote', n.heading && 'head')} style={n.type === 'textnode' || !n.color ? { background: 'none', color: 'inherit' } : { background: n.color }}>{n.text || n.title}</div></foreignObject>)}
  </svg>
}

export const Cover = ({ row }) => <span className="pbCover">{pictures[row.cover] ? <Picture id={row.cover} /> : <BoardCopy nodes={row.nodes} links={row.links} />}</span>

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
    <div className="pbFoot">
      <i title={`上次停在${page}`}><Icon name={icon} size={17} /></i>
      <div>
        {naming ? <input autoFocus defaultValue={row.title} maxLength={36} aria-label="项目名称" onFocus={e => e.target.select()} onBlur={rename} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.target.blur(); if (e.key === 'Escape') { e.target.value = row.title; e.target.blur() } }} />
          : <b title={row.title}>{row.title}</b>}
        <small>{page} · {ago(row.savedAt)}</small>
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
    <div className="pbBar"><h2>{title}</h2>{children}
      <div className="pbView" role="group" aria-label="显示方式">
        <button type="button" aria-pressed={!asRows} title="网格" aria-label="网格" onClick={() => choose(false)}><Icon name="Grid2X2" size={16} /></button>
        <button type="button" aria-pressed={asRows} title="列表" aria-label="列表" onClick={() => choose(true)}><Icon name="Rows" size={16} /></button>
      </div>
    </div>
    {rows.length ? <div className={asRows ? 'pbRows' : 'pbGrid'}>{rows.map(row => <Card key={row.id} row={row} />)}</div> : <p className="pbNone">还没有项目。回到主页，写一句想做什么。</p>}
  </section>
}

export function All({ rows, onOpen }) {
  const [by, setBy] = useState('time')
  const sorted = by === 'time' ? rows : [...rows].sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
  return <>
    <div className="pbTop"><h1>全部项目</h1><button type="button" className="pbDo" onClick={() => onOpen('trash')}><Icon name="Trash2" size={16} />回收站</button><button type="button" className="pbDo main" onClick={() => onOpen('home')}><Icon name="Plus" size={16} />新建</button></div>
    <List rows={sorted} title={`${rows.length} 个`}>
      <label className="pbPick">排序<select value={by} onChange={e => setBy(e.target.value)}><option value="time">最近编辑</option><option value="name">名称</option></select></label>
    </List>
  </>
}

export function Trash({ onOpen }) {
  const rows = list().rows().filter(row => row.trashedAt)
  const [sure, setSure] = useState('')
  return <>
    <div className="pbTop"><button type="button" className="pbBack" onClick={() => onOpen('all')}><Icon name="ArrowLeft" size={17} />全部项目</button><h1>回收站</h1></div>
    {rows.length ? <div className="pbRows pbTrash">{rows.map(row => <article key={row.id} className="pbCard">
      <span className="pbOpen"><Cover row={row} /></span>
      <div className="pbFoot"><div><b>{row.title}</b><small>{sure === row.id ? '永久删除后不能恢复' : `${new Date(row.trashedAt).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}移到这里`}</small></div>
        {sure === row.id ? <><button type="button" className="pbDo bad" onClick={() => list().erase(row.id)}>永久删除</button><button type="button" className="pbDo" autoFocus onClick={() => setSure('')}>取消</button></>
          : <><button type="button" className="pbDo" onClick={() => { list().restore(row.id); engine.notify(`${row.title}已恢复`) }}>恢复</button><button type="button" className="pbDo" onClick={() => setSure(row.id)}>永久删除…</button></>}
      </div>
    </article>)}</div> : <p className="pbNone">回收站是空的。</p>}
  </>
}
