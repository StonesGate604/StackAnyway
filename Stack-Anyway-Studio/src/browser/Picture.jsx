import { Icon } from '../lib/ui.jsx'
import { pictures } from './pictures.js'

// A work without a picture shows a grey frame of the same size. kind picks a version
// that leaves room for words, or one for a wide frame.
export const Picture = ({ id, kind, alt = '' }) => {
  const src = pictures[id + '-' + kind] || pictures[id]
  return src ? <img src={src} alt={alt} draggable="false" /> : <i className="pbNoPicture" role={alt ? 'img' : undefined} aria-label={alt || undefined}><Icon name="Image" size={28} /></i>
}
