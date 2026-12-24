import { useMemo } from 'react'
import pictures from 'virtual:pictures'
import { glyphs } from './glyphs.js'

// Lucide outlines, or the Figma export of the same name where there is one.
export function Icon({ name, size = 18 }) {
  if (pictures[name] && name !== 'AudioLines') return <img className={'glyph g-' + name} width={size} height={size} alt="" src={pictures[name]} />
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: glyphs[name] }} />
}

// A button that asks the studio for something. The command is written on the button and one
// listener in studio.js runs it, so menus, chat replies and components share the same words.
export const Command = ({ run, children, ...rest }) => <button type="button" data-c={run} {...rest}>{children}</button>

export const IconCommand = ({ run, icon, title, className = 'icon', size = 19 }) =>
  <Command run={run} className={className} title={title} aria-label={title}><Icon name={icon} size={size} /></Command>

// One row of a list in a dialog.
export const Entry = ({ run, icon, note, on, marker = 'ChevronRight', children }) =>
  <Command run={run} className={'entry' + (on ? ' on' : '')}><Icon name={icon} size={19} /><span>{children}{note && <small>{note}</small>}</span>{marker && <Icon name={marker} size={16} />}</Command>

export const Pair = ({ name, children }) => <div className="kv"><span>{name}</span><b>{children}</b></div>

// Markup the engine still writes itself. It is trusted: people's own words are escaped there.
export function Markup({ as: Tag = 'span', html, ...rest }) {
  const inner = useMemo(() => ({ __html: html }), [html])
  return <Tag {...rest} dangerouslySetInnerHTML={inner} />
}
export const cx = (...names) => names.filter(Boolean).join(' ')
