# Scatter 设计文档

更新时间：2026-12-13

这份文档记录当前项目的产品形态、技术结构和已知边界，先作为后续迭代的基线。以后功能变化时直接在这里继续改。

## 产品定位

Scatter 是一个本地优先的多模态任务画布。用户可以用节点和连线组织任务、文件与图片，再将选中节点及其下游内容整理成 Markdown，供预览、复制路径或复制文件。

当前核心目标：

- 以本地文件夹作为项目，不把项目数据放到云端。
- 用可编辑画布节点承载任务提示词和附件。
- 用有向连线表达任务之间的上下游关系。
- 根据当前节点生成稳定、可预览、可复制的 Markdown。

## 当前用户流程

应用启动时会先显示一个独立无边框启动窗口，展示 Scatter 品牌、启动状态和灯泡插图。主窗口隐藏加载；主窗口 ready 且启动窗口至少显示 5 秒后，关闭启动窗口并显示主窗口。主窗口直接进入项目列表界面：左侧显示添加项目、搜索、成就、设置和最近项目列表；顶部栏左侧只在检测到可更新版本后显示更新按钮；右侧工作区在未打开项目时居中显示文件夹图标和“选择或新建你的项目”（英文为“Select or create your project”）；如果没有最近项目，列表区域保持为空。用户可以选择或创建一个本地文件夹作为 Scatter 项目，也可以从最近项目列表重新打开；最近项目已有项保持用户排序，点击、打开或保存不会移动位置，新项目进入顶部；`⌘⇧N` 打开添加项目流程。从无项目状态首次打开或创建项目时，画布会从左到右展开出现；已经打开项目后再切换项目不触发这个进入动画。

启动窗口、主窗口和画布在所有平台上均使用不透明的纯色背景，颜色随主题切换。

最近项目列表项支持拖整行排序，排序持久化到 Electron `userData`。列表项不显示通知徽标或 loading 图标状态；列表项在悬停或聚焦时显示“移除项目”图标按钮。这个操作只会从 Electron `userData` 的最近项目列表中移除记录，不删除用户本地项目文件夹，也不修改项目目录里的 `.scatter/scatter.json` 节点内容。启动、刷新最近项目和窗口重新获得焦点时会检查项目根文件夹是否存在；已被外部删除的项目保留在列表中，但文案置灰、禁用点击切换和拖拽，只能通过悬停或聚焦时出现的移除按钮从列表中移除。

点击左侧栏“搜索”或按 `⌘F` 会打开居中的搜索项目弹窗。弹窗只搜索左侧最近项目列表中仍可打开的项目，支持按项目名称或路径过滤；点击结果会关闭弹窗并打开对应项目。搜索弹窗使用和设置弹窗一致的 Radix Dialog 居中层，输入框打开后自动聚焦。

点击左侧栏“成就”会在工作区打开成就墙，侧边栏中的成就入口显示选中态，右侧任务清单和 Markdown 预览按钮在该视图中禁用。成就墙不依赖当前项目，包含标题、搜索框和 4 列成就卡片；成就图像是应用内静态资源，不写入用户项目目录。每个成就资源保留无背景、带背景和 fade 未完成三态；已达成展示无背景版本和达成日期，点击后打开居中弹窗，弹窗展示带背景版本、成就名称、达成条件、达成日期和“继续加油”按钮；未达成展示 fade 版本和达成条件。选择或创建项目会切回画布视图。

当某个成就从未达成变为已达成时，主窗口顶部中央会弹出成就专用 toast。toast 使用该成就的 default 带背景图，主文案为“{成就名}已达成！”，副文案为对应达成条件；右侧提供“查看”按钮打开成就墙，以及关闭按钮。已存在的成就初始加载时不会补弹，只有本次操作新解锁的成就会进入 toast 队列。

打开项目后，主界面包含四块：

- 左侧栏：添加项目、搜索项目、成就墙入口、设置入口、最近项目列表。
- 顶部栏：侧栏切换、添加项目（侧栏收起时）、检测到新版本后出现的更新按钮、任务清单、Markdown 预览。
- 画布：基于 React Flow 的任务节点画布，支持拖拽节点、连线、缩放、定位画布以及撤销/重做。
- 右侧侧边栏：任务清单或 Markdown 预览。

