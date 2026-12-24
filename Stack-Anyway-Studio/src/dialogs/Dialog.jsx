import { Fragment, memo, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStudio } from '../bridge.js'
import { IconCommand } from '../lib/ui.jsx'
import { Branch, Compare, History } from './versions.jsx'
import Merge from './Merge.jsx'
import DemoMenu from './DemoMenu.jsx'
import { NewProject, Project, Projects } from './projects.jsx'
import { Change, Parameter } from './parameters.jsx'
import { Help, References } from './misc.jsx'

const views = {
  history: [History, '项目版本'], branch: [Branch, '新建分支'], compare: [Compare, '版本对比'], merge: [Merge, '合并分支'],
  demo: [DemoMenu, 'RoboCam · 演示目录'],
  projects: [Projects, '我的项目'], project: [Project, '当前项目'], newProject: [NewProject, '新建项目'],
  parameter: [Parameter, ''], change: [Change, '确认变更'],
  references: [References, '引用素材'], help: [Help, '操作帮助'],
}

// The dialog's contents are a component, or HTML from an engine part that has not moved yet.
// The engine opens and closes the dialog, so the frame itself never draws again.
const Frame = memo(function Frame({ panel }) {
  return <dialog id="modal" aria-labelledby="panelTitle"><aside className="panel" ref={panel} /></dialog>
})

export default function Dialog() {
  const { dialogView } = useStudio()
  const panel = useRef(null)
  const [host, setHost] = useState(null)
  useLayoutEffect(() => setHost(panel.current), [])
  if (!dialogView || !host) return <Frame panel={panel} />
  const [View, title] = views[dialogView.name]
  return <>
    <Frame panel={panel} />
    {createPortal(<Fragment key={dialogView.id}><Title>{title || dialogView.title}</Title><View {...dialogView.props} /></Fragment>, host)}
  </>
}

function Title({ children }) {
  return <div className="row modalTop"><h2 id="panelTitle">{children}</h2><IconCommand run="close" icon="X" title="关闭" /></div>
}
