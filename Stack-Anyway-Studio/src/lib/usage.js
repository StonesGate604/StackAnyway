import { emit } from '../bridge.js'
import { inEnglish } from './language.js'

// This offline prototype has no account API. Demo usage is kept apart from projects and undo.
const key = 'stack-anyway:demo-tokens'
const limit = 20000
let used = 12480
try {
  const value = localStorage.getItem(key)
  if (value !== null && Number.isSafeInteger(+value) && +value >= 0) used = +value
} catch {}
const fmt = n => n.toLocaleString(inEnglish ? 'en-US' : 'zh-CN')

export const usage = {
  get percent() { return Math.min(100, Math.round((used * 1000) / limit) / 10) },
  get text() { return `${fmt(used)} / ${fmt(limit)}` },
  count(question, answer) {
    const text = question + '\n' + answer
    const ascii = text.match(/[\x00-\x7f]/g)?.length || 0
    used = Math.min(limit, used + Math.ceil(ascii / 4) + text.length - ascii)
    try { localStorage.setItem(key, String(used)) } catch {}
    emit()
  },
}