点击左侧栏“设置”或按 `⌘,` 会打开居中的设置弹窗。弹窗包含主题和语言，底部提供恢复默认和保存设置。设置项切换后会实时预览；如果关闭弹窗而没有点击保存设置，会回退到打开弹窗前的设置。设置保存到 Electron `userData/settings.json`，不写入项目文件；主题支持跟随系统、浅色和深色，语言支持中文和英文。语言切换覆盖应用 UI、状态提示、无障碍标签和 Scatter 生成的 Markdown 模板；用户输入的项目名、节点标题、节点正文、附件名和路径不会被自动翻译。

打包应用启动主窗口后会静默检查 GitHub Releases。没有新版本时不显示任何更新入口；检测到可更新版本后，顶部栏左侧显示“更新”按钮。点击“更新”才开始下载最新安装包，下载或安装准备期间按钮进入 loading 状态并禁用；下载完成后按钮文案变为“重启”，点击后调用 updater 安装并重启。更新状态来自 `window.scatter.updates`，不写入设置文件；不再提供更新弹窗或更新 toast。开发模式下不会自动检查或下载更新。macOS 更新继续依赖 `dmg + zip` 产物；下载和 sha512 校验仍由 electron-updater 完成，但安装阶段使用 Scatter 自己的兼容安装器解压 zip、校验 `com.scatter.desktop` bundle 和 code signature，然后退出当前 app、替换 `.app` 并重新打开，避免 Squirrel.Mac 用旧 ad-hoc `cdhash` 校验新版本导致失败。安装成功后只保留最新的 `Scatter.app`，自动删除同目录下旧的 `.Scatter.app.previous-*` 备份和 updater 下载缓存；新版本启动时也会兜底清理已安装版本的缓存与历史备份，未安装的更高版本下载包会保留。Windows 使用 x64 NSIS 安装包自动更新。当前 unsigned 发布可能触发 SmartScreen 或未知发布者提示。

顶部栏左侧的侧栏按钮或 `⌘B` 可以收起或展开左侧栏。左侧栏收起后，项目列表区域隐藏，工作区铺满窗口宽度并保留左右 12px 边距；顶部栏左侧显示侧栏按钮和添加项目按钮，检测到新版本时同组右侧显示更新按钮。侧栏展开和收起带短过渡动画，这个折叠状态只保存在 renderer 内存中，不写入项目文件。

顶部栏右侧的任务清单和 Markdown 预览按钮会在工作区右侧打开侧边栏，不是悬浮弹出层；快捷键分别是 `⌘⇧T` 和 `⌘⇧M`。右侧侧边栏展开和收起带短过渡动画。没有选中节点时，Markdown 预览按钮禁用。预览只展示选中节点及其下游子节点，不在未选中时生成全画布 Markdown。任务清单侧栏宽度为 288px，复用任务列表项组件；清单包含没有入边且有出边的流程起始节点任务，以及没有任何连线的落单节点任务。点击任务可定位并选中节点。落单节点有正文时显示“已编辑”，没有正文时显示“暂未编辑”；已经接入流程的子节点不单独出现在任务清单里。Markdown 预览侧栏与画布并排分配剩余空间，提供源码/渲染预览、复制路径和复制文件。打开任一右侧侧栏时，画布在同一行内收缩，顶部栏对应按钮显示选中态。Markdown 预览侧栏和画布之间的分隔区域宽 12px，整个高度都可拖拽调整两侧比例。悬停时显示横向调整光标。居中的 4 × 32px 圆角拖柄仅在悬停、键盘聚焦或拖拽时显示。

