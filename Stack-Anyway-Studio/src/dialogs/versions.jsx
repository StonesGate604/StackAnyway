import { useLayoutEffect, useRef, useState } from 'react'
import { engine, useStudio } from '../bridge.js'
import { Command, Icon, cx } from '../lib/ui.jsx'

const rowHeight = 68
const versionName = s => s.name || '旧记录'

// One lane per branch. A dashed line skips versions that have expired.
function Tree() {
  const { snaps, versionHead, branchTip, state } = useStudio()
  if (!snaps.length) return <p>保存第一个版本后，就可以从它创建不同的方案分支。</p>
  const lanes = [...new Set(snaps.map(s => s.branch ?? 0))].sort((a, b) => a - b)
  const gap = Math.min(19, 126 / Math.max(1, lanes.length - 1))
  const width = 28 + gap * (lanes.length - 1)
  const hue = s => s.branch == null ? 'var(--muted)' : 'var(--version-ink)'
  const x = s => 14 + lanes.indexOf(s.branch ?? 0) * gap
  const y = i => i * rowHeight + rowHeight / 2
  const parentRow = s => snaps.findIndex(t => t.seq === (s.via ?? s.parent))
  const mergeRow = s => s.merge ? snaps.findIndex(t => t.seq === s.merge.from) : -1

  return <div className="vhTree" style={{ '--rail': width + 'px' }}>
    <svg aria-hidden="true" width={width} height={snaps.length * rowHeight}>
      <g fill="none" strokeWidth="2">
        {snaps.map((s, i) => {
          const j = parentRow(s)
          if (j <= i) return null
          const a = x(s), b = x(snaps[j]), end = y(j)
          return <path key={s.seq} d={`M${a} ${y(i)} V${end - 32} C${a} ${end - 10} ${b} ${end - 22} ${b} ${end}`} stroke={hue(s)} strokeDasharray={s.via ? '4 4' : undefined} />
        })}
        {snaps.map((s, i) => {
          const j = mergeRow(s)
          if (j <= i) return null
          const a = x(s), b = x(snaps[j]), start = y(i)
          return <path key={s.seq} d={`M${a} ${start} C${a} ${start + 20} ${b} ${start + 14} ${b} ${start + 34} V${y(j)}`} stroke={hue(s)} />
        })}
      </g>
      {snaps.map((s, i) => {
        const here = s.seq === versionHead
        return <g key={s.seq} transform={`translate(${x(s)} ${y(i)})`} fill={hue(s)}>
          {here && <circle r="9" opacity=".22" />}
          {s.merge ? <rect x="-5" y="-5" width="10" height="10" rx="2" transform="rotate(45)" /> : <circle r={here ? 5.5 : 4.5} />}
        </g>
      })}
    </svg>
    {snaps.map(s => {
      const here = s.seq === versionHead
      const parent = snaps.find(t => t.seq === s.parent)
      const origin = s.merge ? ` · #${s.parent} + #${s.merge.from}` : s.via ? ` · 追溯至 #${s.via}` : parent && parent.branch !== s.branch ? ` · 源自 #${s.parent}` : ''
      const switchable = !here && branchTip(s)
      return <div key={s.seq} className={cx('vhRow', here && 'vhHere')} style={{ '--lane': hue(s) }}>
        <button className="vhView" data-c={'compare:' + s.seq} aria-current={here || undefined} title={`对比 #${s.seq} · ${versionName(s)} · ${s.label}`}>
          <span className="vhTitle"><b>{versionName(s)}</b><span>{s.label}</span>{here && <em>当前</em>}</span>
          <small>#{s.seq}{origin}　{s.time}　{s.data.sec} 秒 · {state(s.data)}</small>
        </button>
        {switchable && <Command run={'compare:' + s.seq} className="vhSwitch">切换分支<Icon name="ChevronRight" size={14} /></Command>}
        <button className="vhFork" data-c={'fork:' + s.seq} aria-label={`从 #${s.seq} 新建分支`} title={`从 #${s.seq} 新建分支`}><Icon name="GitBranch" size={15} />{!switchable && '新建分支'}</button>
      </div>
    })}
  </div>
}

