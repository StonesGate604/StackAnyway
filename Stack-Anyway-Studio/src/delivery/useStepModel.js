import { useEffect, useRef } from 'react'
import { engine } from '../bridge.js'

// The model beside the instructions. It is set up once per design and only changes pose
// between steps, so turning a page never reloads the 3D view.
export function useStepModel(kind, at) {
  const host = useRef(null), view = useRef(null), timer = useRef(0)
  const { handover, rcLab } = engine
  const design = JSON.stringify(handover.book()[kind])

  useEffect(() => {
    const u = { ...rcLab.cadInitial(), part: 0, explode: 0, tilt: 0, isolated: null, view: 0, depth: 50, points: [], section: false, noEdges: false, ...handover.posed(kind, at) }
    const viewer = window.mountEngineeringCad(host.current, u, () => {}, () => {}, () => handover.book()[kind].cad, () => u.pack)
    view.current = { u, viewer, at }
    return () => { cancelAnimationFrame(timer.current); viewer(); view.current = null }
  }, [kind, design])

  useEffect(() => {
    const { u, viewer, at: before } = view.current
    if (before === at) return
    cancelAnimationFrame(timer.current)
    Object.assign(u, handover.posed(kind, at))
    view.current.at = at
    viewer.refresh()
  }, [at])

  // Plays one reminder with the firmware's own timing: turn, smile, turn back.
  function smile() {
    const { samples, end } = handover.smile(), { pixels } = engine.proofValues(), { alertHome } = engine
    const { u, viewer } = view.current, began = performance.now()
    cancelAnimationFrame(timer.current)
    const tick = now => {
      const t = now - began, s = samples[Math.min(samples.length - 1, Math.floor(t / 10))], done = t >= end + 300
      u.act = done ? { yaw: 0, tilt: 0, eye: pixels } : { yaw: alertHome[0] - s.pos[0], tilt: alertHome[2] - s.pos[2], eye: s.glow ? pixels : null }
      viewer.act?.()
      if (!done) timer.current = requestAnimationFrame(tick)
    }
    timer.current = requestAnimationFrame(tick)
  }
  return { host, smile }
}
