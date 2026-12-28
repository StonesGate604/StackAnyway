import { useEffect, useState } from 'react'

// What the live store sells (stack-anyway.com, read on 2026-12-28). Names, prices and the facts
// below come from there. line and use are rewritten, and what was not found there is left open.
// make: a finished device somebody can build on. with: what it is used together with.
const open = '待补充'
export const goods = [
  { id: 'ring', kind: 'device', make: true, name: 'AI 指环', price: 138, line: '把玩法戴在手指上', use: '有屏幕、有声音，玩法可以一直换。', facts: [['颜色', '银色'], ['换玩法', '用数据线接电脑'], ['尺寸和续航', open]], box: ['指环 1 枚'] },
  { id: 'desk', kind: 'device', make: true, name: '小黄桌搭', price: 98, line: '放在桌上的第一块创作板', use: '一块屏幕加一个摇杆，可以拆开，也可以接着扩展。', facts: [['操作', '摇杆'], ['改装', '可以拆解和扩展'], ['尺寸和接口', open]], box: ['小黄桌搭 1 台'] },
  { id: 'slim', kind: 'device', make: true, name: '超薄配饰屏', price: 67, line: '一块超薄的小屏幕', use: '物料和程序都备好了，接上线就能开始改。', facts: [['型号', 'Guition ESP32-1732S019N-I'], ['主控', 'ESP32'], ['尺寸和续航', open]], box: ['配饰屏 1 块'] },
  { id: 'tank', kind: 'part', name: '赛博鱼缸基础配件', price: 76, use: '做一个立体显示的小鱼缸，除棱镜外的电子件都在里面。', facts: [['主控', 'ESP32-S3-N16R8'], ['屏幕', '1.54 寸 OLED'], ['不包含', '分光棱镜']], box: ['主控板 1 块', 'OLED 屏幕 1 块', '杜邦线 1 组'], with: 'prism' },
  { id: 'prism', kind: 'part', name: '分光棱镜', price: 35, use: '放在屏幕上，画面像浮在玻璃里。', facts: [['用途', '立体全息显示'], ['尺寸', open]], box: ['分光棱镜 1 块'], with: 'tank' },
  { id: 'iron', kind: 'part', name: '烫手电烙铁', price: 68, use: '充电就能用，焊引脚和导线很顺手，适合练习。', facts: [['供电', '内置电池，可充电'], ['颜色', '橙色'], ['温度范围', open]], box: ['电烙铁 1 支', '收纳盒 1 个', '充电线 1 根'] },
  { id: 'cable', kind: 'part', name: 'AI 数据专用线', price: 15, use: '传程序、快充都用这一根。', facts: [['接口', 'USB-A 转 USB-C'], ['速度', '10 Gbps'], ['认证', 'CE、RoHS']], box: ['数据线 1 根'] },
]
export const good = id => goods.find(g => g.id === id)

// The cart is a list of what was chosen and how many, kept in this browser. Nothing is ordered.
const key = 'stack-anyway-v2:cart', most = 9, watchers = new Set()
let cart = {}
try { cart = JSON.parse(localStorage.getItem(key)) || {} } catch {}
function setCount(id, count) {
  const { [id]: _, ...rest } = cart
  cart = count > 0 ? { ...cart, [id]: Math.min(count, most) } : rest
  try { localStorage.setItem(key, JSON.stringify(cart)) } catch {}
  watchers.forEach(draw => draw(cart))
}
export function useCart() {
  const [now, draw] = useState(cart)
  useEffect(() => { draw(cart); watchers.add(draw); return () => watchers.delete(draw) }, [])
  const lines = goods.filter(g => now[g.id]).map(g => ({ ...g, count: now[g.id] }))
  return { lines, most, setCount, countOf: id => now[id] || 0, count: lines.reduce((n, l) => n + l.count, 0), sum: lines.reduce((n, l) => n + l.count * l.price, 0) }
}
