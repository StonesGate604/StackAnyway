import { useRef, useState } from 'react'
import { engine } from '../bridge.js'

const key = 'stack-anyway:local-avatar'
const valid = data => data?.startsWith('data:image/jpeg;base64,') ? data : null
function saved() {
  try { return valid(localStorage.getItem(key)) } catch { return null }
}
async function square(file) {
  const img = await createImageBitmap(file)
  const side = Math.min(img.width, img.height)
  const canvas = Object.assign(document.createElement('canvas'), { width: 144, height: 144 })
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#9dcfff'
  ctx.fillRect(0, 0, 144, 144)
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 144, 144)
  img.close()
  return canvas.toDataURL('image/jpeg', 0.9)
}

// The person's picture stays in this browser.
export function useAvatar() {
  const [picture, setPicture] = useState(saved)
  const picker = useRef(null)
  async function choose() {
    const file = picker.current.files[0]
    picker.current.value = ''
    if (!file) return
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error()
      const data = await square(file)
      setPicture(data)
      try {
        localStorage.setItem(key, data)
        engine.notify('头像已保存在本机')
      } catch {
        engine.notify('存储空间不足，头像仅本次生效')
      }
    } catch {
      engine.notify('请选择 PNG、JPG 或 WebP 图片')
    }
  }
  function reset() {
    try { localStorage.removeItem(key) } catch {}
    setPicture(null)
  }
  return { picture, picker, choose, reset }
}
