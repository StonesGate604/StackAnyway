// This offline prototype has no account API. Keep demo usage separate from projects and undo.
const tokenMeter = (() => {
  const key = 'stack-anyway:demo-tokens'
  const limit = 20000
  let used = 12480
  try {
    const value = localStorage.getItem(key)
    if (value !== null && Number.isSafeInteger(+value) && +value >= 0) used = +value
  } catch {}
  const percent = () => Math.min(100, Math.round((used * 1000) / limit) / 10)
  const fmt = (n) => n.toLocaleString('zh-CN')
  function display() {
    const value = percent()
    const ring = $('#usageArc')
    ring.setAttribute('stroke-dasharray', value + ' 100')
    ring.style.visibility = value ? 'visible' : 'hidden'
    document.documentElement.style.setProperty(
      '--usage-color',
      value >= 95 ? '#ff837a' : value >= 80 ? '#ffbf62' : '#59d7ef',
    )
    const user = $('#avatar')
    user.title = `Token 已用 ${fmt(used)} / ${fmt(limit)}（${value}%）· 演示数据`
    user.setAttribute('aria-label', '个人菜单，' + user.title)
  }
  display()
  return {
    add(amount) {
      used = Math.min(limit, used + amount)
      try {
        localStorage.setItem(key, String(used))
      } catch {}
      display()
    },
    summary() {
      return `<div class="quotaSummary" role="group" aria-label="Token 用量（演示）">
        <div>Token 用量 <span>演示</span><strong>${percent()}%</strong></div>
        <div class="usageTrack" aria-hidden="true"><i style="width:${percent()}%"></i></div>
        <p>已用 ${fmt(used)} / ${fmt(limit)}</p>
      </div><hr role="separator">`
    },
  }
})()
function countDemoTokens(question, answer) {
  const text = question + '\n' + answer
  const ascii = text.match(/[\x00-\x7f]/g)?.length || 0
  tokenMeter.add(Math.ceil(ascii / 4) + text.length - ascii)
}

