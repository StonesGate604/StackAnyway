import { inEnglish } from '../lib/language.js'

// Example pictures. Works are product renders with one set of lights, lessons are taken from the
// screens they show. A name ending in -en is the same picture in the English edition.
const files = import.meta.glob('./pictures/*.webp', { eager: true, import: 'default' })
export const pictures = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(11, -5), url]))
if (inEnglish) for (const name of Object.keys(pictures)) if (name.endsWith('-en')) pictures[name.slice(0, -3)] = pictures[name]
