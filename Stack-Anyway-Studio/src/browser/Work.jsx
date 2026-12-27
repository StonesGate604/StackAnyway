import { useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'
import { modules, spots, states, works } from './works.js'
import { pictures } from './pictures.js'
import { Cover } from './Projects.jsx'
import { fitOf, kindOf, targets } from './Community.jsx'

const later = '先记成待办'
const robo = [['验证', '模拟通过'], ['已知物料', '¥445.95，还有 3 项没报价'], ['主控', 'XIAO ESP32-S3'], ['资料', '用料、7 步装配、固件源码'], ['还缺', '电路板生产文件、外壳打印文件']]
const Facts = ({ rows }) => <dl>{rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
const Checks = ({ done, todo = [] }) => <ul className="pbChecks">
  {done.map(text => <li key={text}><Icon name="Check" size={16} />{text}</li>)}
  {todo.map(text => <li key={text} className="todo"><Icon name="CircleHelp" size={16} />待办：{text}</li>)}
</ul>

// RoboCam taken apart. A dot picks a module, and only that module stays lit.
const Exploded = ({ picked, onPick }) => <div className={cx('pbModel', picked && 'dim')}>
  <img src={pictures.expl} alt="RoboCam 分解图" draggable="false" />
  {picked && spots[picked].shape.map(points => <img key={points} className="lit" src={pictures.expl} alt="" style={{ clipPath: `polygon(${points})` }} />)}
  {Object.entries(spots).map(([key, spot]) => <button key={key} type="button" className={cx('pbSpot', spot.left && 'left')} style={{ left: spot.dot[0] + '%', top: spot.dot[1] + '%' }} aria-pressed={key === picked} onClick={() => onPick(key)}><span>{modules[key].name}</span></button>)}
</div>

// One community work: look at it, choose a project, settle what does not fit, put it in.
export default function Work({ id, rows, into, setInto, onOpen }) {
  const work = works.find(w => w.id === id && w.module) || works.find(w => w.id === 'robo')
  const [picked, setPicked] = useState(work.key || '')
  // look → pick a project → check it → done
  const [step, setStep] = useState(work.key && into && rows.some(r => r.id === into) ? 'check' : 'look')
  const [choices, setChoices] = useState({}), [after, setAfter] = useState(true), [undo, setUndo] = useState(null)
  const m = modules[picked], source = m?.from || 'RoboCam', taken = !m?.from
  const target = rows.find(row => row.id === into), fit = target && m?.[kindOf(into)]
  const turn = next => { setStep(next); setChoices({}); setAfter(true) }
  const show = key => { setPicked(key); turn('look') }
  const did = (fit?.fix || []).flatMap((f, i) => choices[i] < 2 ? [f[0] + '：' + f[1 + choices[i]]] : [])
  const todo = (fit?.fix || []).flatMap((f, i) => choices[i] == null || choices[i] === 2 ? [f[0]] : [])
  const inside = ['check', 'done'].includes(step) && fit && !fit.no
  const composed = kindOf(into) + '-' + picked
  function put() {
    const back = engine.projectList.put(into, { module: m.name, source, picture: pictures[m.image || 'expl'], cover: pictures[composed] ? composed : '', did, todo, checked: !!fit })
    setUndo(() => back)
    setStep('done')
  }

  let title, body, foot
  if (!m) {
    title = 'RoboCam'
    body = <><p>显示器上的提醒摄像头，任务做完了，它朝你笑一下。点左边的圆点，选一个模块带走。</p><Facts rows={robo} /></>
  } else if (step === 'look') {
    title = m.name
    body = <><p>{m.about}</p><Facts rows={[['取自', source], ...m.specs]} /></>
    foot = <button type="button" className="main" onClick={() => turn('pick')}>放进我的项目</button>
  } else if (step === 'pick') {
    title = `把${m.name}放进哪个项目？`
    body = <div className="pbHits">{targets(rows).map(row => <button key={row.id} type="button" onClick={() => { setInto(row.id); turn('check') }}><Cover row={row} /><span><b>{row.title}</b><small style={{ '--c': fitOf(picked, row.id)[2] }}>{fitOf(picked, row.id)[1]}</small></span></button>)}</div>
    foot = <button type="button" onClick={() => turn('look')}>返回</button>
  } else if (step === 'check') {
    const other = <button type="button" onClick={() => turn('pick')}>换个项目</button>
    title = fit?.no ? `${m.name}不适合${target.title}` : `${m.name}放进${target.title}`
    if (!fit) {
      body = <p>这个项目还没有尺寸和供电信息，现在没法核对。先放到白板上，说清楚以后小栈再查合不合适。</p>
      foot = <><button type="button" className="main" onClick={put}>放到白板上</button>{other}</>
    } else if (fit.no) {
      body = <p>{fit.no}</p>
      foot = <>{fit.instead && <button type="button" className="main" onClick={() => { setPicked(fit.instead); turn('check') }}>看看{modules[fit.instead].name}</button>}{other}</>
    } else {
      body = <><p>{fit.fix.length ? `大部分能直接用，${fit.fix.length} 处要你决定。` : '都对得上，可以直接放。'}</p>
        {fit.fix.map((f, i) => <fieldset key={f[0]}><legend>{f[0]}</legend>{[f[1], f[2], later].map((text, j) => <button key={text} type="button" aria-pressed={choices[i] === j} onClick={() => setChoices({ ...choices, [i]: j })}>{text}</button>)}</fieldset>)}
        <Checks done={fit.ok} /></>
      foot = <><button type="button" className="main" onClick={put}>放进去，存成新版本</button>{fit.fix.some((_, i) => choices[i] == null) && <small>没选的会记成待办。</small>}{other}</>
    }
  } else {
    title = `已放进${target.title}`
    body = <><p>{fit ? '存成了新版本，之前的版本没有动。' : '放在白板上了，之前的版本没有动。'}</p><Checks done={did} todo={todo} /></>
    foot = <><button type="button" className="main" onClick={() => engine.projectList.enter(into)}>打开{target.title}</button><button type="button" onClick={() => { undo(); turn('check') }}>撤回</button></>
  }
  return <>
    <div className="pbTop"><button type="button" className="pbBack" onClick={() => onOpen('community')}><Icon name="ArrowLeft" size={17} />社区</button></div>
    <div className="pbDetail">
      <section className="pbStage">
        {inside && pictures[composed] ? <>
          <div className="pbModel"><img src={pictures[after ? composed : kindOf(into)]} alt={after ? `加入${m.name}后` : `原来的${target.title}`} /></div>
          <div className="pbSwap" role="group" aria-label="前后对比">{[[false, '原来的'], [true, '放进后']].map(([v, name]) => <button key={name} type="button" aria-pressed={after === v} onClick={() => setAfter(v)}>{name}</button>)}</div>
        </> : taken ? <Exploded picked={picked} onPick={show} />
          : <div className="pbModel"><img src={pictures[m.image]} alt={m.name} /></div>}
      </section>
      <aside className="pbInfo" aria-live="polite"><h1>{title}</h1>{!m || step === 'look' ? <em>{states[work.state]}</em> : null}{body}{foot && <footer>{foot}</footer>}</aside>
    </div>
  </>
}
