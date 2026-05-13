# Meta-Lens v3







简介: 这是ai 词语收集和分析 的 工具 ,当你和ai 交流 却要 通过文档和资料库来理清ai的 思路 有时候你被ai 浪费时间甚至会被ai操控你的 思维,

这个工具就是 把ai的思维 全部投影成 图表 你能 一下子知道 ai是怎么引导你的 ,就类似ai和你之间的翻译官 或者代理人 

但是不同于agent 他不会帮你做任何事 它只会把你 思路投影出来 不被ai控制.



它相当于给 AI 的「黑盒」加上了一个透明的监控面板。将 AI 的隐性逻辑和诱导倾向，通过划词、节点、树形大纲，最终具象化为你掌控的 ZIP 图谱，让人类始终保持认知的主导权。这不仅仅是一个效率插件，更像是一个防止被 AI 牵着鼻子走的「认知护盾」



Obsidian 风节点笔记 Edge/Chrome 扩展。划词摘录 → 节点画布 → 树形大纲 → AI 追问 → ZIP 图谱。





## 安装

```
npm install
npm run build

or debug
npm run dev
```

加载 `dist/` 为已解压扩展（Edge/Chrome → 扩展页 → 开发者模式 → 加载已解压扩展）。

## 快捷键

| 操作 | 快捷键 |
|------|--------|
| 打开/关闭侧栏 | `Ctrl+B`（Mac `⌘B`） |
| 新建笔记 | `Ctrl+Shift+N`（Mac `⌘⇧N`） |
| 新增节点（画布聚焦时） | `N` |
| 删除节点/边 | `Delete` / `Backspace` |
| 多选 | `Shift` |

## 模型设置

齿轮图标 → 选择 Provider：

- **OpenAI**：填 API Key + Model（默认 `gpt-4o-mini`）
- **Anthropic**：填 API Key + Model（默认 `claude-3-5-sonnet-latest`），浏览器直连需 `dangerous-direct-browser-access`
- **Ollama**：本地 `http://localhost:11434`，无需 Key

## 视图

- **画布**：React Flow 节点编辑、自动布局（dagre）、折叠/展开、连线
- **大纲**：层级树（单父规则，DFS 防环），可折叠、可改名
- **追问**：AI 流式生成下一轮问题；可注入到当前页面输入框

## 导出

ZIP 图谱：
- 每节点一份 `.md`（含 frontmatter / 标签 / 出链 / 被引用）
- `.canvas`（JSONCanvas，Obsidian 直读）
- `Index.md` + `note.json` 备份

## 数据

`chrome.storage.local`（无扩展环境回退 `localStorage`）。

## 开发

```
npm run dev
```

加载 `dist/` 后修改源码会热更。
