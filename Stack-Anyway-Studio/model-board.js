// Binary assets live outside the JSON revision history. Only stable ids and metadata enter snapshots.
const memoryModels = new Map()
let dbHandle,
  modelBusy = false,
  currentModel = null
function modelDb() {
  return (dbHandle ??= new Promise((ok, fail) => {
    const request = indexedDB.open('stack-anyway-models', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files')
    request.onsuccess = () => ok(request.result)
    request.onerror = () => fail(request.error)
  }))
}
async function modelStore(key, record) {
  if (memoryModels.has(key) && !record) return memoryModels.get(key)
  const db = await modelDb()
  return new Promise((ok, fail) => {
    const tr = db.transaction('files', record ? 'readwrite' : 'readonly')
    const store = tr.objectStore('files')
    const req = record ? store.put(record, key) : store.get(key)
    tr.oncomplete = () => ok(req.result)
    tr.onabort = () => fail(tr.error)
  })
}
function modelCard(n) {
  return `<section class="meshCard"><div class="meshImage"><img alt="模型预览" draggable="false" hidden><span>读取模型…</span><b>${esc(n.model.format)}</b>
 ${btn('viewModel:' + n.id, I('Box', 15) + '查看 3D', 'inspectMesh')}</div>
 <div class="meshTitle"><b data-field="title">${esc(n.title)}</b><small>${esc(n.part?.name || n.model.size.join(' × ') + ' ' + unitText(n))} · ${n.model.count} 个网格</small></div></section>`
}
function mountModels() {
  if (B.hidden) return
  for (const n of S.nodes.filter((m) => m.type === 'model')) {
    const target = el(n.id)?.querySelector('.meshImage')
    if (!target) continue
    const img = target.querySelector('img'),
      txt = target.querySelector('span')
    modelStore(n.asset)
      .then((record) => {
        if (!record) throw Error()
        if (!target.isConnected) return
        img.src = record.poster
        img.hidden = false
        txt.remove()
      })
      .catch(() => (txt.textContent = '找不到本机模型，请重新导入'))
  }
}
function modelEntry() {
  hideMenus()
  if (narrow.matches && chatVisible()) toggleAI()
  pop(
    '导入 3D 模型',
    `<button type="button" class="meshDrop" data-c="choose3D">${I('MeshGrid', 32)}<b>选择文件或拖到这里</b><small>GLB · glTF · OBJ · STL · STEP / STP</small></button>
 <p>单个文件最大 40 MB。请内嵌 glTF 资源，OBJ 仅读取几何。文件保存在本机。</p>
 ${item('demo3D', 'Box', '试用示例模型', '桌面控制器 · Dial-01.glb')}<p id="modelProgress" role="status"></p>`,
    'importMesh',
  )
  const box = $('.meshDrop')
  box.ondragover = (e) => {
    e.preventDefault()
    box.classList.add('hover')
  }
  box.ondragleave = () => box.classList.remove('hover')
  box.ondrop = (e) => {
    e.preventDefault()
    box.classList.remove('hover')
    importBoardFile(e.dataTransfer.files[0])
  }
}
function meshStatus(text, error = false) {
  const status = $('#modelProgress')
  if (status) {
    status.textContent = text
    status.classList.toggle('error', error)
  } else notify(text)
}
function busyMesh(flag) {
  modelBusy = flag
  $$('#modal.importMesh button:not([data-c=close])').forEach((b) => (b.disabled = flag))
}
async function importDemo() {
  if (modelBusy) return
  const owner = S
  busyMesh(true)
  meshStatus('准备示例模型…')
  try {
    const file = await boardMesh.demo()
    if (owner !== S || stage !== 'canvas') return
    busyMesh(false)
    await importBoardFile(file)
  } catch {
    meshStatus('生成示例失败，请选择本机文件。', true)
  } finally {
    busyMesh(false)
  }
}
async function importBoardFile(file, p) {
  if (stage !== 'canvas' || !file || modelBusy) return
  const ext = file.name.split('.').at(-1).toLowerCase()
  if (!['glb', 'gltf', 'obj', 'stl', 'stp', 'step'].includes(ext)) {
    if (!D.classList.contains('importMesh') || !D.open) {
      if (/^image\//.test(file.type))
        return imageAt(file, p || pos(B.clientWidth / 2, B.offsetTop + B.clientHeight * 0.46))
    }
    return meshStatus('支持 GLB、glTF、OBJ、STL、STEP 或 STP 模型。', true)
  }
  if (!file.size || file.size > 40 * 1024 * 1024)
    return meshStatus('请使用非空且不超过 40 MB 的模型文件。', true)
  const owner = S
  busyMesh(true)
  meshStatus('正在本机解析 ' + file.name + '…')
  let model
  try {
    await new Promise((r) => setTimeout(r, 35))
    model = await boardMesh.read(file)
    if (owner !== S || stage !== 'canvas') return
    const poster = boardMesh.view(model)
    const asset = crypto.randomUUID()
    const record = { file, poster }
    let cached = true
    try {
      await modelStore(asset, record)
    } catch {
      cached = false
      memoryModels.set(asset, record)
    }
    if (owner !== S || stage !== 'canvas') return
    if (D.open && D.classList.contains('importMesh')) closePanel()
    if (narrow.matches && chatVisible()) toggleAI()
    const center = p || pos(B.clientWidth * 0.5, B.offsetTop + B.clientHeight * 0.47)
    const n = {
      id: 'm' + uid++,
      title: file.name.slice(0, 95),
      asset,
      model: model.meta,
      type: 'model',
      w: 360,
      x: center.x - 180,
      y: center.y - 145,
      tags: ['结构'],
      intent: '参考借鉴',
      weight: 1,
    }
    if (!p && S.nodes.length) {
      const boundsNow = boardContentBounds()
      n.x = boundsNow.x + boundsNow.w + 140
      n.y = boundsNow.y + (boundsNow.h - 290) / 2
    }
    remember()
    S.nodes.push(n)
    sel = [n.id]
    mode = 'select'
    selectedLink = -1
    hideMenus()
    render()
    if (!p) fit()
    save()
    notify(
      cached
        ? '模型已放到画布。点击「查看 3D」旋转或选择零件。'
        : '浏览器存储不可用，模型仅在本次打开期间可用。',
    )
  } catch (e) {
    console.warn('Model import', e)
    meshStatus(
      /^[\u4e00-\u9fff]|^GLB|^STL/.test(e.message) || inEnglish && e.constructor === Error && e.message
        ? e.message
        : '无法读取模型，请检查格式、文件完整性及 WebGL 支持。',
      true,
    )
  } finally {
    model?.cleanup()
    busyMesh(false)
  }
}
function stopModel() {
  if (currentModel) {
    currentModel.close?.()
    currentModel = null
  }
}
async function openModel(id) {
  const n = by(id)
  if (!n || n.type !== 'model' || modelBusy) return
  stopModel()
  hideMenus()
  selectedLink = -1
  mode = 'select'
  sel = [id]
  wire()
  refresh()
  pop(
    '查看 3D 模型',
    `<div class="modelFile">${esc(n.title)} · ${esc(n.model.format)}</div>
 <div id="orbitArea"><span>载入模型…</span></div>
 <div class="orbitRow"><small>拖动旋转 · 滚轮缩放</small><button id="meshEdges">${I('MeshGrid', 15)}线框</button><button id="meshFit">${I('Scan', 15)}复位</button></div>
 <p class="meshFacts">${esc(modelFacts({ ...n, part: null }))} · ${n.model.triangles.toLocaleString()} 个三角面</p>
 <label>参考范围<select id="meshPart" disabled><option value="-1">整个模型</option></select></label>
 <div class="refActions"><button id="getMesh" class="pill" disabled>${I('Download', 16)}保存原文件</button><button id="applyMesh" class="main" disabled>${I('RefAim', 16)}设置参考意图</button></div>`,
    'modelViewer',
  )
  const host = $('#orbitArea'),
    select = $('#meshPart')
  let model
  try {
    const record = await modelStore(n.asset)
    if (!record) throw Error('missing')
    model = await boardMesh.read(record.file)
    if (!host.isConnected || !D.open) {
      model.cleanup()
      return
    }
    host.replaceChildren()
    const viewer = (currentModel = boardMesh.view(model, host))
    const list = model.meshes.slice(0, 500)
    list.forEach((m, i) => select.add(new Option(i + 1 + ' · ' + (m.name || '网格 ' + (i + 1)), i)))
    if (model.meshes.length > list.length) $('.meshFacts').textContent += ' · 可单独查看前 500 项'
    select.disabled = !!(list.length === 1)
    select.value = n.part && list[n.part.index] ? String(n.part.index) : '-1'
    const facts = $('.meshFacts').textContent
    let partSize
    select.onchange = () => {
      const index = Number(select.value)
      partSize = viewer.part(index)
      $('.meshFacts').textContent =
        index < 0
          ? facts
          : select.selectedOptions[0].text + ' · 零件包围盒 ' + partSize.join(' × ') + ' ' + unitText(n)
      $('.orbitRow small').textContent =
        '拖动旋转 · 滚轮缩放' + (list.length > 1 ? (index < 0 ? ' · 点选零件' : ' · 点空白返回') : '')
    }
    select.onchange()
    let press
    host.onpointerdown = (e) => {
      press = e.isPrimary && e.button === 0 ? [e.clientX, e.clientY] : null
    }
    host.onpointerup = (e) => {
      if (
        !press ||
        !e.isPrimary ||
        list.length < 2 ||
        Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 4
      )
        return
      press = null
      const index = viewer.pick(e.clientX, e.clientY)
      if (index >= list.length || Number(select.value) === index) return
      select.value = String(index)
      select.onchange()
    }
    let edge = false
    $('#meshEdges').onclick = (e) => {
      edge = !edge
      e.currentTarget.setAttribute('aria-pressed', edge)
      viewer.wire(edge)
    }
    $('#meshFit').onclick = () => viewer.reset()
    $('#getMesh').disabled = $('#applyMesh').disabled = false
    $('#getMesh').onclick = () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(record.file)
      a.download = record.file.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 12000)
    }
    $('#applyMesh').onclick = () => {
      const index = Number(select.value),
        part = index === -1 ? null : { index, name: select.selectedOptions[0].text, size: partSize }
      closePanel()
      if (n.part?.index !== part?.index)
        markChanges(() => {
          n.part = part
          render()
        })
      intentMenu()
    }
  } catch {
    model?.cleanup()
    host.textContent = '模型无法打开，请从本机重新导入。'
  }
}
$('#modal').addEventListener('close', () => {
  if (!$('#orbitArea') || !$('#modal').open) stopModel()
})
