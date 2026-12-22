// Apply the palette before the first paint, independent of the open project or stage.
;(() => {
  const body = document.body
  const preference = 'stack-anyway-v2:appearance'
  let theme = 'light'
  try {
    if (!body.hasAttribute('data-start-light') && localStorage.getItem(preference) === 'dark')
      theme = 'dark'
  } catch {}
  body.dataset.theme = theme
  document.addEventListener('DOMContentLoaded', () => {
    const controls = document.querySelectorAll('[data-theme-option]')
    const sync = () => {
      controls.forEach((b) => b.setAttribute('aria-pressed', b.dataset.themeOption === body.dataset.theme))
    }
    sync()
    controls.forEach((button) =>
      button.addEventListener('click', () => {
        const choice = button.dataset.themeOption
        body.dataset.theme = choice
        sync()
        try {
          localStorage.setItem(preference, choice)
        } catch {}
      }),
    )
  })
})()
