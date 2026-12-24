import { engine } from '../bridge.js'
import { flash } from '../lib/flash.js'

const most = 4
const versionHue = '#ffca3d'
const flat = s => String(s || '').replace(/\s*\n\s*/g, '')

// Only what the project already holds, so search never turns into a menu of features.
export function gather() {
  const { isRobo, rcLab, S, snaps, go, history, showNote } = engine
  const robo = isRobo()
  return [
    ...(robo ? rcLab.index() : []),
    ...(robo ? S.trail || [] : []).slice(-3).map((t, i) => ({
      kind: '修改记录', title: t.what, note: `因为你说「${flat(t.from?.text)}」`, icon: 'History', hue: versionHue,
      open: () => { go('ship'); flash(() => document.querySelectorAll('.hoTrail > li')[i]) },
    })),
    ...snaps.map(s => ({
      kind: '版本', title: s.label || '未命名版本', note: `#${s.seq} · ${s.name || '旧记录'} · ${s.time || ''}`, icon: 'GitBranch', hue: versionHue,
      open: () => { history(); flash(() => document.querySelector(`#modal [data-c="compare:${s.seq}"]`)?.closest('.vhRow')) },
    })),
    ...S.nodes.filter(n => n.title || n.text).map(n => ({
      kind: '白板', title: flat(n.title || n.text), note: n.title && flat(n.text) !== flat(n.title) ? flat(n.text) : '',
      icon: n.type === 'picture' || n.type === 'image' ? 'Image' : n.type === 'shape' ? 'Workflow' : 'StickyNote',
      open: () => showNote(n.id),
    })),
  ]
}

// Every word has to appear. A match in the title comes first.
export function match(all, q) {
  const words = q.toLowerCase().split(/\s+/)
  const found = all.filter(r => words.every(w => (r.title + '\n' + (r.note || '')).toLowerCase().includes(w)))
  const score = r => r.title.toLowerCase() === words.join(' ') ? 0 : words.every(w => r.title.toLowerCase().includes(w)) ? 1 : 2
  // Kinds keep their order, except that an exact name puts its kind first.
  const kinds = [...new Set([...found.filter(r => !score(r)), ...found].map(r => r.kind))]
  const shown = kinds.flatMap(kind => found.filter(r => r.kind === kind).sort((a, b) => score(a) - score(b)).slice(0, most))
  return { shown, more: found.length - shown.length }
}

// The words go to 小栈 exactly as typed.
export function handOver(q) {
  const { isWorking, promptBox, composer, chat, isRobo, openAI, ask, go, rcLab } = engine
  if (isWorking()) { promptBox.value = q; composer(); return chat() }
  if (!isRobo()) { openAI(); return ask(q) }
  go('engine')
  rcLab.hear(q)
}
