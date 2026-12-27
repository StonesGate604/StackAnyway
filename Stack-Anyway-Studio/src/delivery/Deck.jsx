import { useEffect, useLayoutEffect, useRef } from 'react'
import { useStudio } from '../bridge.js'
import { Icon, cx } from '../lib/ui.jsx'

function Slide({ page, ...rest }) {
  const { outputs } = useStudio()
  const canvas = useRef(null)
  useLayoutEffect(() => { if (page) outputs.paint(canvas.current, page) }, [page])
  return <canvas ref={canvas} {...rest} />
}

export default function Deck() {
  const { handover, notify } = useStudio()
  const { deck } = handover, { slide, skip } = handover.view()
  const key = handover.deckKey(), current = useRef(null), chosen = useRef(slide)
  useEffect(() => {
    const timer = setTimeout(() => handover.layDeck().catch(e => { console.error(e); notify('这台电脑没能排出 PPT，请刷新再试') }), 60)
    return () => clearTimeout(timer)
  }, [key])
  useEffect(() => {
    if (chosen.current !== slide) current.current?.focus({ preventScroll: true })
    chosen.current = slide
  }, [slide])
  // Pages laid out for another project are not shown while its own are on the way.
  const pages = deck.key.startsWith(key.split('{')[0]) ? deck.pages : []
  return <div className="hoDeck">
    <div className="hoSlide"><Slide page={pages[slide]} id="hoSlide" width="1920" height="1080" aria-label="当前页" />{!pages.length && <p className="hoWait" role="status">正在排版</p>}</div>
    <ol className="hoThumbs" aria-label="全部页面">{pages.map((page, i) => {
      const off = skip.has(page.name)
      return <li key={page.name} className={cx(i === slide && 'on', off && 'skip')}>
        <button type="button" data-c={'ho:slide:' + i} ref={i === slide ? current : null} aria-current={i === slide || undefined}><Slide page={page} width="384" height="216" /><span>{i + 1}{'  '}{page.name}</span></button>
        <button type="button" className="hoEye" title={off ? '放回 PPT' : '不放进 PPT'} aria-pressed={off} onClick={() => handover.toggleSlide(page.name)}><Icon name={off ? 'EyeOff' : 'Eye'} size={15} /></button>
      </li>
    })}</ol>
  </div>
}
