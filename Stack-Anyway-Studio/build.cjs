const fs = require('node:fs'),
  path = require('node:path')
process.chdir(__dirname)
const read = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')
// Build individual SVG files and inline the same named layers into both experiences.
const { names, colors } = require('./draw-agents.cjs')()
const masters = fs
  .readdirSync('agents')
  .filter((f) => f.endsWith('.svg'))
  .sort()
if (masters.length !== names.length) throw Error('Agent masters incomplete')
function loadArt(dir) {
  return masters.map((file) =>
    read(dir + '/' + file)
      .trim()
      .replace(/<title>.*?<\/title>/, '')
      .replace(/ width="512" height="512"/, ' aria-hidden="true" focusable="false"')
      .replaceAll(' id=', ' class='),
  )
}
const art =
  'const portraitNames=' +
  JSON.stringify(names) +
  ';const agentColors=' +
  JSON.stringify(colors) +
  ';const agentArt=' +
  JSON.stringify(loadArt('agents')) +
  ';const agentMini=' +
  JSON.stringify(loadArt('agents/compact')) +
  ';'
fs.writeFileSync('agent-art.js', art)
const preview = '../Stack-Anyway-Previews'
fs.mkdirSync(preview, { recursive: true })
// Preserve the prism colors, only change the lettering for white surfaces.
fs.writeFileSync(
  'assets/stack-anyway-ink.svg',
  read('assets/stack-anyway.svg').replace(
    'id="Stack-Anyway-Stack-Anyway" fill="#fff"',
    'id="Stack-Anyway-Stack-Anyway" fill="#181b22"',
  ),
)
fs.writeFileSync(
  preview + '/Agent-Playground.html',
  read('agent-playground.html')
    .replace(
      '<link rel="stylesheet" href="portraits.css" />',
      () => '<style>' + read('portraits.css') + '</style>',
    )
    .replace(/<script src="(.*?)"><\/script>/g, (_, f) => '<script>' + read(f) + '</script>')
    .replace(
      /assets\/([a-zA-Z-]+\.svg)/g,
      (f) => 'data:image/svg+xml;base64,' + fs.readFileSync(f).toString('base64'),
    ),
)
// Vite builds the app. Its script and styles are then placed inside the page, so the
// result is one file that opens offline.
async function page(language, dir) {
  process.env.STUDIO_LANG = language
  const { build } = await import('vite')
  await build({ configFile: 'vite.config.mjs', logLevel: 'warn' })
  const licence = '/*\n' + read('node_modules/three/LICENSE') + '*/\n'
  const html = read(dir + '/index.html')
    .replace(/<link rel="stylesheet"[^>]*href="(.*?)">/g, (_, f) => '<style>' + read(dir + f) + '</style>')
    .replace(/<script type="module"[^>]*src="(.*?)"><\/script>/g,
      (_, f) => '<script type="module">' + licence + read(dir + f).replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--') + '</script>')
  if (/(?:src|href)="\/assets/.test(html.slice(0, 4000))) throw Error('A file was left outside the page')
  console.log(language, Math.round(html.length / 1024), 'KB')
  return html
}
async function app() {
  const html = await page('zh', 'dist')
  fs.writeFileSync('../Stack-Anyway-Studio.html', '\uFEFF' + html)
  fs.writeFileSync(
    '../Stack-Anyway-Studio-White.html',
    '\uFEFF' + html.replace('<body data-phase=', () => '<body data-start-light data-phase='),
  )
  // Last, because the Chinese build empties dist.
  fs.writeFileSync('../Stack-Anyway-Studio-EN.html', '\uFEFF' + await page('en', 'dist/en'))
}
app().catch(e => { console.error(e); process.exit(1) })
