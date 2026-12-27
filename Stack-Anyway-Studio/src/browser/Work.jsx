import { useState } from 'react'
import { engine } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'
import { modules, spots, states, works } from './works.js'
import { pictures } from './pictures.js'
import { Cover } from './Projects.jsx'
import { By, fitOf, kindOf, targets } from './Community.jsx'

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

// A whole machine or a starter kit. Its modules open one by one, a kit also starts a project.
function Whole({ work, onOpen }) {
  const kit = work.kind === 'kit'
  return <>
    <div className="pbTop"><button type="button" className="pbBack" onClick={() => onOpen('community')}><Icon name="ArrowLeft" size={17} />社区</button></div>
    <div className="pbDetail">
      <section className="pbStage" style={{ background: work.tint }}><div className="pbModel"><img src={pictures[work.id]} alt={work.name} /></div></section>
      <aside className="pbInfo"><h1>{work.name}</h1><By work={work} /><p>{work.about}</p>
        <Facts rows={[...kit ? [] : [['验证', states[work.state]], ['已知物料', work.cost]], ['芯片', work.chips.join('、')], ['设备', work.on.join('、')]]} />
        {kit && <><section><h2>套件里有</h2><ul className="pbChecks">{work.list.map(text => <li key={text}><Icon name="Check" size={16} />{text}</li>)}</ul></section>
          <section><h2>前三步</h2><ol>{work.first.map(text => <li key={text}>{text}</li>)}</ol></section></>}
        <section><h2>{kit ? '用到的模块' : '可以拿走的模块'}</h2><div className="pbHits">{work.parts.map(id => works.find(w => w.id === id)).map(w => <button key={w.id} type="button" onClick={() => onOpen('work', w.id)}><span className="pbCover"><img src={pictures[w.id]} alt="" /></span><span><b>{w.name}</b><small>{states[w.state]}</small></span></button>)}</div></section>
        {kit && <footer><button type="button" className="main" onClick={() => engine.projectList.kit({ title: work.name, picture: pictures[work.id], cover: work.id, notes: ['套件清单\n' + work.list.join('\n'), '前三步\n' + work.first.map((text, i) => `${i + 1}. ${text}`).join('\n')] })}>用这个套件开始</button></footer>}
      </aside>
    </div>
  </>
}

export default function Work(props) {
  const work = works.find(w => w.id === props.id)
  return work && work.kind !== 'module' && work.id !== 'robo' ? <Whole work={work} onOpen={props.onOpen} /> : <Take {...props} />
}

// One community work: look at it, choose a project, settle what does not fit, put it in.
function Take({ id, rows, into, setInto, onOpen }) {
  const work = works.find(w => w.id === id && w.kind === 'module') || works.find(w => w.id === 'robo')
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
      <aside className="pbInfo" aria-live="polite"><h1>{title}</h1>{!m ? <By work={work} /> : step === 'look' && <em><By work={works.find(w => w.key === picked) || work} />{states[(works.find(w => w.key === picked) || work).state]}</em>}{body}{foot && <footer>{foot}</footer>}</aside>
    </div>
  </>
}
