import { useState } from 'react'
import { useStudio } from '../bridge.js'
import { Command } from '../lib/ui.jsx'
import { atMost } from '../lib/language.js'

export function References({ pending = [] }) {
  const { S, refs, saveReferences } = useStudio()
  const [ids, setIds] = useState(() => S.nodes.filter(n => n.type !== 'light' && (refs().includes(n) || pending.includes(n.id))).map(n => n.id))
  const [asked, setAsked] = useState(false)
  const toggle = (id, on) => setIds(on ? [...ids, id] : ids.filter(k => k !== id))
  // The order on the board is kept, because it is also the order in the brief.
  const chosen = S.nodes.map(n => n.id).filter(id => ids.includes(id))
  return <>
    <p>只把勾选的内容写入方案，其他探索留在画布上。</p>
    {S.nodes.filter(n => n.type !== 'light').map(n => <label key={n.id} className="tick">
      <input type="checkbox" name="ref" checked={ids.includes(n.id)} onChange={e => toggle(n.id, e.target.checked)} />
      <span>{n.title}<small>{(n.text || '图片').slice(0, atMost(52))}</small></span></label>)}
    <button type="button" className="main" onClick={() => chosen.length ? saveReferences(chosen) : setAsked(true)}>更新引用</button>
    <Command run="canvas" className="wide">返回画布</Command>
    {asked && !chosen.length && <p>请至少选一个素材</p>}
  </>
}

export function Help() {
  const { S } = useStudio()
  return <>
    <p>双击空白处写便签。拖动框选，按住 Shift 多选。选中后用浮动工具栏添加标签、调整权重，拖动圆点连线或拖动四角缩放。</p>
    <p>按 A 圈住素材的中心，松开后可为参考区域命名。点击区域名编辑，拖动它可一起移动素材。</p>
    <p>左上角「AI 上下文」可检查或排除素材。旁边的半圆按钮可切换构思强调色。右上角的太阳和月亮按钮可切换整个软件的浅色与深色外观。</p>
    <p>{S.boardEdition ? '滚轮上下浏览，Shift + 滚轮横移，Ctrl + 滚轮缩放。Home 回到最初的想法。' : '滚轮或双指捏合缩放。'}按住空格、中键或右键拖动平移。</p>
    <p>V　选择　 H　平移　 F　适应画布<br />N　便签　 T　文字　 L　连线<br />R　矩形　 O　圆形　 P　画笔<br />Ctrl + D 复制　 Ctrl + G 编组<br />Ctrl + Z 撤销　 Delete 删除<br />Ctrl + Shift + Z 重做</p>
    <p>这是本地交互原型。方案由示例规则生成，数据保存在本机浏览器。</p>
  </>
}