// Project, editing and local avatar menus. Commands share the editor's undo history.
;(() => {
  const menu = $('#appMenu')
  const avatar = $('#avatar .portrait')
  const picker = $('#pickAvatar')
  const key = 'stack-anyway:local-avatar'
  const defaultPicture = avatar.firstElementChild
  let owner = null
  function picture(data) {
    if (!data?.startsWith('data:image/jpeg;base64,')) {
      avatar.replaceChildren(defaultPicture)
      return
    }
    const image = new Image()
    image.alt = ''
    image.src = data
    avatar.replaceChildren(image)
  }
  try {
    picture(localStorage.getItem(key))
  } catch {}
  picker.addEventListener('change', async () => {
    const file = picker.files[0]
    picker.value = ''
    if (!file) return
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error()
      const img = await createImageBitmap(file)
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 144
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#9dcfff'
      ctx.fillRect(0, 0, 144, 144)
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 144, 144)
      img.close()
      const data = canvas.toDataURL('image/jpeg', 0.9)
      picture(data)
      try {
        localStorage.setItem(key, data)
        notify('头像已保存在本机')
      } catch {
        notify('存储空间不足，头像仅本次生效')
      }
    } catch {
      notify('请选择 PNG、JPG 或 WebP 图片')
    }
  })
  function items(type) {
    if (type === 'profile')
      return [
        ['picture', 'Image', '更换头像'],
        ...(avatar.firstElementChild === defaultPicture ? [] : [['resetPicture', 'Undo2', '恢复默认头像']]),
        null,
        ['projects', 'FolderOpen', '我的项目'],
        ['help', 'CircleHelp', '操作帮助'],
      ]
    if (type === 'file')
      return [
        ['new', 'Plus', '新建项目'],
        ['projects', 'FolderOpen', '我的项目'],
        ['rename', 'PenLine', '重命名项目'],
        null,
        ['snapshot', 'GitBranch', '保存当前版本'],
        ['history', 'History', '版本历史'],
        null,
        ...(stage === 'canvas'
          ? [
              ['pic', 'Image', '导入图片'],
              ['modelEntry', 'Box', '导入 3D 模型'],
            ]
          : []),
        ['example', 'Layers', '新建 RoboCam 示例'],
      ]
    const actions = [
      ['undo', 'Undo2', '撤销', 'Ctrl Z', !hist.length],
      ['redo', 'Redo2', '重做', 'Ctrl ⇧ Z', !future.length],
    ]
    if (stage === 'design')
      return [
        ...actions,
        null,
        ['refs', 'Layers', '编辑引用素材'],
        ['duration', 'SlidersHorizontal', '调整反馈时长'],
      ]
    if (stage === 'engine')
      return [
        ...actions,
        null,
        ['duration', 'SlidersHorizontal', '调整反馈时长'],
        ['pin', 'Cpu', '调整引脚'],
        ['wall', 'Box', '调整外壳壁厚'],
      ]
    if (stage === 'ship') return [...actions, null, ['engine', 'Cpu', '返回工程调整']]
    const selection = sel.map(by).filter(Boolean)
    const empty = !selection.length
    const edge = empty && selectedLink >= 0
    return [
      ...actions,
      null,
      ['copyNodes', 'Copy', '复制', 'Ctrl C', empty],
      ['pasteNodes', 'FileText', '粘贴', 'Ctrl V', !objectClipboard],
      ['duplicate', 'Layers', '创建副本', 'Ctrl D', empty],
      [edge ? 'deleteEdge' : 'deleteNode', 'Trash2', edge ? '删除连线' : '删除', 'Del', empty && !edge],
      null,
      ['selectAll', 'SquareDashedMousePointer', '全选', 'Ctrl A', !S.nodes.length],
      ['group', 'Box', selection[0]?.group ? '取消编组' : '编组', 'Ctrl G', selection.length < 2],
      ['fit', 'Scan', '适应画布', 'F'],
    ]
  }
  function dismiss(restore = false) {
    if (!owner) return
    const trigger = owner
    owner = null
    trigger.setAttribute('aria-expanded', 'false')
    menu.hidden = true
    menu.replaceChildren()
    if (restore) trigger.focus({ preventScroll: true })
  }
  function open(trigger, last = false) {
    dismiss()
    hideMenus()
    owner = trigger
    const type = trigger.dataset.menu
    trigger.setAttribute('aria-expanded', 'true')
    menu.setAttribute('aria-label', trigger.getAttribute('aria-label') || trigger.textContent)
    menu.innerHTML = items(type)
      .map((row) => {
        if (!row) return '<hr role="separator">'
        const [cmd, icon, label, keys, disabled] = row
        return `<button type="button" tabindex="-1" role="menuitem" data-option="${cmd}" ${disabled ? 'disabled' : ''}>${I(icon, 16)}${label}${keys ? '<kbd>' + keys + '</kbd>' : ''}</button>`
      })
      .join('')
    if (type === 'profile') menu.insertAdjacentHTML('afterbegin', tokenMeter.summary())
    const rect = trigger.getBoundingClientRect(),
      top = rect.bottom + (type === 'profile' ? 8 : 5)
    menu.style.top = top + 'px'
    menu.style.maxHeight = innerHeight - top - 8 + 'px'
    menu.hidden = false
    menu.style.left =
      cap(
        type === 'profile' ? rect.right - menu.offsetWidth : rect.left,
        8,
        innerWidth - menu.offsetWidth - 8,
      ) + 'px'
    const buttons = $$('#appMenu button:enabled')
    buttons.at(last ? -1 : 0)?.focus({ preventScroll: true })
  }
  for (const trigger of $$('header [data-menu]')) {
    trigger.addEventListener('click', () => (owner === trigger ? dismiss(true) : open(trigger)))
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        open(trigger, e.key === 'ArrowUp')
      }
    })
  }
  menu.addEventListener('click', (e) => {
    const button = e.target.closest('[data-option]')
    if (!button || button.disabled) return
    const cmd = button.dataset.option
    dismiss(true)
    if (cmd === 'picture') return picker.click()
    if (cmd === 'resetPicture') {
      try {
        localStorage.removeItem(key)
      } catch {}
      picture()
      return
    }
    if (cmd === 'rename') {
      run('project')
      $('#rename').focus()
      $('#rename').select()
      return
    }
    run(cmd)
  })
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (owner && !menu.contains(e.target) && !owner.contains(e.target)) dismiss()
    },
    true,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (!owner) return
      e.stopPropagation()
      if (e.key === 'Tab') {
        dismiss(true)
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        dismiss(true)
        return
      }
      if (e.key === 'Enter' || e.code === 'Space') return
      if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
      e.preventDefault()
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const triggers = $$('header [data-menu]')
        open(
          triggers[
            (triggers.indexOf(owner) + (e.key === 'ArrowRight' ? 1 : -1) + triggers.length) %
              triggers.length
          ],
        )
        return
      }
      const buttons = $$('#appMenu button:enabled')
      const current = buttons.indexOf(document.activeElement)
      const i =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? buttons.length - 1
            : current + (e.key === 'ArrowDown' ? 1 : -1)
      buttons[(i + buttons.length) % buttons.length]?.focus()
    },
    true,
  )
  window.addEventListener('resize', () => dismiss())
  window.addEventListener('blur', () => dismiss())
})()
