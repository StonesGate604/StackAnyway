import './styles.js'
// The page comes first, because the engine fills parts of it while it starts.
import './shell/mount.jsx'
import './lib/scenes.js'
import 'virtual:engine'
import { emit } from './bridge.js'

emit()
