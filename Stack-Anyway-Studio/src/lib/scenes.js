// 3D views, the STEP converter and the drawing tools. Each registers one function on window.
import steps from 'virtual:step-runtime'
import '../../robot.js'
import '../../engineering-cad.js'
import '../../prd-model.js'
import '../../story-scene.js'
import '../../mesh-reader.js'

window.stepPayload = steps // () => [converter script, wasm bytes]
