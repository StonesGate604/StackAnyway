import { inEnglish } from '../lib/language.js'

// Example pictures. RoboCam is taken from the workbench, the lessons from the screens they show,
// the others are simple drawings. A name ending in -en is the same picture in the English edition.
const files = import.meta.glob('./pictures/*.webp', { eager: true, import: 'default' })
export const pictures = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(11, -5), url]))
if (inEnglish) for (const name of Object.keys(pictures)) if (name.endsWith('-en')) pictures[name.slice(0, -3)] = pictures[name]
