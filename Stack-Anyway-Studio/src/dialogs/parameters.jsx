import { useState } from 'react'
import { useStudio } from '../bridge.js'
import { Command, Icon, Pair, cx } from '../lib/ui.jsx'

const presets = { sec: [0.5, 1, 1.5, 2, 3, 5], pin: [2, 4, 8, 10, 12], wall: [1, 1.5, 2, 2.5, 3, 4] }
const notes = { sec: '保存后将同步更新交互方案、信号时序和固件。', pin: '在示例项目中切换逻辑引脚，仅供界面演示。', wall: '调整结构示意模型的边框厚度。' }

export function Parameter({ name }) {
  const { S, fields, state, change } = useStudio()
  const [title, unit, min, max, step] = fields[name]
  const [value, setValue] = useState(S[name])
  return <>
    <div className="snapshot"><small>{state()} · v{S.rev}</small><b id="val">{name === 'pin' ? 'GPIO ' + value : value.toFixed(1) + ' ' + unit}</b></div>
    <input type="range" id="seconds" min={min} max={max} step={step} value={value} aria-label={title} onChange={e => setValue(+e.target.value)} />
    <div className="row"><small>{min} {unit}</small><small>{max} {unit}</small></div>
    <div className="suggest">{presets[name].map(n => <button key={n} type="button" className={cx('pill', n === value && 'on')} onClick={() => setValue(n)}>{n}{name !== 'pin' && ' ' + unit}</button>)}</div>
    <p>{notes[name]}</p>
    <button type="button" className="main" onClick={() => change(name, value)}>查看变更</button>
    <Command run="close" className="wide">取消</Command>
  </>
}

export function Change({ name, value, affected }) {
  const { S, fields } = useStudio()
  const [title, unit] = fields[name]
  return <>
    <p>{title}</p>
    <div className="diff"><del>{S[name]} {unit}</del><Icon name="ArrowRight" size={19} /><b>{value} {unit}</b></div>
    {affected.map(([what, next]) => <Pair key={what} name={what}>{next}</Pair>)}
    <p>{S.confirmed ? `将创建 v${S.rev + 1} 草稿，需要重新确认与验证。` : '修改会同步到当前草稿。'}{name === 'sec' && '硬件引脚和结构保持不变。'}</p>
    <Command run="keep" className="main">保存当前版本并应用</Command>
    <Command run="continue" className="wide">直接应用</Command>
    <Command run="close" className="quiet">取消</Command>
  </>
}
