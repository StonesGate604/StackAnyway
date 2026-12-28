import modelFile from 'virtual:model-file'
import { engine } from '../bridge.js'

// The published page fetches the 3D model on its own, after the first screen. The offline file
// carries it inside, so `modelFile` is empty there and nothing below changes.
let loading
export function loadModel() {
  if (!modelFile) return Promise.resolve()
  return loading ||= fetch(modelFile)
    .then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer() })
    .then(buffer => { engine.rcFusionArchive.bytes = new Uint8Array(buffer) })
    .catch(error => { loading = null; throw error })
}

if (modelFile) {
  const mount = window.mountEngineeringCad
  // Until the model is here, a view says so and passes calls on once it can draw.
  window.mountEngineeringCad = (host, ...rest) => {
    if (engine.rcFusionArchive.bytes) return mount(host, ...rest)
    let view, closed = false
    const note = document.createElement('p')
    note.className = 'modelWait'
    note.setAttribute('role', 'status')
    host.append(note)
    const start = () => {
      note.textContent = '正在载入 3D 模型…'
      note.onclick = null
      loadModel().then(() => {
        if (closed || !host.isConnected) return
        note.remove()
        view = mount(host, ...rest)
      }, () => {
        note.textContent = '3D 模型没有载入，点这里重试'
        note.onclick = start
      })
    }
    start()
    const waiting = () => { closed = true; note.remove(); view?.() }
    waiting.refresh = () => view?.refresh()
    waiting.act = () => view?.act?.()
    waiting.partFocus = id => view?.partFocus(id) || { id, span: 5, xyz: [0, 0, 0], base: [0, 0, 0] }
    return waiting
  }
}
