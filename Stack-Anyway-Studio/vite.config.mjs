import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { engineFiles } from './src/engine/files.js'
import { english, requireAll } from './english/translate.mjs'
import { separate, modelFile, head } from './web.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))
const file = name => path.join(root, name)
const read = name => readFileSync(file(name), 'utf8').replace(/^\uFEFF/, '')
// STUDIO_LANG=en makes the English edition. See english/translate.mjs.
const isEnglish = process.env.STUDIO_LANG === 'en'
// STUDIO_WEB=1 makes the published page, with large files kept beside it. See web.mjs.
const isWeb = process.env.STUDIO_WEB === '1'
const script = name => isEnglish ? english(read(name), name) : read(name)
const dataUri = name => 'data:image/svg+xml;base64,' + readFileSync(file(name)).toString('base64')
// The finished page is one file that opens offline, so every picture travels inside it.
const withPictures = code => code.replace(/assets\/([a-zA-Z-0-9]+\.svg)/g, name => dataUri(name))

// The English edition changes the page's language, title and spacing.
const page = html => isEnglish ? html.replace('lang="zh-CN"', 'lang="en" data-edition="en"').replace(/<title>.*?<\/title>/, '<title>Stack Anyway V2 · Workbench</title>')
      .replace('</head>', () => '<style>' + read('english/english.css') + '</style>\n</head>') : html

function studio() {
  let emit
  const apart = (code, name = '') => isWeb ? separate(code, name, emit) : code
  const modules = {
    // The files share one scope. Its live values reach the components through api.js.
    'virtual:engine': () => [read('src/engine/imports.js'), ...['src/engine/api.js', ...engineFiles].map(name => `// ── ${name} ──\n${apart(withPictures(script(name)), name)}`)].join('\n;\n'),
    // Empty in the offline file, where the model is part of the script.
    'virtual:model-file': () => 'export default ' + JSON.stringify(isWeb ? modelFile(read('fusion-data.js'), emit) : ''),
    'virtual:pictures': () => {
      const names = readdirSync(file('assets')).filter(name => name.endsWith('.svg'))
      return apart('export default ' + JSON.stringify(Object.fromEntries(names.map(name => [name.replace('.svg', ''), dataUri('assets/' + name)]))))
    },
    // Opening a STEP file needs this converter. The offline file embeds it to avoid any
    // network access; the published page fetches it when the first STEP file is opened.
    'virtual:step-runtime': () => {
      const dir = 'node_modules/occt-import-js/dist/'
      const licences = ['license.occt-import-js.txt', 'license.occt.txt'].map(name => read(dir + name)).join('\n').replaceAll('*/', '* /')
      if (isWeb) {
        const urls = ['occt-import-js.js', 'occt-import-js.wasm'].map(name => {
          const fileName = 'step/' + name
          emit({ type: 'asset', fileName, source: readFileSync(file(dir + name)) })
          return fileName
        })
        emit({ type: 'asset', fileName: 'licenses.txt', source: 'three.js\n' + read('node_modules/three/LICENSE') + '\nocct-import-js 0.0.23, https://github.com/kovacsv/occt-import-js/tree/0.0.23\n' + licences })
        return `const get = url => fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r })
export default () => Promise.all([get('${urls[0]}').then(r => r.text()), get('${urls[1]}').then(r => r.arrayBuffer())])`
      }
      const parts = ['occt-import-js.js', 'occt-import-js.wasm'].map(name => readFileSync(file(dir + name), 'base64'))
      return `/*! occt-import-js 0.0.23 • https://github.com/kovacsv/occt-import-js/tree/0.0.23\n${licences}\n*/\nconst parts = ${JSON.stringify(parts)}
export default async () => [atob(parts[0]), Uint8Array.from(atob(parts[1]), c => c.charCodeAt(0)).buffer]`
    },
  }
  const watched = new Set(['src/engine/imports.js', 'src/engine/api.js', ...engineFiles].map(file))
  return {
    name: 'studio',
    resolveId: id => id in modules ? '\0' + id : undefined,
    load(id) {
      if (id[0] !== '\0' || !(id.slice(1) in modules)) return
      emit = asset => this.emitFile(asset)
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
    transformIndexHtml: { order: 'pre', handler: html => isWeb ? head(page(html), isEnglish ? 'en' : 'zh', dataUri) : page(html) },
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
  base: isWeb ? './' : '/',
  // Relative addresses keep working wherever the page is hosted.
  experimental: isWeb ? { renderBuiltUrl: (name, { hostType }) => hostType === 'js' ? { runtime: JSON.stringify(name) } : { relative: true } } : {},
  define: { __WEB__: JSON.stringify(isWeb) },
  build: { outDir: (isWeb ? 'dist/web' : 'dist') + (isEnglish ? '/en' : ''), target: 'es2022', assetsInlineLimit: isWeb ? 0 : Infinity,
    // A project keeps the address of the picture it was started with, so pictures keep plain names.
    rollupOptions: isWeb ? { output: { assetFileNames: asset => /\.webp$/.test(asset.names[0]) ? 'pictures/[name][extname]' : 'assets/[name]-[hash][extname]' } } : {},
    cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 40000, license: false },
})
