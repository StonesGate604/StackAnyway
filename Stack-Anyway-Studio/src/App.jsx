import { useCallback, useState } from 'react'
import Header from './shell/Header.jsx'
import Board from './shell/Board.jsx'
import Assistant from './shell/Assistant.jsx'
import DemoPlayer from './shell/DemoPlayer.jsx'
import Dialog from './dialogs/Dialog.jsx'
import Finder from './finder/Finder.jsx'
import Workspace from './workbench/Workspace.jsx'
import Browser from './browser/Browser.jsx'
import { useAvatar } from './shell/avatar.js'
import { useTheme } from './shell/Appearance.jsx'
import { useStudio } from './bridge.js'
import { Command } from './lib/ui.jsx'

export default function App() {
  const [finding, setFinding] = useState(false)
  const { projectList } = useStudio()
  const avatar = useAvatar(), theme = useTheme()
  const closeFinder = useCallback(() => setFinding(false), [])
  return <>
    {projectList?.view && <Browser avatar={avatar} theme={theme} />}
    <Header avatar={avatar} theme={theme} onSearch={() => setFinding(true)} />
    <div id="engineeringNav" role="navigation" aria-label="工程工作区" hidden />
    <Board />
    <Workspace />
    <Command run="toggleAI" className="chatScrim" aria-label="收起对话" />
    <Assistant />
    <div id="mobileDock"><Command run="toggleAI" id="quickChat" /><Command run="design" className="main" id="quickNext" /></div>
    <DemoPlayer />
    <div className="hint" role="status" />
    <Dialog />
    <input type="file" id="pickAvatar" ref={avatar.picker} accept="image/jpeg,image/png,image/webp" onChange={avatar.choose} hidden />
    <input type="file" id="pick" accept="image/jpeg,image/png,image/webp,image/gif,.glb,.gltf,.obj,.stl,.step,.stp" hidden />
    <input type="file" id="pickModel" accept=".glb,.gltf,.obj,.stl,.step,.stp" hidden />
    <Finder open={finding} onOpen={() => setFinding(true)} onClose={closeFinder} />
  </>
}
