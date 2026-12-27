import { useEffect, useRef, useState } from 'react'
import { useStudio } from '../bridge.js'
import { Icon } from '../lib/ui.jsx'

export default function Film() {
  const { outputs, handover } = useStudio()
  const canvas = useRef(null), reel = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [played, setPlayed] = useState(0)
  const design = JSON.stringify(handover.now()), recording = handover.job
  useEffect(() => {
    const film = reel.current = outputs.film(canvas.current, handover.now())
    handover.setReel(film)
    film.frame(film.length - 5200)
    setPlaying(false)
    return () => { reel.current = null; handover.setReel(null); film.close() }
  }, [design])
  async function play() {
    const film = reel.current
    if (!film || handover.busy) return
    setPlaying(true)
    await film.play(setPlayed)
    if (reel.current === film) setPlaying(false)
  }
  return <div className="hoFilm">
    <canvas id="hoFilm" ref={canvas} width="1280" height="720" aria-label="演示视频" />
    <button type="button" className="hoPlay" aria-label="播放" hidden={playing || !!recording} onClick={play}><Icon name="Play" size={26} /></button>
    <div className="hoReel"><i style={recording || played ? { transform: `scaleX(${recording ? recording.played : played})` } : undefined} /></div>
  </div>
}