画布交互约定：普通滚轮不缩放画布；触控板双指滑动会平移画布，触控板捏合会缩放画布；按住 `⌘` 加滚轮也可以缩放，右下角缩放比例下拉菜单提供 50%、75%、100%、150%、200%。`⌘N` 在当前项目中创建节点，`⌘0` 定位画布；`V` 切到选择工具，`H` 切到手形工具。手形工具进入画布平移模式，按住空格键会临时进入同一平移状态；按住 `⇧` 拖拽临时框选节点。节点右侧加号拖出连接线并松开到空白画布时，会创建下游节点并连接为当前节点 -> 新节点，新节点左侧连接点贴近松手点；没有上游节点时，节点左侧加号拖出连接线并松开到空白画布会创建上游节点并连接为新节点 -> 当前节点，新节点右侧连接点贴近松手点。按住 `⌥` 拖拽任意单个节点，会在松手位置复制该节点，原节点保留在原位。框选完成后只保留节点选中态，不显示持续存在的群组选框。

任务节点当前包含：

- 可编辑标题。
- 可编辑任务正文；正文区域保留最小高度，内容超过最小高度时节点自动增高，节点内部不出现滚动条。
- 附件列表，图片显示缩略图，文件显示文件项。
- 标题栏的回形针按钮用于添加附件，更多菜单提供复制和删除。

附件入口：

- 节点内选择文件上传。
- 文件拖拽到应用。
- 粘贴剪贴板图片。
- 粘贴剪贴板文件。
- 粘贴纯文本到当前节点或自动创建的新节点。

## 技术架构

Scatter 是一个 Electron 桌面应用，使用 Electron Vite、React、TypeScript、Zustand 和 React Flow。

运行层次：

- Main process：负责窗口、IPC、项目持久化、文件系统访问和剪贴板附件处理。
- Preload：通过 `contextBridge` 暴露受控的 `window.scatter` API。
- Renderer：负责画布 UI、节点编辑、本地交互状态、Markdown 预览和用户操作。
- Shared types：定义 main、preload、renderer 共用的数据结构。

关键文件：

- `src/main/index.ts`：Electron 窗口创建和 IPC handler 注册。
- `resources/app-icon.png`、`resources/app-icon.icns`、`resources/app-icon.iconset`：macOS 应用图标源和导出尺寸。
- `src/main/projectStore.ts`：项目初始化、`.scatter` 存储、附件保存、最近项目列表。
- `src/main/markdownClipboard.ts`：按节点保存 Markdown，复制文件绝对路径或文件。
- `src/main/settingsStore.ts`：应用级设置的 `userData/settings.json` 读写和默认值 hydrate。
- `src/main/updateService.ts`：基于 `electron-updater` 的手动更新检查、下载进度、安装重启和 IPC 状态广播。
- `src/main/i18n.ts`：main process 用户可见文案的中英文模板。
- `src/preload/index.ts`：Renderer 可调用的安全 API。
- `src/shared/types.ts`：跨进程数据契约。
- `src/renderer/src/App.tsx`：Renderer 主应用编排。
- `src/renderer/src/store/scatterStore.ts`：Zustand 状态和状态修改方法。
- `src/renderer/src/lib/markdown.ts`：把节点和连线转换成 Markdown。
- `src/renderer/src/lib/translations.ts`：Renderer UI 的中英文词典和轻量插值函数。
- `src/renderer/src/lib/i18n.tsx`：Renderer i18n context。
- `src/renderer/src/components/TaskNode.tsx`：画布任务节点。
- `src/renderer/src/components/Sidebar.tsx`：项目导航侧栏。
- `src/renderer/src/components/AchievementsWall.tsx`：成就墙视图。
- `src/renderer/src/components/AchievementToast.tsx`：成就达成 toast。
- `src/renderer/src/lib/achievements.ts`：成就静态资源、名称、条件和展示顺序。
- `src/renderer/src/components/SearchDialog.tsx`：居中项目搜索弹窗。
- `src/renderer/src/components/SettingsDialog.tsx`：居中设置弹窗。
- `src/renderer/src/components/Topbar.tsx`：工作区顶部操作栏。
- `src/renderer/src/components/RightDrawer.tsx`：任务清单和 Markdown 预览右侧侧边栏。
- `src/renderer/src/assets/achievements`：成就墙静态图片资源。
- `src/renderer/src/styles/app.css`：设计 token、布局、节点样式、右侧侧边栏样式和主题变量。

