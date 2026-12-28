import { useStudio } from '../bridge.js'
import { Command, Entry } from '../lib/ui.jsx'

export function Project() {
  const { S, threads } = useStudio()
  return <>
    <label>项目名称<input id="rename" maxLength={36} defaultValue={S.title} /></label>
    <Command run="name" className="main">保存名称</Command>
    <Entry run="projects" icon="FolderOpen">返回全部项目</Entry>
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
