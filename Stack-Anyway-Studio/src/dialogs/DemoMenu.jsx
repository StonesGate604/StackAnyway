import { useStudio } from '../bridge.js'
import { Command, Icon } from '../lib/ui.jsx'

const Link = ({ to, children }) => <Command run={'deck:' + to} className="deckLink">{children}</Command>
const Group = ({ title, children }) => <section style={{ '--spot': 'var(--ink)' }}><h3>{title}</h3><div>{children}</div></section>
const links = list => list.map(([to, name]) => <Link key={to} to={to}>{name}</Link>)

const bench = [['eng3', 'RoboCam 整机'], ['circuit', '设计电路板，从头生成'], ['battery', '加电池，四处一起改'], ['lamp', '灯改成白色，看牵连到哪里'], ['generate', '一句话生成界面'], ['check', '整机跑一遍']]
const delivery = [['ppt', '演示 PPT'], ['video', '演示视频'], ['build', '装配说明'], ['use', '使用说明'], ['make', '生产资料']]

export default function DemoMenu() {
  const { demoDeck, boardDialogue } = useStudio()
  const earlier = demoDeck.earlierTitle()
  return <>
    {earlier && <Link to="resume"><Icon name="Play" size={15} />继续上次 · {earlier}<Icon name="ArrowRight" size={15} /></Link>}
    <Group title="主线"><Link to="story">加电池，从便签讲到交付</Link></Group>
    <Group title="白板">{boardDialogue.study.chapters.map((name, i) => <Link key={name} to={'scene' + (i + 1)}><small>{String(i + 1).padStart(2, '0')}</small>{name}</Link>)}</Group>
    <Group title="工作台">{links(bench)}</Group>
    <Group title="交付">{links(delivery)}</Group>
    <div className="deckFoot">跳转使用独立的演示副本，当前项目会保留。<Link to="scene13">完整构思画布</Link><Link to="compact">完整资料</Link><Link to="legacy">旧版构思演示</Link></div>
  </>
}
