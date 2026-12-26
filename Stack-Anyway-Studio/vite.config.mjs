import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { engineFiles } from './src/engine/files.js'
import { english, requireAll } from './english/translate.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))
const file = name => path.join(root, name)
const read = name => readFileSync(file(name), 'utf8').replace(/^\uFEFF/, '')
// STUDIO_LANG=en makes the English edition. See english/translate.mjs.
const isEnglish = process.env.STUDIO_LANG === 'en'
const script = name => isEnglish ? english(read(name), name) : read(name)
const dataUri = name => 'data:image/svg+xml;base64,' + readFileSync(file(name)).toString('base64')
// The finished page is one file that opens offline, so every picture travels inside it.
const withPictures = code => code.replace(/assets\/([a-zA-Z-0-9]+\.svg)/g, name => dataUri(name))

function studio() {
  const modules = {
    // The files share one scope. Its live values reach the components through api.js.
    'virtual:engine': () => [read('src/engine/imports.js'), ...['src/engine/api.js', ...engineFiles].map(name => `// ── ${name} ──\n${withPictures(script(name))}`)].join('\n;\n'),
    'virtual:pictures': () => {
      const names = readdirSync(file('assets')).filter(name => name.endsWith('.svg'))
      return 'export default ' + JSON.stringify(Object.fromEntries(names.map(name => [name.replace('.svg', ''), dataUri('assets/' + name)])))
    },
    // Opening a STEP file needs this converter. It is embedded to avoid any network access.
    'virtual:step-runtime': () => {
      const dir = 'node_modules/occt-import-js/dist/'
      const licences = ['license.occt-import-js.txt', 'license.occt.txt'].map(name => read(dir + name)).join('\n').replaceAll('*/', '* /')
      const parts = ['occt-import-js.js', 'occt-import-js.wasm'].map(name => readFileSync(file(dir + name), 'base64'))
      return `/*! occt-import-js 0.0.23 • https://github.com/kovacsv/occt-import-js/tree/0.0.23\n${licences}\n*/\nexport default ${JSON.stringify(parts)}`
    },
  }
  const watched = new Set(['src/engine/imports.js', 'src/engine/api.js', ...engineFiles].map(file))
  return {
    name: 'studio',
    resolveId: id => id in modules ? '\0' + id : undefined,
    load(id) {
      if (id[0] !== '\0' || !(id.slice(1) in modules)) return
      if (id === '\0virtual:engine') watched.forEach(name => this.addWatchFile(name))
      return modules[id.slice(1)]()
    },
    transform: {
      order: 'pre',
      handler(code, id) {
        const name = path.relative(root, id.split('?')[0]).replaceAll('\\', '/')
        if (isEnglish && /^(?!node_modules|\.\.).*\.jsx?$/.test(name)) return { code: english(code, name), map: null }
      },
    },
    transformIndexHtml: { order: 'pre', handler: html => isEnglish ? html.replace('lang="zh-CN"', 'lang="en" data-edition="en"').replace(/<title>.*?<\/title>/, '<title>Stack Anyway V2 · Workbench</title>')
      .replace('</head>', () => '<style>' + read('english/english.css') + '</style>\n</head>') : html },
    buildEnd(error) { if (isEnglish && !error) requireAll() },
    handleHotUpdate({ file: changed, server }) {
      if (!watched.has(changed)) return
      server.moduleGraph.invalidateAll()
      server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}

export default defineConfig({
  root,
  plugins: [react(), studio()],
  build: { outDir: isEnglish ? 'dist/en' : 'dist', target: 'es2022', assetsInlineLimit: Infinity, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 40000, license: false },
})
