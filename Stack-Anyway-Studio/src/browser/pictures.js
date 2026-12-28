import { inEnglish } from '../lib/language.js'

// Example pictures. RoboCam is a render of the real model, lessons are taken from the screens they
// show. Every other work has a grey frame. Its finished render waits in pictures/renders/: move the
// file up one folder to show it. A name ending in -en is the same picture in the English edition.
const files = import.meta.glob('./pictures/*.webp', { eager: true, import: 'default' })
export const pictures = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(11, -5), url]))
if (inEnglish) for (const name of Object.keys(pictures)) if (name.endsWith('-en')) pictures[name.slice(0, -3)] = pictures[name]

// The same grey frame for the whiteboard, where a picture has to be a file.
pictures.blank = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="960"><path fill="#e3e6eb" d="M0 0h1280v960H0z"/><g transform="translate(580 420) scale(5)" fill="none" stroke="#a3a9b5" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/></g></svg>')
