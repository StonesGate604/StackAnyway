import { memo } from 'react'
import { Icon } from '../lib/ui.jsx'

// Shown on an empty whiteboard. The engine hides it once there is something on the canvas.
export default memo(function BoardWelcome() {
  return <div id="empty" hidden>
    <svg className="ideaArt" viewBox="0 0 230 130" fill="none" aria-hidden="true">
      <path d="M17 85C-4 109 30 117 50 111C76 104 80 78 107 78" stroke="#a7b3c1" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 5"/>
      <g className="draftPaper">
        <g transform="rotate(-12 78 56)">
          <rect x="37" y="13" width="82" height="81" rx="7" fill="#fff2c7"/>
          <g stroke="#1a1b1d" strokeWidth="3.7" strokeLinecap="round">
            <path d="M52 32H81M52 44H101M52 56H74"/>
            <path d="M51 76Q58 64 60 72T70 73T80 73" strokeWidth="2.6"/>
          </g>
        </g>
      </g>
      <g className="ideaPaper">
        <g transform="rotate(8 132 72)">
          <path d="M94 28H167Q174 28 174 35V98L156 116H94Q87 116 87 109V35Q87 28 94 28" fill="var(--canvas-color)"/>
          <path d="M156 116V104Q156 98 162 98H174L156 116Z" fill="#dc9625"/>
          <g stroke="#1b1c1e" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M122 87C122 80 114 80 114 69A16 16 0 1 1 146 69C146 79 138 81 138 87Z"/>
            <path d="M124 94H136M128 100H132M130 87V73M125 68L130 73L135 68M130 45V40M150 52L154 48M157 68H162M110 52L106 48M103 68H98"/>
          </g>
        </g>
      </g>
      <g className="ideaPointer" strokeLinecap="round" strokeLinejoin="round">
        <path d="M164 73L211 91L191 98L184 119Z" fill="#ff633d" stroke="#191a1c" strokeWidth="4"/>
        <path d="M174 63L182 54M184 72L196 70M163 57L164 47" stroke="#ff633d" strokeWidth="3.3"/>
      </g>
    </svg>
    <h2>从一个想法开始</h2>
    <p>写下需求、拖入草图或 3D 模型，和 AI 一起梳理想法。</p>
    <div className="startChoices"><button className="main" data-c="example">从零构思 RoboCam <i><Icon name="ArrowRight" size={16} /></i></button><button data-c="modelEntry" className="importStart"><i><Icon name="Box" size={16} /></i>导入 3D 模型</button></div>
  </div>
})
