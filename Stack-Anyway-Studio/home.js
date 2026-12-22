// Start page: one input in the middle of the blank board. The project chat opens with the first message.
function syncHome() {
  const home = stage === 'canvas' && !S.nodes.length && !messages.length && !guide.active()
  if (home === atHome) return
  atHome = home
  document.body.classList.toggle('home', home)
  document.body.classList.toggle('leftHome', !home)
  resizeWorkspace()
}
function installHome() {
  const input = $('#startPrompt')
  const form = $('#startForm')
  const send = $('#startSend')
  const sync = () => (send.disabled = !input.value.trim())
  input.oninput = sync
  input.onkeydown = (e) => {
    if (!e.isComposing && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      form.requestSubmit()
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    const text = input.value.trim()
    if (!text) return
    input.value = ''
    sync()
    ask(text)
  }
}
