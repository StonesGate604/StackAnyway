import './styles.js'
// The page comes first, because the engine fills parts of it while it starts.
import './shell/mount.jsx'
import './lib/scenes.js'
import 'virtual:engine'
import { emit } from './bridge.js'
import { loadModel } from './lib/model.js'

emit()
document.getElementById('boot')?.remove()
// Fetched ahead, so 工作台 usually finds the model ready.
setTimeout(() => loadModel().catch(() => {}), 300)
