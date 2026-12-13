<a id="top"></a>

<div align="center">
  <img src="resources/app-icon.png" alt="Scatter" width="96" />
  <h1>Scatter</h1>
  <p>在本地画布上组织任务，将选中的流程导出为 Markdown。<br />
  Organize tasks on a local canvas and export the selected flow as Markdown.</p>
  <p>
    <img src="https://img.shields.io/badge/Electron-39-2563EB?style=flat-square" alt="Electron 39" />
    <img src="https://img.shields.io/badge/React-19-0F766E?style=flat-square" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-64748B?style=flat-square" alt="TypeScript 5" />
  </p>
  <a href="#中文">中文</a> · <a href="#english">English</a>
</div>

---

<a id="中文"></a>
## 中文

Scatter 是一款本地优先的桌面应用。打开一个文件夹即可在画布上整理任务、附件和连线。项目数据保存在该文件夹内，附件会复制到 `.scatter/assets`。

### 功能

- **任务画布** 支持创建、连接、移动和复制节点，支持快捷键和撤销、重做。
- **节点编辑** 可编辑标题和正文，通过标题栏的回形针按钮、拖拽或粘贴添加附件。
- **任务清单** 列出流程起点和独立节点，点击任务可定位到画布上的对应节点。
- **Markdown** 选中节点后，可预览该节点及其下游节点的内容、连接关系和附件路径。点击「复制路径」获取 Markdown 文件的完整绝对路径，或点击「复制文件」粘贴到支持文件的应用。
- **工作区** 支持最近项目、项目搜索和中英文界面。窗口和画布使用纯色背景，主题可跟随系统或手动切换为浅色、深色。

### 技术栈

- Electron 39 + Electron Vite
- React 19 + TypeScript
- React Flow
- Zustand
- Radix UI

### 开发

```bash
npm install
npm run dev
```

常用命令：

```bash
npm run typecheck
npm run test:markdown-copy
npm run build
npm run preview
```

代码改动至少运行：

```bash
npm run typecheck
```

### 发布

macOS 通用 DMG 和 ZIP 使用 `Developer ID Application: Niall Young (V8GVW783CK)` 签名、启用 hardened runtime，并由 Electron Builder 完成应用公证和票据装订。需要本机钥匙串中的证书私钥和有效的 notarytool 凭据配置：

```bash
APPLE_KEYCHAIN_PROFILE=Asky npm run dist:mac
npm run test:update-cleanup
```

`Asky` 是本机已有的公证钥匙串配置名称，可替换为同一 Apple 团队的其他配置。缺少签名或公证票据会导致打包失败。产物在 `release/`；DMG 对外发布前还需使用 `xcrun notarytool submit` 公证和 `xcrun stapler staple` 装订，然后重新生成 DMG blockmap 和更新元数据。发布命令 `dist:mac:publish` 和 `dist:win:publish` 需要 `GH_TOKEN`，默认创建 GitHub draft release；检查附件后再公开发布。

Tag 工作流自动构建 Windows x64 NSIS 包。macOS 默认在本机签名发布；启用云端 macOS 构建需要仓库变量 `APPLE_SIGNING_ENABLED=true`，以及 secrets `APPLE_CERTIFICATE_P12`（base64 P12）、`APPLE_CERTIFICATE_PASSWORD`、`APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD`。不要提交证书私钥或密码。Windows 包仍未签名。

### 项目数据

打开或创建项目时，Scatter 会在用户选择的文件夹中初始化：

```text
<project>/
  .scatter/
    scatter.json
    assets/
```

- `scatter.json` 保存节点、连线、项目名和基础视口信息。
- `assets/` 保存复制进项目的附件。
- 点击任一复制按钮时，Scatter 将当前预览保存到 `.scatter/markdown/task-<nodeId>.md`。再次复制同一节点会更新该文件。
- 最近项目和应用设置保存在 Electron `userData`，不写入每个项目文件夹。

### 注意事项

- 当前主要面向 macOS 桌面端。
- 视口 schema 已存在，但 React Flow 视口尚未完整持久化。
- 暂无附件清理和完整自动化测试覆盖。

<a href="#top">返回顶部 ↑</a>

---

<a id="english"></a>
## English

Scatter is a local-first desktop app. Open a folder to organize tasks, attachments, and connections on a canvas. Scatter stores project data in that folder and copies attachments to `.scatter/assets`.

### Features

- **Canvas** — Create, connect, move, and duplicate nodes with support for keyboard shortcuts, undo, and redo.
- **Node editing** — Edit titles and text. Add attachments with the paperclip in the node header, drag and drop, or paste.
- **Task list** — Browse flow starts and standalone nodes. Select a task to locate it on the canvas.
- **Markdown** — Preview the selected node and its downstream tasks, including connections and attachment paths. Use **Copy path** to get the absolute path to the Markdown file or **Copy file** to paste the file into another app.
- **Workspace** — Search recent projects and choose Chinese or English. Windows and the canvas use solid backgrounds. Follow the system theme or choose light or dark mode.

### Tech Stack

- Electron 39 + Electron Vite
- React 19 + TypeScript
- React Flow
- Zustand
- Radix UI

### Development

```bash
npm install
npm run dev
```

Common commands:

```bash
npm run typecheck
npm run test:markdown-copy
npm run build
npm run preview
```

Run at least the following after code changes:

```bash
npm run typecheck
```

### Releases

The universal macOS DMG and ZIP use `Developer ID Application: Niall Young (V8GVW783CK)` signing and hardened runtime. Electron Builder notarizes and staples the app. A certificate private key in the local keychain and valid notarytool credentials are required:

```bash
APPLE_KEYCHAIN_PROFILE=Asky npm run dist:mac
npm run test:update-cleanup
```

`Asky` is the existing local notarization keychain profile; another profile for the same Apple team can be used. Packaging fails without signing or a notarization ticket. Artifacts are written to `release/`. Before public distribution, also notarize the DMG with `xcrun notarytool submit`, staple it with `xcrun stapler staple`, then regenerate its blockmap and update metadata. The `dist:mac:publish` and `dist:win:publish` commands require `GH_TOKEN` and create a GitHub draft release by default; inspect the assets before publishing.

The tag workflow builds the Windows x64 NSIS package automatically. macOS releases are signed locally by default. Cloud macOS builds require the repository variable `APPLE_SIGNING_ENABLED=true` and secrets `APPLE_CERTIFICATE_P12` (base64 P12), `APPLE_CERTIFICATE_PASSWORD`, `APPLE_ID`, and `APPLE_APP_SPECIFIC_PASSWORD`. Never commit certificate private keys or passwords. Windows packages remain unsigned.

### Project Data

When a project is opened or created, Scatter initializes the following structure in the selected folder:

```text
<project>/
  .scatter/
    scatter.json
    assets/
```

- `scatter.json` stores nodes, edges, the project name, and basic viewport data.
- `assets/` stores attachments copied into the project.
- Both copy actions save the current preview to `.scatter/markdown/task-<nodeId>.md`. Copying the same node again updates that file.
- Recent projects and app settings live in Electron `userData`, not inside each project folder.

### Notes

- Scatter currently targets the macOS desktop experience.
- The viewport schema exists, but React Flow viewport persistence is not fully implemented yet.
- Attachment cleanup and broad automated test coverage are not yet implemented.

<a href="#top">Back to top ↑</a>
