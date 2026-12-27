import { useState } from 'react'
import { engine } from '../bridge.js'
import { Icon } from '../lib/ui.jsx'
import { lessons } from './works.js'
import { pictures } from './pictures.js'

// A lesson is a few pictures of the real screens. It ends where the person can do it themselves.
const go = {
  talk: () => engine.projectList.start(engine.projectList.opening),
  power: () => engine.projectList.example('deck:battery'),
  robo: () => engine.projectList.example(),
  take: () => engine.projectList.open('community'),
}
export default function Lesson({ id, from, onOpen }) {
  const lesson = lessons.find(l => l.id === id) || lessons[0]
  const [at, setAt] = useState(0), last = at === lesson.steps.length - 1
  return <>
    <div className="pbTop"><button type="button" className="pbBack" onClick={() => onOpen(from)}><Icon name="ArrowLeft" size={17} />{from === 'community' ? '社区' : '主页'}</button></div>
    <div className="pbDetail">
      <section className="pbStage shot"><img src={pictures[`lesson-${lesson.id}-${at + 1}`]} alt={lesson.steps[at][0]} /></section>
      <aside className="pbInfo"><h1>{lesson.name}</h1><p>{lesson.about}</p>
        <ol className="pbSteps">{lesson.steps.map(([name, text], i) => <li key={name}><button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => setAt(i)}><i>{i + 1}</i><span><b>{name}</b>{i === at && <small>{text}</small>}</span></button></li>)}</ol>
        <footer>{!last && <button type="button" onClick={() => setAt(at + 1)}>下一步</button>}<button type="button" className="main" onClick={go[lesson.id]}>{lesson.go}</button></footer>
      </aside>
    </div>
  </>
}
