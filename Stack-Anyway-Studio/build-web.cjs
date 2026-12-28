// Builds the published pages into dist/web: Chinese at the root, English in en/.
// .github/workflows/pages.yml runs this after every change to main.
process.chdir(__dirname)
process.env.STUDIO_WEB = '1'
async function run() {
  const { build } = await import('vite')
  // English second, because the Chinese build empties the folder.
  for (const language of ['zh', 'en']) {
    process.env.STUDIO_LANG = language
    await build({ configFile: 'vite.config.mjs', logLevel: 'warn' })
  }
}
run().catch(e => { console.error(e); process.exit(1) })
