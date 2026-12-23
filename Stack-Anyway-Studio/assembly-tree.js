// The display archive reuses geometry. A browser leaf identifies a placed
// occurrence, not a geometry key or a whole exploded-view motion group.
function createAssemblyBrowser(data, names) {
  const instances = data.instances.map(([part, key], index) => ({ part, key, index }))
  data.camera.forEach((_, i) => instances.push({ part: 14, key: 'cam' + i, index: instances.length }))
  const nodes = new Map(),
    owners = new Map()
  let serial = 100
  const numbered = (n) => String(n + 1).padStart(2, '0')
  const of = (g) => instances.filter((o) => o.part === g)
  const native = (key) => instances.find((o) => o.key === 'r' + key)
  const body = (o, name, id = serial++) => ({ id, name, part: o.part, members: [o.index], kids: [] })
  function component(id, name, kids, part = 0, link = false) {
    return { id, name, kids, part, link, members: kids.flatMap((k) => k.members) }
  }
  const folder = (name, kids, part = 0) => ({ ...component(serial++, name, kids, part), folder: true })
  const bodies = (list, name = '实体') => list.map((o, i) => body(o, name + ' ' + numbered(i)))
  const servo = (id, label, list, part, link = true) =>
    component(
      id,
      label,
      list.map((o, i) => body(o, ['中壳', '上盖', '底盖', '输出齿轮'][i])),
      part,
      link,
    )
  // Each populated board is exported as one multi-material Boolean mesh.
  const boards = component(
    17,
    '电路板',
    [7, 8].map((id) => ({ ...body(of(id)[0], names[id], id), link: true })),
  )
  const camera = component(
    14,
    names[14],
    of(14).map((o, i) =>
      body(o, ['环件 01', '镜片', '实体 03', '环件 02', '镜筒', '实体 06', '摄像头 PCB', '环件 03'][i]),
    ),
    14,
    true,
  )
  const sides = component(
    9,
    '侧面舵机',
    [servo(21, 'SC09 · 左侧', of(9).slice(0, 4), 9), servo(22, 'SC09 · 右侧', of(9).slice(4), 9)],
    9,
  )
  const head = component(15, '机身总成', [
    body(native(11), names[1], 1),
    component(
      2,
      names[2],
      [body(native(18), '外壳主体'), folder('辅助实体', bodies([15, 16, 17].map(native)), 13)],
      2,
    ),
    body(native(14), names[3], 3),
    camera,
    sides,
  ])
  const tilt = component(16, '俯仰总成', [
    servo(6, names[6], of(6), 6, false),
    body(native(29), '舵机支架', 23),
  ])
  const clip = component(
    5,
    names[5],
    [
      body(native(5), '背夹主体'),
      body(native(8), '背夹内件'),
      folder('辅助实体', bodies([6, 7].map(native)), 13),
    ],
    5,
  )
  const root = component(0, 'RoboCam', [
    head,
    boards,
    tilt,
    clip,
    body(native(10), names[4], 4),
    servo(10, names[10], of(10), 10),
    body(native(1), names[11], 11),
    body(native(2), names[12], 12),
    folder('实体', [body(native(30), '背夹挡板', 24)], 5),
  ])
  function register(n, parent) {
    n.parent = parent
    nodes.set(n.id, n)
    if (n.kids.length) n.kids.forEach((k) => register(k, n))
    else owners.set(n.members[0], n)
  }
  register(root, null)
  if (owners.size !== instances.length || root.members.length !== instances.length)
    throw Error('Incomplete Fusion v20 tree')
  const initial = (groups) => new Set(instances.filter((o) => groups.includes(o.part)).map((o) => o.index))
  function init() {
    return {
      branch: 0,
      selected: new Set(),
      muted: initial([7, 8, 9, 10, 11, 12, 13, 14]),
      expanded: new Set([0, 15, 17]),
      foldedVisibility: new Map(),
    }
  }
  const inside = (u) => [7, 8, 9, 10, 14].every((g) => of(g).every((o) => !u.muted.has(o.index)))
  const only = (n) => new Set(root.members.filter((i) => !n.members.includes(i)))
  function locate(u, id, reveal = true) {
    const n = nodes.get(id)
    u.branch = id
    u.part = n.part
    u.selected = new Set(id ? n.members : [])
    if (reveal) for (let p = n.parent; p; p = p.parent) u.expanded.add(p.id)
  }
  function pick(u, id) {
    const n = nodes.get(id)
    if (!id && u.isolated) {
      u.muted = u.isolated
      u.isolated = null
    }
    if (u.isolated) u.muted = only(n)
    else if (id && n.members.every((i) => u.muted.has(i))) n.members.forEach((i) => u.muted.delete(i))
    locate(u, id)
  }
  function visibility(u, id) {
    const n = nodes.get(id)
    const mask = u.isolated || u.muted
    const enabled = n.members.filter((i) => !mask.has(i))
    if (enabled.length && enabled.length + mask.size === instances.length) return false
    if (u.isolated) {
      u.muted = mask
      u.isolated = null
      locate(u, 0)
    }
    if (enabled.length) {
      u.foldedVisibility.set(id, enabled)
      enabled.forEach((i) => mask.add(i))
      if (enabled.some((i) => u.selected.has(i)) && nodes.get(u.branch).members.every((i) => mask.has(i)))
        locate(u, 0)
    } else {
      const restore = u.foldedVisibility.get(id) || n.members
      restore.forEach((i) => mask.delete(i))
      u.foldedVisibility.delete(id)
    }
    return true
  }
  function isolate(u) {
    if (u.isolated) {
      u.muted = u.isolated
      u.isolated = null
      locate(u, 0)
    } else if (u.branch) {
      u.isolated = u.muted
      u.muted = only(nodes.get(u.branch))
    } else {
      const close = inside(u)
      u.muted = close ? init().muted : initial([11, 12, 13])
      u.foldedVisibility.clear()
      u.explode = close ? 0 : 80
    }
  }
  const paths = {
    fold: '<path d="m9 6 6 6-6 6"/>',
    eye: '<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
    off: '<path d="m3 3 18 18M6 6q-2 1-4 6 5 8 13 6M10 5q7-1 12 7l-3 4"/>',
    mixed: '<path d="M2 12q10-15 20 0-10 15-20 0ZM9 12h6"/>',
    folder: '<path d="M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20"/>',
    body: '<path d="m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10"/>',
    component:
      '<path d="m12 1 5 3v6l-5 3-5-3V4ZM7 4l5 3 5-3m-5 3v6M7 10l-5 3v6l5 3 5-3v-6M2 13l5 3 5-3m-5 3v6m5-3 5 3 5-3v-6l-5-3m-5 3 5 3 5-3m-5 3v6"/>',
    link: '<path d="m9 15 6-6M10 7l3-3a5 5 0 0 1 7 7l-3 3M7 10l-3 3a5 5 0 0 0 7 7l3-3"/>',
  }
  function glyph(k) {
    return (
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
      paths[k] +
      '</svg>'
    )
  }
  function render(u) {
    function row(n, depth) {
      const { id, name, kids, members } = n
      const expandable = !!kids.length,
        open = expandable && u.expanded.has(id),
        on = id === u.branch
      const count = members.filter((i) => !u.muted.has(i)).length
      const state = count === 0 ? 'off' : count === members.length ? 'eye' : 'mixed'
      const kind = n.folder ? 'folder' : expandable ? 'component' : 'body'
      const label = esc(name)
      const hint =
        label +
        (n.link ? ' · 外部参照' : '') +
        (expandable ? ' · ' + count + ' / ' + members.length + ' 个实体可见' : '')
      return `<div class="elBranch" style="--level:${depth}" data-node="${id}" role="treeitem" aria-label="${label}" aria-selected="${on}" ${expandable ? 'aria-expanded="' + open + '"' : ''}>
    <div class="elRow ${state} ${on ? 'chosen' : ''}">
     ${expandable ? '<button class="elTwist" data-c="lab-fold:' + id + '" aria-expanded="' + open + '" aria-label="' + (open ? '折叠' : '展开') + label + '">' + glyph('fold') + '</button>' : '<i></i>'}
     <button class="elName ${kind}" data-c="lab-part:${id}" title="${hint}">${glyph(kind)}<span>${label}</span>${n.link ? glyph('link') : ''}${!id ? '<small>v20</small>' : n.folder ? '<small>' + kids.length + '</small>' : ''}</button>
     ${id ? '<button data-c="lab-hide:' + id + '" class="elEye" title="' + (count ? '隐藏' : '显示') + label + '" aria-label="' + (count ? '隐藏' : '显示') + label + '">' + glyph(state) + '</button>' : ''}
    </div>
    ${open ? '<div role="group">' + kids.map((c) => row(c, depth + 1)).join('') + '</div>' : ''}
   </div>`
    }
    return '<div class="elAssembly" role="tree" aria-label="RoboCam 装配树">' + row(root, 0) + '</div>'
  }
  const name = (u) => (u.branch ? nodes.get(u.branch).name : names[0])
  const owner = (idx) => owners.get(idx)?.id ?? 0
  return { init, render, locate, pick, visibility, isolate, inside, name, owner, nodes }
}
