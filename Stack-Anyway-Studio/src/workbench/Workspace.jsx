import { useStudio } from '../bridge.js'
import { Command, Icon } from '../lib/ui.jsx'
import Handover from '../delivery/Handover.jsx'
import Delivery from '../delivery/Delivery.jsx'
import Switcher from './Switcher.jsx'

// An interface fills .wbMain and .wbSide itself (engineering.js, paint). Everything around
// them is drawn here, and stays in place when another interface opens.
function Workbench() {
  const { rcLab } = useStudio()
  return <div className={'wbScreen ' + rcLab.freshness}>
    <Switcher {...rcLab.nav} />
    <div className="wbBody"><div className="wbMain" /><aside className="wbSide elRoot cadWorkspace"><div className="elCad" /></aside></div>
  </div>
}

const NoModel = () => <div className="wbEmpty"><Icon name="Bench" size={36} /><h2>工作台</h2><p>这个项目还没有装配模型。</p><Command run="deck:eng3" className="main">打开 RoboCam 示例</Command></div>

const pages = { workbench: Workbench, noModel: NoModel, handover: Handover, delivery: Delivery }

// The engine still sets this element's class and hides it behind the whiteboard.
export default function Workspace() {
  const { pageView, pid } = useStudio()
  const Page = pageView && pages[pageView.name]
  return <main id="workspace" ref={hideFirst}>{Page && <Page key={pid} />}</main>
}
const hideFirst = node => { if (node && !node.className) node.hidden = true }
