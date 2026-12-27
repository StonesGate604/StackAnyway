import { useState } from 'react'
import { useStudio } from '../bridge.js'
import { Command } from '../lib/ui.jsx'

// Choose one side for each module. The rules live in version-merge.js.
export default function Merge({ seq }) {
  const { versionMerge } = useStudio()
  const [from, setFrom] = useState(seq)
  const [taken, setTaken] = useState([])
  const [outdated, setOutdated] = useState(false)
  const plan = versionMerge.plan(from)
  if (!plan) return <p>没有可以合并的分支。</p>
  const { base, source, sources, dirty, modules } = plan
  const chosen = modules.filter(m => m.differs && taken.includes(m.key)).map(m => m.key)
  const names = modules.filter(m => chosen.includes(m.key)).map(m => m.name).join('、')

  function pick(key, theirs) {
    setOutdated(false)
    setTaken(theirs ? [...taken, key] : taken.filter(k => k !== key))
  }
  function submit() {
    if (versionMerge.apply(plan, chosen)) return
    setTaken([])
    setOutdated(true)
  }
  const option = (m, theirs) => <label className="vmOption">
    <input type="radio" name={'vm-' + m.key} value={theirs ? 1 : 0} checked={taken.includes(m.key) === theirs} onChange={() => pick(m.key, theirs)} aria-label={`${m.name} · ${(theirs ? source : base).name}`} />
    <span>{(theirs ? m.theirs : m.ours).map((text, i) => <span key={i}>{text}</span>)}</span></label>
  return <>
    <div className="vmGrid">
      <div className="vmRow vmHead"><strong>模块</strong>
        <div><small>合并到当前分支</small><b>{base.name}{dirty ? ' · 草稿' : ' · #' + base.seq}</b></div>
        <div><small>来源分支</small><select aria-label="来源分支" id="vmSource" value={source.seq} onChange={e => { setFrom(+e.target.value); setTaken([]) }}>
          {sources.map(s => <option key={s.seq} value={s.seq}>{s.name} · #{s.seq}</option>)}</select></div>
      </div>
      {modules.map(m => <div key={m.key} className="vmRow" role="group" aria-label={m.name}>
        <strong>{m.name}</strong>{m.differs ? <>{option(m, false)}{option(m, true)}</> : <small>两边相同</small>}</div>)}
    </div>
    <div className="vmNotice" role="status">{outdated ? '版本已更新，请重新核对各模块。'
      : !chosen.length ? modules.some(m => m.differs) ? '逐行选择要保留的方案。默认沿用当前分支。' : '这两个分支的可合并内容相同。'
        : <><b>从「{source.name}」采用{names}</b><span>{dirty && '先保存当前草稿。'}在「{base.name}」生成新版本，来源分支保持不变。{versionMerge.advice(plan, chosen)}</span></>}</div>
    <div className="vmButtons"><Command run="history" className="wide">取消</Command><button type="button" className="main" id="vmSubmit" disabled={!chosen.length} onClick={submit}>合并为新版本</button></div>
  </>
}
