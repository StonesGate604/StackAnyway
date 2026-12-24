import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

// The project's data and rules live in the engine (see engine/files.js). Components read it
// from here and never keep a copy. The engine calls emit() after a change, and every
// component that uses useStudio() draws itself again from the current values.
export const engine = {}
export const connect = api => Object.defineProperties(engine, Object.getOwnPropertyDescriptors(api))

let version = 0
const readers = new Set()
const subscribe = reader => { readers.add(reader); return () => readers.delete(reader) }

// The engine reads the page right after changing it, so the update is drawn at once.
export function emit() {
  version++
  flushSync(() => readers.forEach(reader => reader()))
}
export function useStudio() {
  useSyncExternalStore(subscribe, () => version)
  return engine
}
