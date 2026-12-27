import { memo } from 'react'

// The engine drives the player's state.
export default memo(function DemoPlayer() {
  return <div id="demoPlayer" className="demoOnly" role="group" aria-label="原型演示播放器" hidden>
    <div className="demoGrip" title="拖动播放器" aria-hidden="true"></div>
    <button type="button" id="guidePlay" data-c="guidePlay" aria-label="自动演示">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path className="playMark" d="M6 5.4Q6 2.9 8.2 4.1L20 10.7Q22 12 20 13.3L8.2 19.9Q6 21.1 6 18.6Z"/>
        <path className="pauseMark" d="M5 5Q5 4 6 4H9Q10 4 10 5V19Q10 20 9 20H6Q5 20 5 19ZM14 5Q14 4 15 4H18Q19 4 19 5V19Q19 20 18 20H15Q14 20 14 19Z"/>
      </svg>
      <span>播放演示</span>
    </button>
    <button type="button" id="guideNext" data-c="guideNext" aria-label="演示下一步">
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
        <path d="M4 5.8Q4 3.6 6 4.8L15.5 11Q17 12 15.5 13L6 19.2Q4 20.4 4 18.2Z"/>
        <rect x="17.5" y="4.5" width="2.5" height="15" rx="1.25"/>
      </svg>
    </button>
  </div>
})
