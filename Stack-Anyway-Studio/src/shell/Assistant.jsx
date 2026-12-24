import { memo } from 'react'
import { Icon } from '../lib/ui.jsx'

// The frame of the conversation. The engine fills the messages, suggestions and footer, so
// this never draws itself again.
export default memo(function Assistant() {
  return <aside id="assistant" aria-label="项目 AI">
    <div id="resizeAI" role="separator" tabIndex={0} aria-label="调整对话区宽度" aria-orientation="vertical"></div>
    <button type="button" id="agentBack" data-c="flipAgent" aria-controls="chatCard" hidden></button>
    <div id="chatCard">
    <div className="assistantHead">
    <span id="chatStage"></span>
    <h2>新对话</h2>
    <button id="shareChat" type="button" data-c="shareChat" aria-label="共享当前对话" title="共享当前对话"><svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-4.5 4.5L12 3l4.5 4.5M6 10H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/></svg>共享</button>
    <button className="icon" data-c="newChat" title="新建对话" aria-label="新建对话"><Icon name="Plus" size={19} /></button>
    <button className="icon" data-c="toggleAI" aria-label="收起对话" title="收起对话"><Icon name="PanelRight" size={19} /></button>
    </div>
    <div className="conversation" tabIndex={0} role="log" aria-live="polite" aria-label="当前对话"></div>
    <div className="conversationBottom">
    <button className="jump" data-c="jumpLatest" title="回到最新消息" hidden><Icon name="ArrowUp" size={19} /></button>
    <div id="prompts"></div>
    <button type="button" id="aiReadout" data-c="referencePreview" hidden></button>
    <form id="bar">
    <div className="refs"></div>
    <textarea id="prompt" rows={2} placeholder="和 AI 讨论画布上的想法…" aria-label="向项目 AI 提问" maxLength={1500}></textarea>
    <div className="typeActions">
    <button type="button" id="attach" data-c="attachChat" className="icon" title="添加附件或引用" aria-label="添加附件或引用"><Icon name="Plus" size={19} /></button>
    <button type="button" id="ask" data-c="chatContext" title="选择对话上下文"></button>
    <button className="sendChat" type="submit" title="发送" aria-label="发送"><Icon name="ArrowUp" size={19} /></button>
    </div></form>
    <div className="nextStep"><button id="stepInfo" data-c="history"></button><button id="next" className="main" data-c="design">进入设计</button></div>
    </div></div></aside>
})
