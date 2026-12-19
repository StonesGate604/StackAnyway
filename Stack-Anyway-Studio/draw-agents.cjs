// Shared 128-unit grid. The compact masters are optically drawn for 24–35 px chat indicators.
const fs = require('node:fs')
const files = [
  '00-Assistant',
  '01-Industrial-Design',
  '02-Hardware',
  '03-Firmware',
  '04-Mechanical',
  '05-Delivery',
]
const names = ['项目助理', '工业设计师', '硬件工程师', '固件工程师', '结构工程师', '交付专家']
const colors = ['#ffffff', '#dc62ea', '#ffb49b', '#ff9975', '#ff7949', '#40d586']
const ink = '#191a20',
  paper = '#fffef7'
function draw(role, mini) {
  const color = colors[role],
    weight = mini ? 4.4 : 2.65
  const pen = `stroke="${ink}" stroke-width="${weight}"`
  const path = (d, fill = ink, attrs = '') => `<path d="${d}" fill="${fill}" ${attrs}/>`
  const line = (d, w = weight, c = ink) => path(d, 'none', `stroke="${c}" stroke-width="${w}"`)
  const group = (id, x) => `<g id="${id}">${x}</g>`
  const oval = (x, y, rx, ry = rx, c = ink, a = '') =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${a}/>`
  const rect = (x, y, w, h, r, c, a = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${a}/>`
  const detail = (s) => (mini ? '' : s)
  const eyesAt = [65, 68, 66, 67, 74, 69][role]
  const y = eyesAt
  const shell = group(
    'Square',
    rect(16, 20, 96, 96, 14, color, pen) +
      detail(
        path(
          'M17.4 96Q19 109 33 109H95Q109 109 110.6 96V102A12.6 12.6 0 0 1 98 114.6H30A12.6 12.6 0 0 1 17.4 102Z',
          ink,
          `opacity="${role ? '.085' : '.045'}"`,
        ),
      ),
  )
  let back = '',
    under = '',
    front = '',
    m = path('M55 87 64 94 73 87', 'none', `stroke="${ink}" stroke-width="${mini ? 5.5 : 3.1}"`)
  let rx = mini ? 6.6 : 5.15,
    ry = mini ? 13 : 12.2,
    sep = 20
  let left = '',
    right = '',
    brows = ''
  if (role === 1) {
    // A beret and round acetate frames. Leave space inside the lenses for eye movement.
    sep = 21
    rx = mini ? 5.7 : 4.3
    ry = mini ? 9.7 : 9
    under = group('Lenses', oval(43, 68, 17.4, 17.4, '#f8a8ff') + oval(85, 68, 17.4, 17.4, '#f8a8ff'))
    front =
      group(
        'Glasses',
        line('M16 59 26 65M60.5 67Q64 63.5 67.5 67M102 65 112 59', mini ? 5.6 : 3.4) +
          [43, 85]
            .map((x) => oval(x, 68, 17.5, 17.5, 'none', `stroke="${ink}" stroke-width="${mini ? 5 : 3.25}"`))
            .join('') +
          detail(line('M30 64Q31 59 36 56M72 64Q73 59 78 56', 2.1, paper)),
      ) +
      group(
        'Beret',
        line('M55 13Q56 7 52 4', 5.6, '#635271') +
          path(
            'M7 38C4 27 23 17 42 12C65 5 90 6 98 17C106 27 89 30 76 34C57 40 33 47 17 46Q9 46 7 38Z',
            '#554165',
            pen,
          ) +
          detail(
            line('M12 37C12 45 41 38 78 28', 2.6, '#eb8cf3') + line('M35 22Q44 18 53 17', 2.6, '#a892b9'),
          ),
      )
    m = line('M57 92Q65 100 73 90', mini ? 5 : 3)
  }
  if (role === 2) {
    // Side terminals echo a circuit trace. The larger right eye sits behind the lens.
    sep = 21
    ry = 11.6
    under = group('Lens', oval(85, 66, 20, 20, '#ffddc9'))
    right = oval(85, 66, mini ? 6.9 : 6, 12.4)
    front = group(
      'Scope',
      group('Wire', line(mini ? 'M105 66H120' : 'M104 62H112L119 55M104 70H112L119 77', mini ? 6.4 : 3.4)) +
        group(
          'Terminals',
          (mini ? [66] : [55, 77])
            .map((cy) => oval(120, cy, mini ? 6 : 4.25, mini ? 6 : 4.25, '#ffb49b', pen))
            .join(''),
        ) +
        oval(85, 66, 20, 20, 'none', `stroke="${ink}" stroke-width="${mini ? 5.6 : 3.5}"`) +
        group('Reflection', detail(line('M71 63Q72 57 78 54 M96 76 98 73', 2.7, paper))),
    )
    m = oval(60, 91, mini ? 5.7 : 4.4, mini ? 6.2 : 4.9)
  }
  if (role === 3) {
    // A stepped, digital expression and cushioned studio headphones.
    back = group(
      'Band',
      line('M10 63V51C10 -7 118 -7 118 51V63', mini ? 13 : 11) +
        line('M10 63V51C10 -7 118 -7 118 51V63', mini ? 4.5 : 5.5, '#ffb494'),
    )
    front = group(
      'Headphones',
      [3, 106]
        .map(
          (x) =>
            rect(x, 49, 19, 43, 9, ink, pen) +
            rect(x + 4, 54, 11, 32, 5.5, '#ff7144') +
            group(x === 3 ? 'BeatA' : 'BeatB', rect(x + 7.4, 62, 4.2, 15, 2, paper)),
        )
        .join(''),
    )
    sep = 19
    const pixel = (x) => rect(x - 6, 61, 12, 16, 3, ink) + rect(x - 10, 59, 20, mini ? 6 : 4, 2, ink)
    left = pixel(45)
    right = pixel(83)
    m = line('M57 91H68L73 86', mini ? 5.2 : 3.3)
  }
  if (role === 4) {
    front = group(
      'Helmet',
      path('M14 39C14 17 32 8 64 8C96 8 114 17 114 39Z', '#ff9158', pen) +
        path('M50 37 54 8Q54 5 58 5H70Q74 5 74 8L78 37Z', '#ff7744', pen) +
        detail(line('M28 29 33 21M36 29 41 21', 3.3, paper)) +
        path('M9 43Q9 36 16 36H112Q119 36 119 43V47Q119 49 117 49H11Q9 49 9 47Z', '#ffb26b', pen),
    )
    ry = 10.2
    sep = 20
    brows = group('Brows', line('M35 56 50 60M78 60 93 56', mini ? 5.5 : 3.6))
    m = line('M57 93Q64 99 72 92', mini ? 5.2 : 3.1)
  }
  if (role === 5) {
    sep = 20
    ry = 11.7
    front = group(
      'Cap',
      path('M16 46C11 22 27 7 57 7Q90 7 102 28Q68 26 16 46Z', '#40d586', pen) +
        path('M45 36C79 24 116 19 123 31Q128 40 111 45Q83 35 45 36Z', '#205944', pen) +
        detail(path('M55 34C84 26 112 23 120 31Q90 29 72 35Z', '#70e7a7')) +
        line('M49 19 54 23 49 28M59 17 64 21 59 26', mini ? 5 : 3.25),
    )
    m =
      path('M54 88Q64 91 75 86Q74 98 65 98Q57 98 54 88Z', ink, pen) +
      detail(path('M58 92Q66 88 72 92Q66 101 58 92Z', '#91efb8'))
  }
  const eye = (x) => oval(x, y, rx, ry)
  const arc = (x) => line(`M${x - 7} ${y + 2}q7 -13 14 0`, mini ? 5.8 : 3.7)
  const expression = group(
    'Expression',
    group(
      'gaze',
      group('eyelids', group('LeftEye', left || eye(64 - sep)) + group('RightEye', right || eye(64 + sep))) +
        `<g id="joy" opacity="0">${arc(64 - sep)}${arc(64 + sep)}</g>`,
    ) +
      brows +
      group('mouth', m),
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 128 128" stroke-linecap="round" stroke-linejoin="round"><title>${names[role]}</title>${back}${shell}${under}${expression}${front}</svg>`.replaceAll(
    ' />',
    '/>',
  )
}
module.exports = function createPortraits() {
  fs.mkdirSync('agents/compact', { recursive: true })
  files.forEach((file, i) => {
    fs.writeFileSync('agents/' + file + '.svg', draw(i, false))
    fs.writeFileSync('agents/compact/' + file + '.svg', draw(i, true))
  })
  return { names, colors }
}