export function History() {
  const { S, snaps, version, currentSnapshot, versionMerge } = useStudio()
  const list = useRef(null)
  const base = currentSnapshot()
  const branches = new Set(snaps.map(s => s.branch).filter(b => b != null)).size
  useLayoutEffect(() => {
    // Keep the current version in sight.
    const at = snaps.indexOf(base), box = list.current
    const reveal = () => { if ((at + 1) * rowHeight > box.clientHeight) box.scrollTop = at * rowHeight - box.clientHeight / 2 + rowHeight / 2 }
    const frame = requestAnimationFrame(reveal)
    return () => cancelAnimationFrame(frame)
  }, [base?.seq])
  return <>
    <div className="vhHeading">
      <div><b>{S.title}</b><small><Icon name="GitBranch" size={14} />{base?.name || '主线'} · {version()} · {S.sec} 秒</small></div>
      {versionMerge.choices().length > 0 && <Command run="merge" className="vhMerge"><Icon name="GitBranch" size={15} />合并分支</Command>}
      <Command run="snapshot" className="main"><Icon name="Plus" size={16} />保存版本</Command>
    </div>
    <div className="vhCaption"><h3>历史记录</h3><small>{branches} 条分支 · {snaps.length} 个版本</small></div>
    <div className="vhList" ref={list}><Tree /></div>
    <small className="vhFoot">{snaps.some(s => !s.name) && '旧记录未保存分支关系。'}{snaps.some(s => s.via) && '虚线表示中间版本已过期。'}本机最多保留 18 条记录。切换前自动保存改动。</small>
  </>
}

export function Branch({ from }) {
  const { snaps, nextBranchName, startBranch } = engine
  const [name, setName] = useState(nextBranchName)
  const field = useRef(null)
  function create() {
    const wanted = name.trim()
    field.current.setCustomValidity(!wanted ? '请输入分支名称' : snaps.some(s => s.name === wanted) ? '已有同名分支，请换个名称' : '')
    if (field.current.reportValidity()) startBranch(from.seq, wanted)
  }
  return <>
    <div className="snapshot"><small>起点 #{from.seq} · {versionName(from)} · {from.time}</small><b>{from.label}</b></div>
    <label>分支名称<input id="branchName" data-select ref={field} maxLength={24} autoComplete="off" value={name}
      onChange={e => { e.target.setCustomValidity(''); setName(e.target.value) }}
      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.stopPropagation(); create() } }} /></label>
    <p>将从这个版本继续编辑，原方案会保留。</p>
    <button type="button" className="main" onClick={create}>创建并切换</button>
    <Command run="history" className="wide">取消</Command>
  </>
}

function Origin({ version: { merge, parent, name } }) {
  return <div className="vhOrigin">
    <b>合并来源</b>
    <span>#{merge.from} · {merge.name}　{merge.taken.join('、')}</span>
    <span>#{parent} · {name}　{merge.kept.join('、') || '其余内容'}</span>
  </div>
}

export function Compare({ version }) {
  const { S, by, state, isRobo, versionHead, branchTip, currentSnapshot, powerRecord, toneName } = useStudio()
  const old = version.data
  const switchable = branchTip(version) && version.seq !== versionHead
  const changed = JSON.stringify(old) !== JSON.stringify(S)
  const power = s => { const p = powerRecord(s); return p ? `${p.name}电池 ${p.mAh} mAh` : '外接 5 V' }
  const rows = [
    ['项目', old.title, S.title],
    ['时长', old.sec + ' 秒', S.sec + ' 秒'],
    ['输出', 'GPIO ' + old.pin, 'GPIO ' + S.pin],
    ['壁厚', old.wall + ' mm', S.wall + ' mm'],
    ['状态', state(old), state()],
    ...(isRobo() ? [['供电', power(old), power(S)], ['灯色', toneName(old), toneName(S)]] : []),
    ['引用素材', old.refs.length, S.refs.length],
    ['素材数量', old.nodes.length, S.nodes.length],
    ['需求', old.nodes.find(n => n.id === 'a')?.text || '—', by('a')?.text || '—'],
  ]
  return <>
    <p>#{version.seq} · {versionName(version)} · {version.label} · {version.time}</p>
    {version.merge && <Origin version={version} />}
    <div className="comparison"><b /><b>#{version.seq} · v{old.rev}</b><b>当前 · v{S.rev}</b>
      {rows.map(([name, before, now]) => <Row key={name} name={name} before={before} now={now} />)}</div>
    <p>切换时恢复素材、参数和验证记录，项目对话保持不变。</p>
    {switchable && <Command run={'restore:' + version.seq} className="main">切换到「{version.name}」</Command>}
    {switchable && version.branch !== currentSnapshot()?.branch && <Command run={'merge:' + version.seq} className="wide">合并到当前分支</Command>}
    {changed && !switchable ? <Command run={'fork:' + version.seq} className="main">恢复到新分支</Command>
      : <Command run={'fork:' + version.seq} className={switchable ? 'wide' : 'main'}>从此版本新建分支</Command>}
    <Command run="history" className="quiet">返回历史记录</Command>
  </>
}
const Row = ({ name, before, now }) => <><small>{name}</small><div>{before}</div><div className={cx(before !== now && 'changed')}>{now}</div></>
