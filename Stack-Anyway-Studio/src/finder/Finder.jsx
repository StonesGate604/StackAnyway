import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'
import { gather, handOver, match } from './results.js'

function Marked({ text, q }) {
  const words = q.split(/\s+/)
  // Keep the match in sight when a long note is cut off.
  const at = text.toLowerCase().indexOf(q.toLowerCase().split(/\s+/)[0])
  const shown = at > 26 ? '…' + text.slice(at - 12) : text
  const pattern = new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'i')
  return shown.split(pattern).map((s, i) => i % 2 ? <mark key={i}>{s}</mark> : s)
}

const Result = ({ row, q }) => <>
  <span className="fdIcon" style={row.hue ? { background: row.hue, color: row.hue === '#055aff' ? '#fff' : '#15171c' } : undefined}><Icon name={row.icon} size={18} /></span>
  <span className="fdText"><b className={cx(row.code && 'fdCode')}><Marked text={row.title} q={q} /></b>{row.note && <small><Marked text={row.note} q={q} /></small>}</span>
  <em>{row.kind}</em>
</>

const HandOver = ({ q, found, hint }) => <>
  <span className="fdIcon"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><rect x="3.5" y="4" width="3" height="10" rx="1.5" fill="currentColor" /><rect x="11.5" y="4" width="3" height="10" rx="1.5" fill="currentColor" /></svg></span>
  <span className="fdText"><b>{found && '都不是？'}把「{q}」交给小栈</b><small>{hint || '小栈会先看看能不能做，需要谁来做'}</small></span>
  <kbd>{found ? 'Ctrl Enter' : 'Enter'}</kbd>
</>

function Search({ onClose }) {
  const all = useMemo(gather, [])
  const [text, setText] = useState('')
  const [at, setAt] = useState(0)
  const list = useRef(null)
  const q = text.trim()
  const { shown, more } = useMemo(() => q ? match(all, q) : { shown: [], more: 0 }, [all, q])
  const hint = useMemo(() => q && engine.isRobo() ? engine.rcLab.foresee(q) : '', [q])
  const last = q ? shown.length : -1

  useLayoutEffect(() => { list.current.querySelector('#fd' + at)?.scrollIntoView({ block: 'nearest' }) }, [at, q])
  function take(i) {
    if (i > last) return
    onClose()
    if (i === last) handOver(q)
    else shown[i].open()
  }
  function keys(e) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (q) setAt((at + (e.key === 'ArrowDown' ? 1 : last)) % (last + 1))
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      if (q) take(e.ctrlKey || e.metaKey ? last : at)
    }
  }
  const option = i => ({ className: cx('fdRow', i === last && 'fdAsk'), role: 'option', id: 'fd' + i, 'aria-selected': i === at, onPointerMove: () => setAt(i), onClick: () => take(i) })
  return <>
    <div className="fdTop"><Icon name="Search" size={19} />
      <input type="text" id="finderText" autoFocus placeholder="搜索这个项目" role="combobox" aria-expanded="true" aria-controls="finderList" aria-autocomplete="list" aria-label="搜索这个项目" aria-activedescendant={q ? 'fd' + at : undefined}
        autoComplete="off" spellCheck="false" maxLength={80} value={text} onChange={e => { setText(e.target.value); setAt(0) }} onKeyDown={keys} /><kbd>Esc</kbd></div>
    <div id="finderList" role="listbox" aria-label="搜索结果" ref={list}>
      {!q ? <p className="fdNote">零件、便签、代码、约束、修改记录，只要项目里有，就能找到。</p> : <>
        {!shown.length && <p className="fdNote">这个项目里还没有「{q}」。</p>}
        {shown.map((row, i) => <div key={i} {...option(i)}><Result row={row} q={q} /></div>)}
        {more > 0 && <p className="fdNote fdMore">还有 {more} 条，多打几个字可以缩小范围。</p>}
        <div {...option(last)}><HandOver q={q} found={shown.length > 0} hint={hint} /></div>
      </>}
    </div>
  </>
}

// One search for the whole project. Words that find nothing become a request to 小栈, which
// makes the interface they need. Each result says where it lives and wears that colour.
export default function Finder({ open, onOpen, onClose }) {
  const box = useRef(null)
  useLayoutEffect(() => {
    if (open) {
      engine.hideMenus()
      box.current.showModal()
      box.current.querySelector('input').focus()
    } else if (box.current.open) box.current.close()
  }, [open])
  useEffect(() => {
    // Runs before the page's own shortcuts, which must not react to typing here.
    const keys = e => {
      if (engine.browsing) return
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (open) onClose()
        else if (!document.querySelector('#modal').open) onOpen()
      } else if (open && e.key === 'Escape') e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', keys, true)
    return () => window.removeEventListener('keydown', keys, true)
  }, [open])
  return <dialog id="finder" ref={box} aria-label="搜索这个项目" onClose={onClose} onClick={e => e.target === box.current && onClose()} onKeyDown={e => e.stopPropagation()}>
    {open && <Search onClose={onClose} />}
  </dialog>
}
