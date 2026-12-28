// What the published page does differently from the offline file: large pictures and the 3D
// model are files of their own, so the screen appears first and they follow. Used by
// vite.config.mjs when STUDIO_WEB=1.
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'

const short = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 10)
const types = { png: 'png', jpeg: 'jpg', webp: 'webp', 'svg+xml': 'svg' }

// Moves embedded data out of a script. `emit` is the plugin's emitFile.
export function separate(code, name, emit) {
  const put = (fileName, source) => { emit({ type: 'asset', fileName, source }); return fileName }
  if (name === 'fusion-data.js') return code.replace(/"mesh":"([A-Za-z0-9+/=]+)"/, '"mesh":""')
  if (name === 'board-atlas.js') return code.replace(/"(H4sI[A-Za-z0-9+/=]+)"/g, (_, data) => {
    const svg = gunzipSync(Buffer.from(data, 'base64'))
    return JSON.stringify(put(`pictures/${short(svg)}.svg`, svg))
  })
  return code.replace(/data:image\/(png|jpeg|webp|svg\+xml);base64,([A-Za-z0-9+/=]{4000,})/g, (_, type, data) => {
    const bytes = Buffer.from(data, 'base64')
    return put(`pictures/${short(bytes)}.${types[type]}`, bytes)
  })
}

export function modelFile(code, emit) {
  const bytes = Buffer.from(code.match(/"mesh":"([A-Za-z0-9+/=]+)"/)[1], 'base64')
  const fileName = `model/robocam-${short(bytes)}.bin`
  emit({ type: 'asset', fileName, source: bytes })
  return fileName
}

const about = {
  zh: ['Stack Anyway V2 · AI 硬件产品工作台', '把一个硬件想法做成可以交付的产品：在白板上讲清楚，在工作台里和 AI 同事一起改，最后导出演示和生产资料。可以直接操作的设计原型。'],
  en: ['Stack Anyway V2 · AI workbench for hardware products', 'Take a hardware idea all the way to a finished product: explain it on a whiteboard, change it with AI teammates in the workbench, then export the deck and production files. An interactive design prototype.'],
}
// Title, description and icon, plus the logo that shows while the script arrives.
export function head(html, language, picture) {
  const [title, text] = about[language]
  return html
    .replace(/<title>.*?<\/title>/, `<title>${title}</title>
<meta name="description" content="${text}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${text}">
<link rel="icon" href="${picture('assets/stack-anyway-icon-ink.svg')}">
<style>#boot{position:fixed;inset:0;display:grid;place-items:center;background:#eef1f6}#boot img{width:96px;animation:boot 1.4s ease-in-out infinite alternate}@keyframes boot{from{opacity:.35}}body[data-theme=dark] #boot{background:#15171c}@media(prefers-reduced-motion:reduce){#boot img{animation:none}}</style>`)
    .replace('<div id="root"', () => `<div id="boot"><img src="${picture('assets/stack-anyway-mark-ink.svg')}" alt="Stack Anyway"></div>\n<div id="root"`)
}
