import { defineManifest } from '@crxjs/vite-plugin';

export default defineManifest({
  manifest_version: 3,
  name: 'Meta-Lens 工作台 v3',
  version: '7.0.0',
  description:
    'Obsidian 风节点笔记 v3：多模型 AI 追问(OpenAI/Anthropic/Ollama) · React Flow 画布 · 树形大纲 · ZIP 图谱导出。',
  permissions: ['storage', 'sidePanel', 'activeTab', 'scripting', 'downloads', 'contextMenus'],
  host_permissions: ['<all_urls>'],
  action: { default_title: 'Meta-Lens (Ctrl+B)' },
  background: { service_worker: 'src/background/index.ts', type: 'module' },
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/content/index.ts'],
      run_at: 'document_idle',
    },
  ],
  side_panel: { default_path: 'src/sidepanel/index.html' },
  
  // 修改 1：把这里的 icon.svg 换成 icon_128.png
  icons: { 16: 'icon_128.png', 48: 'icon_128.png', 128: 'icon_128.png' },
  
  commands: {
    _execute_action: {
      suggested_key: { default: 'Ctrl+B', mac: 'Command+B' },
      description: '打开 Meta-Lens',
    },
    'new-note': {
      suggested_key: { default: 'Ctrl+Shift+N', mac: 'Command+Shift+N' },
      description: '新建笔记',
    },
  },
  
  // 修改 2：把允许访问的资源也换成 icon_128.png
  web_accessible_resources: [{ resources: ['icon_128.png'], matches: ['<all_urls>'] }],
});
