// Show where a search result is, once its page has been drawn.
export function flash(find, tries = 20) {
  const e = find()
  if (!e) return tries ? void setTimeout(() => flash(find, tries - 1), 60) : undefined
  e.scrollIntoView({ block: 'center', inline: 'nearest' })
  e.classList.remove('fdFound')
  void e.offsetWidth
  e.classList.add('fdFound')
  setTimeout(() => e.classList.remove('fdFound'), 2400)
}
