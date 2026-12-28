import { useEffect, useRef, useState } from 'react'
import { useStudio } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'
import wordmark from '../../assets/stack-anyway.svg'
import wordmarkInk from '../../assets/stack-anyway-ink.svg'
import AppMenu from '../shell/AppMenu.jsx'
import DefaultPortrait from '../shell/DefaultPortrait.jsx'
import { Appearance } from '../shell/Appearance.jsx'
import { All, Trash } from './Projects.jsx'
import { Community } from './Community.jsx'
import Work from './Work.jsx'
import Lesson from './Lesson.jsx'
import { Cart, Product, Store } from './Store.jsx'
import { useCart } from './goods.js'
import Results from './Results.jsx'

const Place = ({ name, icon, here, onOpen, children }) =>
  <button type="button" className={cx('pbPlace', here && 'here')} aria-current={here ? 'page' : undefined} onClick={() => onOpen(name)}><Icon name={icon} size={17} />{children}</button>

// The pages above a single project, laid out like a file browser: places on the left, the
// chosen one on the right. Opening a project puts the studio in its place.
export default function Browser({ avatar, theme }) {
  const { projectList } = useStudio()
  const { view } = projectList
  const [words, setWords] = useState('')
  const inCart = useCart().count, selling = ['store', 'product', 'cart'].includes(view.name)
  const [menu, setMenu] = useState(null)
  // Which project the community checks its modules against. Kept while moving between pages.
  const [into, setInto] = useState('')
  const search = useRef(null), page = useRef(null)
  const open = (name, id) => { setWords(''); projectList.open(name, id) }

  useEffect(() => { page.current.scrollTop = 0 }, [view.name, view.id])
  useEffect(() => {
    const keys = e => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return
      e.preventDefault()
      search.current.select()
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])

  const rows = projectList.rows().filter(row => !row.trashedAt)
  const starred = rows.filter(row => row.starred)
  const at = words ? '' : view.name
  return <div id="browser">
    <aside className="pbSide">
      <img src={theme.theme === 'dark' ? wordmark : wordmarkInk} alt="Stack Anyway" className="pbLogo" />
      <div className="pbPlaces" role="navigation" aria-label="项目之外">
        <Place name="all" icon="FolderOpen" here={at === 'all'} onOpen={open}>全部项目</Place>
        <Place name="community" icon="Blocks" here={['community', 'work', 'lesson'].includes(at)} onOpen={open}>社区</Place>
        <Place name="store" icon="ShoppingBag" here={!words && selling} onOpen={open}>商城</Place>
        <Place name="trash" icon="Trash2" here={at === 'trash'} onOpen={open}>回收站</Place>
        {starred.length > 0 && <>
          <hr />
          <h2>星标</h2>
          {starred.map(row => <button key={row.id} type="button" className="pbPlace" onClick={() => projectList.enter(row.id)}><Icon name="Star" size={17} /><span>{row.title}</span></button>)}
        </>}
      </div>
    </aside>
    <div className="pbHead">
      <label className="pbFind"><Icon name="Search" size={16} /><input ref={search} type="search" value={words} placeholder="搜索项目、社区和商城" aria-label="搜索项目、社区和商城" onChange={e => setWords(e.target.value)} onKeyDown={e => e.key === 'Escape' && setWords('')} /><kbd>Ctrl K</kbd></label>
      {(selling || inCart > 0) && <button type="button" className="pbToCart" aria-label={`购物车，${inCart} 件`} title="购物车" onClick={() => open('cart')}><Icon name="ShoppingCart" size={18} />{inCart > 0 && <i>{inCart}</i>}</button>}
      <Appearance {...theme} />
      <button type="button" className="pbMe" aria-haspopup="menu" aria-expanded={!!menu} aria-label="个人菜单" title="个人菜单" onClick={e => setMenu(menu ? null : e.currentTarget)}>{avatar.picture ? <img alt="" src={avatar.picture} /> : <DefaultPortrait />}</button>
    </div>
    <main className="pbPage" ref={page} key={words ? 'results' : view.name}>
      {words ? <Results words={words.trim()} rows={rows} onOpen={open} communityFirst={['community', 'work', 'lesson'].includes(view.name)} />
        : view.name === 'all' ? <All rows={rows} />
        : view.name === 'store' ? <Store onOpen={open} />
        : view.name === 'product' ? <Product key={view.id} id={view.id} onOpen={open} />
        : view.name === 'cart' ? <Cart onOpen={open} />
        : view.name === 'trash' ? <Trash />
        : view.name === 'work' ? <Work key={view.id} id={view.id} rows={rows} into={into} setInto={setInto} onOpen={open} />
        : view.name === 'lesson' ? <Lesson key={view.id} id={view.id} onOpen={open} />
        : <Community rows={rows} into={into} setInto={setInto} onOpen={open} />}
    </main>
    {menu && <AppMenu type="profile" owner={menu} avatar={avatar} onClose={() => setMenu(null)} />}
  </div>
}
