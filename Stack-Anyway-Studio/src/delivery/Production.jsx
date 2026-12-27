import { useStudio } from '../bridge.js'
import { Command, Icon, cx } from '../lib/ui.jsx'

export default function Production() {
  const { handover } = useStudio()
  const { qty } = handover.view()
  const { rows, known, open, measured, total, files } = handover.costs()
  const digits = qty > 1 ? 0 : 2, ready = measured >= total
  const money = n => '¥' + n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return <div className="hoMake">
    <section>
      <div className="hoSum"><div><strong>{money(known * qty)}</strong><span>已知物料，还有 {open} 项没报价</span></div>
        <div className="hoQty" role="group" aria-label="制作数量">{[1, 10, 50].map(n => <Command key={n} run={'ho:qty:' + n} className={cx(n === qty && 'on')} aria-pressed={n === qty}>{n} 台</Command>)}</div></div>
      <table className="hoBom">
        <thead><tr><th>用料</th><th>单台用量</th><th>来源</th><th>{qty} 台</th></tr></thead>
        <tbody>{rows.map(([name, note, price, how]) => <tr key={name}><th>{name}</th><td>{note}</td><td>{how === '做' ? '自己做' : '外购'}</td><td>{price == null ? <span>待询价</span> : money(price * qty)}</td></tr>)}</tbody>
      </table>
    </section>
    <section className="hoSide">
      <div className="hoFirst"><h3>{ready ? '可以准备小批量' : '先做 1 台样机'}</h3>
        <p>{ready ? `${total} 项结论都实测过了。` : `${total} 项结论里只有 ${measured} 项实测过。先做一台测完，再决定要不要做 ${qty > 1 ? qty : 50} 台。`}</p>
        <Command run="ho:check" className="hoDark">看哪些还没测<Icon name="ArrowRight" size={14} /></Command></div>
      <h3>生产文件</h3>
      <ul className="hoFiles">{files.map(([name, note, ok]) => <li key={name} className={ok ? '' : 'miss'}><Icon name={ok ? 'Check' : 'Minus'} size={16} /><div><b>{name}</b><small>{note}</small></div>{!ok && <em>缺</em>}</li>)}</ul>
    </section>
  </div>
}
