// The parts of the studio that still draw with HTML strings, in the order they depend on
// each other. vite.config.mjs joins them into one module, `virtual:engine`, so they keep
// sharing one scope. When a part becomes a component, its file leaves this list.
export const engineFiles = [
  'selection', 'architecture', 'cast', 'agents', 'collaboration', 'relay', 'workflow',
  'canvas', 'board', 'ideas', 'navigation', 'ideation', 'references', 'model-board', 'desktop-space',
  'robocam', 'guide-media', 'guide-script', 'journeys', 'idea-groups', 'inspiration', 'board-research',
  'board-dialogue', 'guide', 'storyboard', 'prd', 'demo-deck', 'fusion-data', 'engineering-data',
  'assembly-tree', 'power', 'generate', 'verify', 'structure-data', 'structure', 'effects', 'interfaces',
  'desktop-ide', 'board-work', 'briefs', 'results', 'screens', 'engineering', 'outputs', 'handover', 'version-merge',
  'board-atlas', 'design-board', 'studio', 'project-list',
].map(name => name + '.js')
