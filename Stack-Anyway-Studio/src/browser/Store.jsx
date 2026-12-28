import { useState } from 'react'
import { engine } from '../bridge.js'
import { Icon } from '../lib/ui.jsx'
import { Picture } from './Picture.jsx'
import { pictures } from './pictures.js'
import { good, goods, useCart } from './goods.js'

const source = '商品和价格取自线上商城，2026 年 12 月。这里是原型，不会真的下单。'
const Back = ({ onOpen }) => <div className="pbTop"><button type="button" className="pbBack" onClick={() => onOpen('store')}><Icon name="ArrowLeft" size={17} />商城</button></div>
const Count = ({ item, value, least = 1, most, onChange }) => <div className="pbCount" role="group" aria-label={`${item.name}的数量`}>
  <button type="button" aria-label="减一件" disabled={value <= least} onClick={() => onChange(value - 1)}><Icon name="Minus" size={15} /></button><output>{value}</output>
  <button type="button" aria-label="加一件" disabled={value >= most} onClick={() => onChange(value + 1)}><Icon name="Plus" size={15} /></button>
</div>

const GoodPoster = ({ item, size, onOpen }) => <button type="button" className={'pbPoster ' + size} onClick={() => onOpen('product', item.id)}>
  <Picture id={'goods-' + item.id} kind={size} /><span><b>{item.line}</b><small>{item.name}</small></span><strong className="pbPrice">¥{item.price}</strong>
</button>
export const GoodCard = ({ item, onOpen }) => <article className="pbCard">
  <button type="button" className="pbOpen" onClick={() => onOpen('product', item.id)} aria-label={`查看${item.name}`}><span className="pbCover"><Picture id={'goods-' + item.id} /></span></button>
  <div className="pbFoot"><div><b>{item.name}</b><small title={item.use}>{item.use}</small></div><strong className="pbPrice">¥{item.price}</strong></div>
</article>

// Finished devices are large, what goes with them is one row below.
export function Store({ onOpen }) {
  const [first, ...more] = goods.filter(g => g.kind === 'device')
  return <>
    <div className="pbTop"><h1>官方做好的成品，到手就能玩</h1></div>
    <section className="pbList pbPicked pbShop" aria-label="成品"><GoodPoster item={first} size="big" onOpen={onOpen} />{more.map(g => <GoodPoster key={g.id} item={g} size="wide" onOpen={onOpen} />)}</section>
    <section className="pbList"><div className="pbBar"><h2>配件和工具</h2></div><div className="pbGrid">{goods.filter(g => g.kind === 'part').map(g => <GoodCard key={g.id} item={g} onOpen={onOpen} />)}</div></section>
    <p className="pbFine">{source}</p>
  </>
}

export function Product({ id, onOpen }) {
  const item = good(id) || goods[0], partner = good(item.with)
  const cart = useCart(), [count, setCount] = useState(1), has = cart.countOf(item.id)
  // The device becomes an ordinary project. What is known about it goes on the whiteboard.
  const build = () => engine.projectList.kit({ title: `${item.name}改造`, picture: pictures['goods-' + item.id] || pictures.blank, notes: [
    `起点：${item.name}\n${item.use}`, '已经知道的\n' + item.facts.map(([name, value]) => `${name}：${value}`).join('\n'), '想改哪里？\n外形、功能或玩法，写一句就行。'] })
  return <>
    <Back onOpen={onOpen} />
    <div className="pbDetail">
      <section className="pbStage photo"><Picture id={'goods-' + item.id} alt={item.name} /></section>
      <aside className="pbInfo"><h1>{item.name}</h1><strong className="pbPrice">¥{item.price}</strong><p>{item.use}</p>
        <dl>{item.facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <section><h2>包装里有</h2><ul className="pbChecks">{item.box.map(text => <li key={text}><Icon name="Check" size={16} />{text}</li>)}</ul></section>
        {partner && <section><h2>要一起用的</h2><div className="pbHits"><button type="button" onClick={() => onOpen('product', partner.id)}><span className="pbCover"><Picture id={'goods-' + partner.id} /></span><span><b>{partner.name}</b><small>¥{partner.price}</small></span></button></div></section>}
        <footer>
          <div className="pbBuy"><Count item={item} value={count} most={cart.most} onChange={setCount} /><button type="button" className="main" disabled={has >= cart.most} onClick={() => { cart.setCount(item.id, has + count); setCount(1) }}>加入购物车</button></div>
          {has > 0 && <button type="button" className="pbInCart" aria-live="polite" onClick={() => onOpen('cart')}>购物车里有 {has} 件，去看看</button>}
          {item.make && <button type="button" onClick={build} title="新建一个项目，把它的资料放到白板上">以它为基础做一个</button>}
          <small>{source}</small>
        </footer>
      </aside>
    </div>
  </>
}

export function Cart({ onOpen }) {
  const { lines, most, sum, count, setCount } = useCart()
  return <>
    <Back onOpen={onOpen} />
    <div className="pbCart">
      <div className="pbTop"><h1>购物车</h1></div>
      {lines.length ? <>
        <ul>{lines.map(item => <li key={item.id}>
          <button type="button" className="pbCover" onClick={() => onOpen('product', item.id)} aria-label={`查看${item.name}`}><Picture id={'goods-' + item.id} /></button>
          <div><b>{item.name}</b><small>¥{item.price}</small></div>
          <Count item={item} value={item.count} most={most} onChange={n => setCount(item.id, n)} />
          <strong className="pbPrice">¥{item.price * item.count}</strong>
          <button type="button" className="pbDrop" title="移出购物车" aria-label={`把${item.name}移出购物车`} onClick={() => setCount(item.id, 0)}><Icon name="X" size={16} /></button>
        </li>)}</ul>
        <p className="pbSum"><span>共 {count} 件，运费另算</span><strong className="pbPrice">¥{sum}</strong></p>
        <p className="pbFine">原型只做到这里，没有结算和付款。</p>
      </> : <p className="pbNone">购物车是空的。</p>}
    </div>
  </>
}
