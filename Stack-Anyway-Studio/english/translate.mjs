// Makes the English edition. The Chinese source stays the only source: at build time every
// Chinese text in the scripts is looked up in text.json, and every Chinese rule that reads
// what the user typed in patterns.json. A text without a translation stops the build.
//
// A key is one run of text: a template or JSX is cut at tags, quotes and line breaks, and
// each expression inside a run becomes {0}, {1}… which the translation may reorder. Icons cut
// a run too. {0|item|items} writes the number and picks the word that goes with it.
// "file.js::key" overrides a key for one file.
//
// To translate new text: run the English build, copy each key it reports into text.json or
// patterns.json and write the English beside it.
import { readFileSync } from 'node:fs'
import { parseSync } from 'vite'

const han = /[\p{Script=Han}，。：；！？、「」（）]/u
const load = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))
const text = load('text.json'), patterns = load('patterns.json')
export const missing = new Map(), used = new Set()

function find(table, key, file, info) {
  for (const k of [`${file}::${key}`, key]) if (Object.hasOwn(table, k)) { used.add((info.regex ? 'rule ' : '') + k); return table[k] }
  const id = (info.regex ? 'rule ' : '') + key
  if (!missing.has(id)) missing.set(id, { file, ...info })
}

// 'a' + b + 'c' reads as one sentence, so it is translated as one.
const isText = node => node.type === 'TemplateLiteral' || node.type === 'Literal' && typeof node.value === 'string' || isJoin(node)
const isJoin = node => node.type === 'BinaryExpression' && node.operator === '+' && (isText(node.left) || isText(node.right))
const flat = node => isJoin(node) ? [...flat(node.left), ...isText(node.right) && isJoin(node.right) ? flat(node.right) : [node.right]] : [node]

