// Example pictures. RoboCam is taken from the workbench, the others are simple drawings.
const files = import.meta.glob('./pictures/*.webp', { eager: true, import: 'default' })
export const pictures = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(11, -5), url]))
