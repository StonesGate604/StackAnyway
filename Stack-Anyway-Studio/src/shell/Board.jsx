import { memo } from 'react'
import { useStudio } from '../bridge.js'
import { Command, Icon, IconCommand, cx } from '../lib/ui.jsx'
import BoardWelcome from './BoardWelcome.jsx'

const tools = [
  ['select', 'MousePointer2', '选择 / 框选 (V)'],
  ['hand', 'Hand', '平移 (H / 空格)'],
  null,
  ['add', 'Note', '便签 (N)'],
  ['text', 'Type', '文字 (T)'],
  ['shapes', 'Shapes', '图形 (R / O)'],
  ['link', 'ArrowPath', '连线 (L)'],
  ['ink', 'Pen', '画笔 (P)'],
  ['lasso', 'Lasso', '圈选参考区域 (A)'],
  ['pic', 'Image', '插入图片或 3D 模型'],
  ['addShot', 'Clapperboard', '插入分镜'],
  ['modelEntry', 'Box', '导入 3D 模型'],
  null,
  ['list', 'Layers', '画布对象'],
]

function Dock() {
  const { mode, hist = [], future = [] } = useStudio()
  return <div className="canvasDock">
    <div className="tools island" role="toolbar" aria-label="画布工具">
      {tools.map((tool, i) => {
        if (!tool) return <hr key={i} />
        const [run, icon, title] = tool
        const active = run === mode || run === 'shapes' && mode === 'shape'
        return <IconCommand key={run} run={run} icon={icon} title={title} size={20} className={cx('icon', active && 'active')} />
      })}
    </div>
    <div className="boardActions island">
      <Command run="undo" className="icon" id="undo" title="撤销 (Ctrl+Z)" disabled={!hist.length}><Icon name="Undo2" size={19} /></Command>
      <Command run="redo" className="icon" id="redo" title="重做 (Ctrl+Shift+Z)" disabled={!future.length}><Icon name="Redo2" size={19} /></Command>
    </div>
  </div>
}

// The notes, wires and floating menus inside are still drawn by the engine (board.js).
export default memo(function Board() {
  return <main id="board">
    <div id="world">
      <svg id="regions" width="1" height="1" /><svg id="edges" width="1" height="1" />
      <div id="nodes" /><div id="edgeCaptions" /><div id="flags" /><div id="regionsBar" />
      <svg id="loopPreview" width="1" height="1" />
    </div>
    <div className="island" id="ideaHead"><button data-c="inspectAI" id="inspectAI" aria-expanded="false" aria-controls="ideaPopup" /></div>
    <div id="ideaPopup" className="island" hidden role="region" />
    <div id="guideBar" hidden />
    <BoardWelcome />
    <Dock />
    <div className="zoom island">
      <Command run="minus" className="icon" title="缩小"><Icon name="Minus" size={19} /></Command>
      <Command run="original" id="ratio" title="恢复 100%" />
      <Command run="plus" className="icon" title="放大"><Icon name="Plus" size={19} /></Command>
      <i className="sep" />
      <Command run="fit" className="icon" title="适应画布 (F)"><Icon name="Scan" size={19} /></Command>
    </div>
    <div className="help island"><Command run="help" className="icon" title="操作帮助 (?)"><Icon name="CircleHelp" size={19} /></Command></div>
    <div id="objectMenu" className="island" hidden /><div id="colorMenu" className="island" hidden /><div id="shapeMenu" className="island" hidden />
    <div className="box" hidden />
  </main>
})