// parts: strings and { code, src } expressions, in reading order
function runs(parts, file, line, escape, wrap, cut) {
  let out = '', run = []
  const flush = () => {
    const words = run.filter(p => typeof p === 'string').join('')
    if (!han.test(words)) out += run.map(p => typeof p === 'string' ? escape(p) : wrap(p.code)).join('')
    else {
      const slots = []
      const raw = run.map(p => typeof p === 'string' ? p : `{${slots.push(p) - 1}}`).join('')
      const [, before, key, after] = raw.match(/^(\s*)([^]*?)(\s*)$/)
      let to = find(text, key, file, { line, slots: slots.map(s => s.src) }) ?? key
      if (before) to = to.trimStart()
      if (after) to = to.trimEnd()
      out += escape(before) + to.split(/(\{\d+(?:\|[^{}]*)?\})/).map(piece => {
        const [, n, one, many] = piece.match(/^\{(\d+)(?:\|([^|]*)\|(.*))?\}$/) || []
        if (!slots[n]) return escape(piece)
        const { code } = slots[n]
        if (!one) return wrap(code)
        const count = braces => `(n => n + (Number(n) === 1 ? ${JSON.stringify(' ' + one)} : ${JSON.stringify(' ' + many)}))(${braces ? code.slice(1, -1) : code})`
        return cut === lines ? `{${count(true)}}` : wrap(count())
      }).join('') + escape(after)
    }
    run = []
  }
  for (const p of parts) {
    if (typeof p !== 'string') {
      if (/^(I|relayIcon|portrait)\(/.test(p.src)) { flush(); out += wrap(p.code) } else run.push(p)
      continue
    }
    p.split(cut).forEach((piece, i) => {
      if (i % 2) { flush(); out += escape(piece) } else if (piece) run.push(piece)
    })
  }
  flush()
  return out
}

const lines = /(\n\s*)/ // the cuts in JSX, where a slot is { code } with its braces
const markup = /(<[a-zA-Z/!][^<>"\n]*|["\n<>]+)/
// Notes break their Chinese lines by hand. Where a line only continues a sentence, let English wrap by itself.
const unwrap = s => /[;{}=]|\/\//.test(s) ? s : s.replace(/([^\n])\n(?=[a-z])/g, '$1 ')
const inTemplate = s => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')
const inJsx = s => s.replace(/[{}<>]/g, c => `{'${c}'}`)

export function english(code, file) {
  if (!han.test(code)) return code
  const { program, errors } = parseSync(file.endsWith('.jsx') ? file : file.replace(/\.\w+$/, '.js'), code, { sourceType: 'module' })
  if (errors.length) throw Error(file + ': ' + errors[0].message)
  const lineOf = at => code.slice(0, at).split('\n').length
  const children = node => Object.entries(node).flatMap(([k, v]) => k === 'type' ? [] : Array.isArray(v) ? v : [v]).filter(v => v && typeof v === 'object' && typeof v.type === 'string')

  // Returns the node's source with every text inside it translated.
  function print(node, parent) {
    const line = lineOf(node.start), src = code.slice(node.start, node.end)
    if (!han.test(src)) return src
    if (node.type === 'Literal' && node.regex) {
      const to = find(patterns, node.regex.pattern, file, { line, regex: true })
      return to === undefined ? src : `/${to}/${node.regex.flags.replace('i', '')}i`
    }
    if (node.type === 'Literal' && typeof node.value === 'string') {
      const to = unwrap(runs([node.value], file, line, s => s, s => s, markup))
      return parent?.type === 'JSXAttribute' ? `{${JSON.stringify(to)}}` : JSON.stringify(to)
    }
    if (node.type === 'Identifier') return parent?.type === 'MemberExpression' ? src : JSON.stringify(runs([node.name], file, line, s => s, s => s, markup))
    if (node.type === 'TemplateLiteral' && parent?.type !== 'TaggedTemplateExpression') {
      const parts = node.quasis.flatMap((q, i) => [q.value.cooked, ...node.expressions[i] ? [{ code: print(node.expressions[i], node), src: code.slice(node.expressions[i].start, node.expressions[i].end) }] : []])
      return '`' + runs(parts, file, line, inTemplate, s => '${' + s + '}', markup) + '`'
    }
    const joined = isJoin(node) && flat(node)
    if (joined) {
      const parts = joined.map(n => n.type === 'Literal' && typeof n.value === 'string' ? n.value : { code: print(n, node), src: code.slice(n.start, n.end) })
      return '`' + runs(parts, file, line, inTemplate, s => '${' + s + '}', markup) + '`'
    }
    if (node.type === 'MemberExpression' && !node.computed && han.test(node.property.name || '')) {
      return print(node.object, node) + `[${JSON.stringify(runs([node.property.name], file, line, s => s, s => s, markup))}]`
    }
    if (node.type === 'JSXElement' || node.type === 'JSXFragment') {
      const [open, close] = node.type === 'JSXElement' ? [node.openingElement, node.closingElement] : [node.openingFragment, node.closingFragment]
      let out = print(open, node), parts = []
      const flush = () => { out += runs(parts, file, line, inJsx, s => s, lines); parts = [] }
      for (const c of node.children) {
        if (c.type === 'JSXText') parts.push(c.value)
        else if (c.type === 'JSXExpressionContainer') parts.push({ code: print(c, node), src: code.slice(c.start + 1, c.end - 1) })
        else { flush(); out += print(c, node) }
      }
      flush()
      return out + (close ? code.slice(close.start, close.end) : '')
    }
    let out = '', at = node.start, seen = -1
    const shorthand = node.type === 'Property' && node.shorthand
    if (shorthand) throw Error(`${file}:${line}: write this shorthand property out`)
    for (const c of children(node).sort((a, b) => a.start - b.start)) {
      if (c.start < at || c.start === seen) continue
      seen = c.start
      out += code.slice(at, c.start) + print(c, node)
      at = c.end
    }
    return out + code.slice(at, node.end)
  }
  return print({ ...program, start: 0, end: code.length })
}

export function requireAll() {
  if (!missing.size) return
  const list = [...missing].map(([key, at]) => `  ${at.file}:${at.line}  ${key}`).join('\n')
  throw Error(`${missing.size} texts have no English yet. Add them to english/text.json, or to english/patterns.json where marked "rule":\n${list}`)
}
