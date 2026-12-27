import { useStudio } from '../bridge.js'
import { Command, Entry, Icon } from '../lib/ui.jsx'

export function Projects() {
  const { library, pid, state } = useStudio()
  const latest = Object.entries(library).sort(([, a], [, b]) => (b.savedAt || 0) - (a.savedAt || 0))
  return <>
    {latest.map(([id, p]) => <Entry key={id} run={'open:' + id} icon="FolderOpen" note={[p.updated, state(p.data)].filter(Boolean).join(' · ')} on={id === pid} marker={id === pid ? 'Check' : 'ChevronRight'}>{p.data.title}</Entry>)}
    <Command run="new" className="main">新建项目<Icon name="Plus" size={16} /></Command>
    <Command run="demo" className="wide">新建 RoboCam 示例</Command>
  </>
}

export function Project() {
  const { S, threads } = useStudio()
  return <>
    <label>项目名称<input id="rename" maxLength={36} defaultValue={S.title} /></label>
    <Command run="name" className="main">保存名称</Command>
    <Entry run="projects" icon="FolderOpen">我的项目</Entry>
    <Entry run="new" icon="Plus">新建项目</Entry>
    {threads.length > 0 && <Entry run="threadList" icon="Sparkles">切换项目对话</Entry>}
    <Entry run="history" icon="History">项目版本</Entry>
    <Entry run="help" icon="CircleHelp">使用帮助</Entry>
  </>
}

export const NewProject = () => <>
  <label>项目名称<input id="newname" placeholder="未命名项目" maxLength={36} /></label>
  <Command run="create" className="main">创建并打开</Command>
</>
