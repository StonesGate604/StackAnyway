import { useEffect, useLayoutEffect, useRef } from 'react'
import { engine } from '../bridge.js'
import { usage } from '../lib/usage.js'
import { Icon } from '../lib/ui.jsx'

// Rows are [command, icon, label, keys, disabled]. null draws a line.
function rows(type, avatar, demo) {
  const { stage, hist, future, sel, by, selectedLink, objectClipboard, S } = engine
  if (type === 'profile') return [
    ['picture', 'Image', '更换头像'],
    ...(avatar.picture ? [['resetPicture', 'Undo2', '恢复默认头像']] : []),
    null,
    ...(demo ? [['projects', 'FolderOpen', '返回全部项目']] : []),
    ['help', 'CircleHelp', '操作帮助'],
    ...(demo ? [null, ['demoControls', demo.shown ? 'EyeOff' : 'Eye', demo.shown ? '隐藏演示控件' : '显示演示控件', 'Ctrl \\']] : []),
  ]
  if (type === 'file') return [
    ['new', 'Plus', '新建项目'],
    ['projects', 'FolderOpen', '返回全部项目'],
    ['rename', 'PenLine', '重命名项目'],
    null,
    ['snapshot', 'GitBranch', '保存当前版本'],
    ['history', 'History', '版本历史'],
    null,
    ...(stage === 'canvas' ? [['pic', 'Image', '导入图片'], ['modelEntry', 'Box', '导入 3D 模型']] : []),
    ['example', 'Lightbulb', '从零构思 RoboCam'],
  ]
  const actions = [
    ['undo', 'Undo2', '撤销', 'Ctrl Z', !hist.length],
    ['redo', 'Redo2', '重做', 'Ctrl ⇧ Z', !future.length],
    null,
  ]
  const duration = ['duration', 'SlidersHorizontal', '调整反馈时长']
  if (stage === 'design') return [...actions, ['refs', 'Paperclip', '编辑引用素材'], duration]
  if (stage === 'engine') return [...actions, duration, ['pin', 'Cpu', '调整引脚'], ['wall', 'WallThick', '调整外壳壁厚']]
  if (stage === 'ship') return [...actions, ['engine', 'Cpu', '返回工程调整']]
  const selection = sel.map(by).filter(Boolean)
  const empty = !selection.length
  const edge = empty && selectedLink >= 0
  return [
    ...actions,
    ['copyNodes', 'Copy', '复制', 'Ctrl C', empty],
    ['pasteNodes', 'FileText', '粘贴', 'Ctrl V', !objectClipboard],
    ['duplicate', 'CopyPlus', '创建副本', 'Ctrl D', empty],
    [edge ? 'deleteEdge' : 'deleteNode', 'Trash2', edge ? '删除连线' : '删除', 'Del', empty && !edge],
    null,
    ['selectAll', 'SquareDashedMousePointer', '全选', 'Ctrl A', !S.nodes.length],
    ['group', 'Group', selection[0]?.group ? '取消编组' : '编组', 'Ctrl G', selection.length < 2],
    ['fit', 'Scan', '适应画布', 'F'],
  ]
}

const UsageSummary = () => <>
  <div className="quotaSummary" role="group" aria-label="Token 用量（演示）">
    <div>Token 用量 <span>演示</span><strong>{usage.percent}%</strong></div>
    <div className="usageTrack" aria-hidden="true"><i style={{ width: usage.percent + '%' }} /></div>
    <p>已用 {usage.text}</p>
  </div>
  <hr role="separator" />
</>

export default function AppMenu({ type, owner, last, avatar, demo, onOpen, onClose }) {
  const menu = useRef(null)
  const buttons = () => [...menu.current.querySelectorAll('button:enabled')]
  const close = restore => {
    onClose()
    if (restore) owner.focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    engine.hideMenus()
    const box = menu.current, rect = owner.getBoundingClientRect()
    const top = rect.bottom + (type === 'profile' ? 8 : 5)
    const left = type === 'profile' ? rect.right - box.offsetWidth : rect.left
    Object.assign(box.style, { top: top + 'px', maxHeight: innerHeight - top - 8 + 'px' })
    box.style.left = Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, left)) + 'px'
    buttons().at(last ? -1 : 0)?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const outside = e => { if (!menu.current.contains(e.target) && !owner.contains(e.target)) close() }
    // While a menu is open its keys do not reach the canvas.
    const keys = e => {
      e.stopPropagation()
      if (e.key === 'Tab') return close(true)
      if (e.key === 'Escape') { e.preventDefault(); return close(true) }
      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
      e.preventDefault()
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const triggers = [...document.querySelectorAll('header [data-menu]')]
        if (!triggers.includes(owner)) return
        const next = triggers.at((triggers.indexOf(owner) + (e.key === 'ArrowRight' ? 1 : -1)) % triggers.length)
        return onOpen({ type: next.dataset.menu, owner: next })
      }
      const list = buttons(), at = list.indexOf(document.activeElement)
      list.at(e.key === 'Home' ? 0 : e.key === 'End' ? -1 : (at + (e.key === 'ArrowDown' ? 1 : -1)) % list.length)?.focus()
    }
    const leave = () => close()
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('keydown', keys, true)
    window.addEventListener('resize', leave)
    window.addEventListener('blur', leave)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('keydown', keys, true)
      window.removeEventListener('resize', leave)
      window.removeEventListener('blur', leave)
    }
  }, [owner])

  function choose(command) {
    close(true)
    if (command === 'picture') avatar.picker.current.click()
    else if (command === 'resetPicture') avatar.reset()
    else if (command === 'demoControls') demo.toggle()
    else if (command === 'rename') {
      engine.run('project')
      document.querySelector('#rename').select()
    } else engine.run(command)
  }
  return <div id="appMenu" role="menu" ref={menu} aria-label={owner.getAttribute('aria-label') || owner.textContent}>
    {type === 'profile' && <UsageSummary />}
    {rows(type, avatar, demo).map((row, i) => {
      if (!row) return <hr key={i} role="separator" />
      const [command, icon, label, keys, disabled] = row
      return <button key={command} type="button" tabIndex={-1} role="menuitem" data-option={command} disabled={disabled} onClick={() => choose(command)}><Icon name={icon} size={16} />{label}{keys && <kbd>{keys}</kbd>}</button>
    })}
  </div>
}