## 数据模型

Scatter 项目就是用户选择的普通本地文件夹。Scatter 自己的数据放在项目目录的 `.scatter` 下：

```text
<project>/
  .scatter/
    scatter.json
    assets/
      <uuid>-<sanitized-name>.<ext>
    markdown/
      task-<nodeId>.md
```

`scatter.json` 保存 `ScatterDocument`：

- `version`：当前为 `1`。
- `projectName`：默认来自项目文件夹名。
- `updatedAt`：保存时更新的 ISO 时间。
- `viewport`：已在 schema 中声明，目前保存为 `{ x: 0, y: 0, zoom: 1 }`。
- `nodes`：任务节点。
- `edges`：有向连线。

每个节点保存：

- `id`、`type`、画布 `position`。
- 可选 `width`、`height`、`selected`。
- `data.title`：标题。
- `data.body`：提示词正文。
- `data.attachments`：附件。

加载旧项目时保留节点上已有的扩展字段。新建节点只初始化标题、正文和附件，旧版运行设置不参与编辑和 Markdown 生成。

每个附件保存：

- 原始文件名、MIME、大小、来源、创建时间。
- 存储后的绝对路径。
- 相对 `.scatter/assets/...` 路径。
- Renderer 预览使用的 file URL。
- 类型：`image` 或 `file`。

最近项目列表保存在 Electron `userData/recent-projects.json` 中，最多保留 24 个。已存在项目点击、打开或保存时只原位更新名称和时间，不改变用户排序；拖拽排序会写回该文件；新项目仍加入顶部。项目根文件夹缺失状态在读取最近项目时动态计算，不写入最近项目文件。应用设置保存在 Electron `userData/settings.json` 中，只保存 `themePreference` 和 `language`。默认跟随系统主题，使用中文。读取旧设置时忽略其他字段，下次保存时移除。成就状态保存在 Electron `userData/achievements.json` 中，不写入项目目录。

成就墙名称和达成条件随应用语言切换，英文名称使用成就资源文件名前缀的正式名称。成就按当前 UI 顺序展示；项目数量成就按成功进入画布的唯一项目路径计数，连续使用成就按本机本地日期记录。首次成功移出项目会解锁对应成就。已下线成就的历史解锁日期仍保存在本地。

## 持久化逻辑

打开或创建项目时，`projectStore.ts` 会确保 `.scatter/scatter.json` 和 `.scatter/assets` 存在。Renderer hydrate 项目后的首轮无变化状态不会立刻触发自动保存，避免打开项目时对同一目录做一次多余写入。

Renderer 中节点或连线变化后会触发 550ms 防抖保存，通过 IPC 调用 main process 写入 `scatter.json`。

附件会复制到 `.scatter/assets` 后再挂到节点上。节点上的添加附件按钮通过 main process 打开系统文件选择器，并在同一个 IPC 中复制文件，减少 macOS 把同一次上传识别成多次跨进程文件访问；Mac App Store security scoped bookmark 只用于本次复制过程。剪贴板图片会转为 PNG；剪贴板文件会尽量从 macOS 文件 URL 相关格式中读取。

当前限制：

- React Flow 视口还没有真正保存和恢复。
- 还没有附件删除和无用 asset 清理。
- `ScatterEdge` 有 `label` 字段，但 UI 里还不能编辑连线标签。

## 撤销和重做

Renderer 在 `scatterStore.ts` 中维护非持久化的内存历史栈，最多保留 100 步。打开或切换项目时会清空历史；历史不会写入 `scatter.json`。

历史覆盖画布文档编辑：节点新增、复制、删除、移动，连线新增/删除，附件引用新增/删除，节点标题和正文。历史不覆盖选中态、hover、高亮、抽屉、主题、视口和保存状态。

左下角画布操作区的撤销/重做按钮由 `canUndo`、`canRedo` 控制禁用态。快捷键为 `⌘Z` 撤销、`⌘⇧Z` 重做；输入框或文本域聚焦时不拦截快捷键，让文本编辑中的系统级逐次撤销先工作。标题和正文退出编辑时，会把本次编辑合并为画布历史中的一步。选中连线后按 `Backspace` 或 `Delete` 会删除该连线，并作为一步进入撤销/重做历史。

