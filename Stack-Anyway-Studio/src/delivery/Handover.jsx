import { useStudio } from '../bridge.js'
import { Command, Icon, Markup, cx } from '../lib/ui.jsx'
import Deck from './Deck.jsx'
import Film from './Film.jsx'
import Steps from './Steps.jsx'
import Production from './Production.jsx'

const levels = ['measured', 'simulated', 'estimate', 'none']
const bodies = { ppt: Deck, video: Film, make: Production, build: Steps, use: Steps }

function Tabs() {
  const { handover, proofCount, proofMark, proofLevels } = useStudio()
  const { open } = handover.view(), count = proofCount()
  return <div className="hoRow">
    <div className="hoTabs" role="tablist" aria-label="选择要导出的成品">
      {Object.entries(handover.folders).map(([id, f]) => <Command key={id} run={'ho:open:' + id} role="tab" className={cx('hoTab', id === open && 'open')} aria-selected={id === open}>
        <Icon name={f.icon} size={17} /><span>{f.name}</span>{handover.stale(id) && <b>要更新</b>}</Command>)}
    </div>
    <div className="hoTrust">{levels.filter(k => count[k]).map(k => <Command key={k} run="ho:check"><ProofMark svg={proofMark(k)} />{proofLevels[k]} <b>{count[k]}</b></Command>)}</div>
  </div>
}
// The mark is one SVG shared with the verification panel, which the engine still draws.
export const ProofMark = ({ svg }) => <Markup html={svg} style={{ display: 'contents' }} />

// The sentence behind each change, with the way back to where it was said.
function Trail() {
  const list = (useStudio().S.trail || []).slice(-3)
  if (!list.length) return null
  return <ul className="hoTrail">{list.map((t, i) => <li key={i}>
    {t.from.id ? <Command run={'showNote:' + t.from.id}><Icon name="StickyNote" size={15} /><q>{t.from.text}</q></Command> : <span><Icon name="MessageCircle" size={15} /><q>{t.from.text}</q></span>}
    <p>{t.fix && <b>你的纠正</b>}{t.what}</p></li>)}</ul>
}

// Delivery turns the finished design into something to hand over. The content and the export
// live in handover.js.
export default function Handover() {
  const { handover } = useStudio()
  const { open } = handover.view(), job = handover.job
  const Body = bodies[open]
  return <div className="hoPage">
    <Tabs />
    <section className="hoSheet">
      <Trail />
      <div className="hoBar"><p>{handover.lines[open]()}</p><Command run="ho:export" className="hoMain" disabled={handover.busy}><Icon name="Download" size={16} /><span>{job ? job.text : handover.action[open]}</span></Command></div>
      {handover.stale(open) && <div className="hoStale" role="status"><p>{handover.changes(open)}。这一份还是改之前的内容。</p><Command run={'ho:update:' + open} className="hoMain">更新</Command></div>}
      <Body key={open} kind={open} />
    </section>
  </div>
}
