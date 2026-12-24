import { useStudio } from '../bridge.js'
import { Command, Entry, Icon, Pair, cx } from '../lib/ui.jsx'

const words = /\b(const|let|function|export|typeof|number|boolean|void|true|false|\d+)\b/
function CodeLine({ text, plain }) {
  if (plain) return text
  return text.split(words).map((part, i) => i % 2 ? /^(\d|true|false)/.test(part) ? <b key={i}>{part}</b> : <em key={i}>{part}</em> : part)
}
const Code = ({ text }) => <pre className="source">{text.split('\n').map((line, i) => <code key={i}><i>{i + 1}</i><CodeLine text={line} plain={!i} /></code>)}</pre>

function Preview() {
  const { S, shipDoc, source, ms, version, firmware, powerRecord, powerChecks } = useStudio()
  if (shipDoc === 0) return <><p>{source()}</p><Pair name="触发">单击</Pair><Pair name="持续时间">{S.sec} 秒</Pair></>
  if (shipDoc === 1) return <><p>按钮单击 → 计时器 → 指示灯</p><Pair name="计时器">{ms()} ms</Pair><Pair name="输出">GPIO {S.pin}</Pair></>
  if (shipDoc === 2) return <Code text={firmware()} />
  return <>
    <p>{S.reason || '首次整理交互方案'}</p>
    {powerRecord() && powerChecks().map(([what, how]) => <Pair key={what} name={'待实测 · ' + what}>{how}</Pair>)}
    <Pair name="当前版本">{version()}</Pair><Pair name="验证记录">{S.note || '暂无'}</Pair>
  </>
}

// The delivery page of a project that has no model yet. RoboCam uses Handover.jsx.
export default function Delivery() {
  const { S, shipDoc, contents, fileIcons, label, ms, state, toggleFile } = useStudio()
  const notes = [S.sec + ' 秒 · ' + label(), '输入 / 计时 / 输出', ms() + ' ms · GPIO ' + S.pin, 'v' + S.rev + ' · ' + state()]
  const good = S.test === 'ok', failed = S.test === 'fail'
  return <div className="page shipment">
    <div className="shipHead"><div><div className="eyebrow"><Icon name="Package" size={15} /> 交付工作区</div><h1>{S.title}</h1></div><Command run="history" className="pill"><Icon name="History" size={16} /> 版本记录</Command></div>
    <div className="shipping">
      <section className="packing">
        <div className="row"><h2>交付清单</h2><small>{S.files.filter(Boolean).length} / 4 项已选</small></div>
        {contents.map((name, i) => <div key={name} className={cx('deliverLine', shipDoc === i && 'chosen')}>
          <input type="checkbox" aria-label={'包含' + name} checked={S.files[i]} onChange={e => toggleFile(i, e.target.checked)} />
          <Entry run={'doc:' + i} icon={fileIcons[i]} note={notes[i]}>{name}</Entry></div>)}
        <div className="lock"><Icon name="LockKeyhole" size={16} /> 仅导出到本机，排除聊天和未引用的素材</div>
      </section>
      <section className="shipRight">
        <div className={cx('bigstamp', good ? 'passed' : failed && 'failed')}>
          <div className="row"><span><Icon name={good ? 'CircleCheck' : failed ? 'X' : 'Timer'} size={19} /> {state()}</span><Command run="check" className="flat">{good ? '查看验证' : '前往验证'}<Icon name="ArrowUpRight" size={16} /></Command></div>
          <div className="row"><b>v{S.rev}</b><div className="bundle"><Icon name="Package" size={66} /></div></div>
        </div>
        <div className="inspect"><div className="row"><h3>{contents[shipDoc]}</h3>{shipDoc === 3 && <Command run="history" className="icon"><Icon name="ArrowUpRight" size={16} /></Command>}</div><Preview /></div>
      </section>
    </div>
  </div>
}
