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
const roots = [__dirname, process.env.STUDIO_DEPENDENCIES].filter(Boolean)
const esbuild = require(require.resolve('esbuild', { paths: roots }))
const out = esbuild.buildSync({
  stdin: { contents: "import './robot.js';import './engineering-cad.js';import './prd-model.js';import './story-scene.js';import './mesh-reader.js'", resolveDir: __dirname },
  nodePaths: roots.map((p) => path.resolve(p, 'node_modules')),
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  target: 'es2021',
})
const three = path.join(path.dirname(require.resolve('three', { paths: roots })), '../LICENSE')
fs.writeFileSync('model.js', '/*\n' + read(three) + '*/\n' + out.outputFiles[0].text)
const a = fs.readdirSync('assets').filter((f) => /^[A-Z].*svg$/.test(f))
const glyphs = Object.fromEntries(a.map((f) => [f.replace('.svg', ''), 'assets/' + f]))
fs.writeFileSync('fig-icons.js', 'const figmaGlyphs=' + JSON.stringify(glyphs))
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
// Embedded worker payload avoids any network access when opening a local STEP file.
const occt = path.join(path.dirname(require.resolve('occt-import-js/package.json', { paths: roots })), 'dist')
const cad = (f) => fs.readFileSync(path.join(occt, f), 'base64')
const licences = ['license.occt-import-js.txt', 'license.occt.txt']
  .map((f) => fs.readFileSync(path.join(occt, f), 'utf8'))
  .join('\n')
fs.writeFileSync(
  'step-runtime.js',
  '/* occt-import-js 0.0.23 • https://github.com/kovacsv/occt-import-js/tree/0.0.23\n' +
    licences.replaceAll('*/', '* /') +
    '\n*/\nwindow.stepPayload=' +
    JSON.stringify([cad('occt-import-js.js'), cad('occt-import-js.wasm')]) +
    ';',
)
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="(.*?)">/g, (_, f) => '<style>' + read(f) + '</style>')
  .replace(
    /<script src="(.*?)"><\/script>/g,
    (_, f) => '<script>' + read(f).replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .replace(
    /assets\/([a-zA-Z-0-9]+\.svg)/g,
    (f) => 'data:image/svg+xml;base64,' + fs.readFileSync(f).toString('base64'),
  )
  .replace(
    /assets\/home-[a-z-]+\.webp/g,
    (f) => 'data:image/webp;base64,' + fs.readFileSync(f).toString('base64'),
  )
fs.writeFileSync('../Stack-Anyway-Studio.html', '\uFEFF' + html)
fs.writeFileSync(
  '../Stack-Anyway-Studio-White.html',
  '\uFEFF' + html.replace('<body data-phase=', '<body data-start-light data-phase='),
)
console.log(Math.round(html.length / 1024), 'KB')
