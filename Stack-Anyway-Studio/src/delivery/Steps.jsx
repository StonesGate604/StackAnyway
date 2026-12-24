import { memo, useEffect, useRef } from 'react'
import { useStudio } from '../bridge.js'
import { Command, Icon, cx } from '../lib/ui.jsx'
import { ProofMark } from './Handover.jsx'
import { useStepModel } from './useStepModel.js'

// The 3D view adds its own canvas and marks inside, so React leaves this part alone.
const Stage = memo(function Stage({ host }) {
  return <div className="hoStage">
    <div className="elViewport" ref={host}><svg className="elInk" aria-hidden="true"><path /></svg><div className="elMark" hidden /><svg className="cadFloor" aria-hidden="true" /></div>
    <svg className="cadMeasure" aria-hidden="true" />
  </div>
})

function Proof({ id }) {
  const { proofs, proofMark, proofLevels } = useStudio()
  const p = proofs().find(x => x.id === id)
  return p && <Command run={'ho:check:' + id} className={cx('hoProof', p.bad && 'bad')} title={proofLevels[p.level] + '，点开看依据'}><ProofMark svg={proofMark(p.level)} /><span>{p.name}</span><b>{p.value}</b></Command>
}

const Wiring = ({ rows }) => <table><tbody>{rows.map(([pin, ...cells]) => <tr key={pin}><th>{pin}</th>{cells.map(c => <td key={c}>{c}</td>)}</tr>)}</tbody></table>

const Detail = ({ step, next, onSmile }) => <div>
  <p>{step.d}</p>
  {step.table && <Wiring rows={step.table} />}
  {step.code && <pre>{step.code.join('\n')}</pre>}
  {step.check && <p className="hoCheck"><Icon name="Check" size={15} />{step.check}</p>}
  {step.proof && <Proof id={step.proof} />}
  <footer>
    {step.eye && <button type="button" className="hoSoft" onClick={onSmile}><Icon name="Play" size={14} />看一次</button>}
    {step.go && <Command run="ho:check" className="hoSoft">打开验证<Icon name="ArrowRight" size={14} /></Command>}
    {next != null && <Command run={'ho:step:' + next} className="hoMain">下一步</Command>}
  </footer>
</div>

// Instructions with the model beside them. Each step shows only the parts it is about.
export default function Steps({ kind }) {
  const { handover } = useStudio()
  const steps = handover.steps(kind), at = handover.at(kind)
  const { host, smile } = useStepModel(kind, at)
  const current = useRef(null), shown = useRef(at)
  useEffect(() => {
    if (shown.current === at) return
    shown.current = at
    current.current.focus({ preventScroll: true })
    current.current.closest('li').scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [at])
  return <div className="hoWalk">
    <Stage host={host} />
    <ol className="hoSteps">{steps.map((step, i) => <li key={step.t} className={i === at ? 'on' : i < at ? 'past' : ''}>
      <button type="button" data-c={'ho:step:' + i} ref={i === at ? current : null} aria-current={i === at ? 'step' : undefined}><i>{i + 1}</i><b>{step.t}</b></button>
      {i === at && <Detail step={step} next={i < steps.length - 1 ? i + 1 : null} onSmile={smile} />}
    </li>)}</ol>
  </div>
}
