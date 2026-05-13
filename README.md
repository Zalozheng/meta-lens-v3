# Meta-Lens v3

![UI](./README.assets/UI.png)





**Your cognitive shield against AI manipulation — see through the black box.**

**你的认知护盾，让 AI 的引导无处遁形。**

---

[English](#-english) · [中文](./README-CN.md)

</div>

---

## English

### What is Meta-Lens?

When you're deep in a conversation with an AI, it can subtly steer your thinking — wasting your time, guiding your conclusions, or quietly shaping your decisions. Meta-Lens is a browser extension that projects the AI's hidden reasoning structure into visible charts and maps, so *you* stay in control of your own mind.

Think of it as a **translator** sitting between you and the AI — not an agent that acts on your behalf, but a transparent mirror that reflects exactly how the AI is guiding you.

> It's like putting a transparent monitoring panel on the AI's "black box" — surfacing implicit logic and persuasion patterns through word selection, nodes, and tree outlines, ultimately giving you a ZIP knowledge map that keeps you cognitively in charge.

**This is not just a productivity plugin. It's a cognitive shield.**

---

### ✨ Key Features

- **Word Selection & Extraction** — Highlight any text while chatting with AI to capture it as a node
- **Node Canvas** — React Flow-powered visual graph with auto-layout, collapsing, and linking
- **Tree Outline** — Hierarchical view (single-parent rule, DFS cycle detection), collapsible and renamable
- **AI Follow-up Questions** — Stream-generated next questions that can be injected into the current page's input
- **ZIP Export** — Full knowledge map: one `.md` per node (frontmatter / tags / outlinks / backlinks), `.canvas` (JSONCanvas, Obsidian-compatible), `Index.md`, and `note.json` backup

---

### 📦 Installation

```bash
npm install
npm run build
```

Load the `dist/` folder as an unpacked extension:

> **Edge / Chrome** → Extensions page → Developer mode → Load unpacked

---

### ⌨️ Keyboard Shortcuts

| Action                      | Windows / Linux        | macOS                  |
| --------------------------- | ---------------------- | ---------------------- |
| Toggle sidebar              | `Ctrl + B`             | `⌘ B`                  |
| New note                    | `Ctrl + Shift + N`     | `⌘ ⇧ N`                |
| Add node *(canvas focused)* | `N`                    | `N`                    |
| Delete node / edge          | `Delete` / `Backspace` | `Delete` / `Backspace` |
| Multi-select                | `Shift`                | `Shift`                |

---

### 🤖 Model Configuration

Click the ⚙️ gear icon to choose your AI provider:

| Provider      | Setup                                                        |
| ------------- | ------------------------------------------------------------ |
| **OpenAI**    | API Key + Model (default: `gpt-4o-mini`)                     |
| **Anthropic** | API Key + Model (default: `claude-3-5-sonnet-latest`) · Requires `dangerous-direct-browser-access` for direct browser calls |
| **Ollama**    | Local endpoint `http://localhost:11434` · No key required    |

---

### 🖼️ Views

| View          | Description                                                  |
| ------------- | ------------------------------------------------------------ |
| **Canvas**    | React Flow node editor with auto-layout (dagre), collapse/expand, and edge connections |
| **Outline**   | Hierarchical tree (single-parent rule, DFS cycle prevention), collapsible and renamable |
| **Follow-up** | AI-streamed next questions; can be injected directly into the current page's input field |

---

### 💾 Data Storage

Uses `chrome.storage.local` — falls back to `localStorage` in non-extension environments.

---

### 🛠️ Development

```bash
npm run dev
```

Load `dist/` as an unpacked extension — source changes hot-reload automatically.