附件撤销只移除节点里的附件引用，不删除 `.scatter/assets` 中已经复制的文件。

## Markdown 生成

`buildMarkdown` 根据应用语言生成中文或英文 Markdown。预览和两种复制操作共用同一份 `flow` 内容。

点击“复制路径”或“复制文件”时，主进程将当前预览写入项目的 `.scatter/markdown/task-<nodeId>.md`。同一节点再次复制时更新原文件，单独预览或编辑不会刷新文件。不同节点即使同名也各自保存。

- “复制路径”将完整绝对路径作为纯文本写入剪贴板，方便交给能访问本地项目的 AI。
- “复制文件”将该 Markdown 文件放入系统剪贴板，可粘贴到支持文件的应用。

生成函数支持两种范围。

- `flow`：包含当前节点和所有下游子节点。
- `node`：只包含当前节点。

排序规则：

- 从当前节点开始遍历。
- 沿 source -> target 的出边向下游走。
- 同级子节点按画布 `y` 坐标排序，再按 `x` 坐标排序。
- 如果发现环，会在 Markdown 中加入警告。

生成的 Markdown 包含：

- Scatter task 标题。
- 项目名和项目路径。
- 包含范围。
- 每个包含节点的标题、节点 ID、提示词、附件。
- 当前范围内的连接关系。
- 所有附件的相对路径和绝对路径。

模板中的标题、范围、附件说明和环形警告随语言切换。节点标题、提示词正文、附件文件名和路径保持原样。

## 视觉设计

当前界面是偏工具型的本地桌面应用：

- 中性色画布和面板。
- 紧凑控件与任务节点。
- 通过 CSS 变量管理浅色和深色主题。
- 主操作使用蓝色。
- 字体使用系统字体栈，并包含中文字体 fallback。
- 应用最小尺寸为 1040 x 720。

整体方向是高密度、可重复使用、偏工作台，而不是营销页或展示页。任务节点是主要视觉对象，左侧栏和右侧侧边栏承担辅助信息。

## 开发命令

```bash
npm run dev
npm run typecheck
npm run build
npm run preview
npm run pack
npm run dist:mac
npm run dist:mac:publish
npm run dist:win
npm run dist:win:publish
```

`npm run build` 会运行 TypeScript 检查，再用 Electron Vite 构建应用。

`npm run dist:mac` 会先构建应用，再通过 Electron Builder 生成 macOS universal `.dmg` 和 `.zip` 安装产物，输出目录为 `release/`。`npm run dist:win` 生成 Windows x64 NSIS 安装包。`npm run dist:mac:publish` 和 `npm run dist:win:publish` 会发布到 `Niall-Young/Scatter` 的 GitHub Releases，需要 `GH_TOKEN`；`.github/workflows/release.yml` 会在 `v*.*.*` tag 或手动触发时用 Windows runner 发布 draft release；云端 macOS job 仅在 `APPLE_SIGNING_ENABLED=true` 且已配置证书和公证 secrets 时运行。macOS 默认在本机执行 `APPLE_KEYCHAIN_PROFILE=Asky npm run dist:mac`，使用 `Developer ID Application: Niall Young (V8GVW783CK)` 签名和 hardened runtime，Electron Builder 自动公证并装订应用票据，afterSign 校验签名和票据。DMG 对外发布前也需公证、装订，并重新生成对应 blockmap 和更新元数据。具体凭据配置见 README 发布章节。当前 Windows 发布没有代码签名证书，用户可能看到 SmartScreen 或未知发布者提示。

## 已知后续项

- 保存和恢复 React Flow viewport。
- 明确多选删除和框选后删除的交互范围。
- 增加附件移除和 asset 垃圾清理。
- 环形 flow 的 UI 提示可以更明显。
- 决定 `design.md` 后续偏产品规格、架构规格，还是两者合并。
- 为 Markdown 遍历和 project persistence 增加自动化测试。
