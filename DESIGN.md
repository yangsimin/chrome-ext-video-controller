# DESIGN.md — Slate & Marker（场记与马克笔）

> 版本：0.5.0 · 更新：2026-12-25
> 适用范围：Video Controller 扩展全部界面 —— 页面内 HUD（悬浮入口、视频源列表、Toast、快捷键速查面板）、Popup、Options 设置中心与扩展图标。

## 1. 视觉世界

**一句话**：把扩展做成场记桌上的两件东西 —— 日光下的**纸质通告单**（Popup / Options / 快捷键速查），以及叠在视频上的**墨色监视器 OSD**（悬浮入口 / 视频源列表 / Toast）。

上一版「Keycap HUD」以深色玻璃 + 荧光青柠为识别，属于工具类产品的默认深色面板路线；v0.5.0 起被本世界替换。新世界的识别来自三件具体事物：

- **办公纸与墨黑印刷**：米灰纸底 `#F2F1EB`、纯白卡片、细刻度分隔线，所有文字使用墨黑 `#171A1E`。
- **荧光黄马克笔**：`#F2E05A` 只出现在「被标记/被选中/当前操作」的地方 —— 页面标题、激活导航、选中分段、当前视频行、Toast 键帽、倒计时条。它是本系统唯一的「签名动作」：一块带 0.5–1° 倾斜、不规则圆角的马克笔色块垫在深色文字下面。
- **场记红（tally）**：`#D9342B`（深色/监视器 `#FF5B4D`）只承担「正在录制 / 正在控制 / 警告 / 危险」语义，不用于装饰。

页面内 HUD 永远是墨色面板（`rgba(19,22,27,.96)`，无玻璃模糊装饰），保证压在任意视频画面上都可读；Popup 与 Options 默认浅色「日场」，可切换深色「夜场」，两套共用同一组语义 token。

## 2. Token

完整 token 定义于 `src/styles/main.css`（扩展页面）与 `src/contentScripts/styles.css`（Shadow DOM 内的 HUD）。组件内不写散落色值。

### 2.1 浅色（默认，`:root[data-theme="light"]`）

| Token | 值 | 用途 |
|---|---|---|
| `--vc-bg` | `#F2F1EB` | 页面/弹窗纸底 |
| `--vc-surface` | `#FFFFFF` | 卡片、输入框 |
| `--vc-surface-2` | `#ECEAE2` | 次级控件、hover 底 |
| `--vc-surface-3` | `#E2DFD4` | 按压态、步进器 hover |
| `--vc-line` | `#DAD7CB` | 刻度线、分隔线 |
| `--vc-line-strong` | `#B3AFA0` | 控件描边、键帽描边 |
| `--vc-text` | `#171A1E` | 主文字、主按钮底 |
| `--vc-muted` | `#66645B` | 辅助说明（对纸底 ≥ 5:1） |
| `--vc-faint` | `#706D63` | 计数、日期、弱化元信息（对纸底 ≥ 4.5:1） |
| `--vc-marker` | `#F2E05A` | 马克笔高亮、键帽、选中 |
| `--vc-marker-ink` | `#171A1E` | 马克笔上的文字 |
| `--vc-tally` | `#D9342B` | 录制灯、当前视频、危险 |
| `--vc-warning` | `#8A5300` | 警告文案（对纸底 ≥ 5:1） |
| `--vc-danger` | `#C22F26` | 删除、重置 |
| `--vc-success` | `#1B6B43` | 成功反馈 |
| `--vc-strong` / `--vc-strong-text` | `#171A1E` / `#F5F2E9` | 主按钮（墨底纸字） |
| `--vc-rail-bg` / `--vc-masthead-bg` | `#171A1E` | 墨色侧栏与 Popup 页眉 |
| `--vc-note-bg` | `#FAF6D9` | 欢迎/更新便签底 |

### 2.2 深色（`:root[data-theme="dark"]`）

| Token | 值 | 说明 |
|---|---|---|
| `--vc-bg` | `#111317` | 夜场底 |
| `--vc-surface` | `#191C21` | 卡片 |
| `--vc-surface-2` | `#23272E` | 次级控件 |
| `--vc-line` / `--vc-line-strong` | `#2C3038` / `#454B56` | 分隔与描边 |
| `--vc-text` / `--vc-muted` | `#F3F1E9` / `#A7A49A` | 主/次文字 |
| `--vc-marker` | `#F2E05A` | 不变；深色下高亮块仍配墨字 |
| `--vc-strong` / `--vc-strong-text` | `#F2E05A` / `#171A1E` | 主按钮（黄底墨字） |
| `--vc-rail-bg` / `--vc-masthead-bg` | `#0C0E11` | 比页面更深一档的墨色栏 |
| `--vc-tally` | `#FF5B4D` | 暗底提亮 |

### 2.3 HUD（Shadow DOM `:host`，恒定墨色）

| Token | 值 | 用途 |
|---|---|---|
| `--vc-hud-bg` | `rgba(19, 22, 27, 0.96)` | 悬浮入口、列表、Toast 面板 |
| `--vc-hud-text` / `--vc-hud-muted` | `#F5F2E9` / `#A8A59B` | 面板文字 |
| `--vc-hud-border` / `-strong` | `rgba(255,255,255,.16)` / `.3` | 面板描边 |
| `--vc-marker` / `--vc-marker-ink` | `#F2E05A` / `#171A1E` | 当前视频行、键帽、倒计时条 |
| `--vc-tally` | `#FF5B4D` | 入口录制灯、当前视频行尾灯 |
| 选中框 | 用户设置色（默认 `#FF5A4E`） | 3px 实线 + 外暗内暗 1px 描边 |

快捷键速查面板是覆盖层里的**纸质面板**（固定 `#F4F3EE` 纸底、`#171A1E` 墨字、黄色马克笔下划线分组标题、白底墨边键帽），不随主题变化。

### 2.4 字体

- UI：`"Archivo"`（自托管 variable woff2，`src/assets/fonts/`，400–700），回退 `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`。Popup/Options 以 `dist/assets/*.woff2` 加载；内容脚本 CSS 内联 base64，无需额外 web_accessible 资源。
- 等宽/数据：`ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace`，启用 `tabular-nums`。用于键帽、域名、计数、时间/百分比。
- 字号阶梯：Popup 状态 15.5/700、卡片标题 12.5/700、正文 12.5–13/500、说明 11/400–500、元信息 10–10.5；Options 页面标题 24/700（tracking -0.025em）、分组标题 12/700。

### 2.5 形状、间距、动效

- 间距 4px 基准；卡片间距 12px；卡片内边距 12–16px；Options 内容列上限约 880px。
- 圆角：键帽 5–6px、控件 7–8px、卡片 12px、面板/侧栏 12–16px、开关胶囊 999px。
- 高度：常规按钮/输入 34px，小按钮 28px，开关 42×24，步进器 34px，HUD 悬浮入口 42×42。
- 阴影只在需要浮起的层出现（HUD、Toast、快捷键面板、Popover），带偏移与柔和模糊；卡片只用 1px 描边，不叠加宽阴影。
- 动效：hover/focus 120ms、开关/触发器 140ms、区块切换 `vc-rise` 200ms（opacity + 4px 上移）；`cubic-bezier(0.2, 0.8, 0.2, 1)`。签名动作是**马克笔色块的轻微倾斜**与 Toast 底部 3px 倒计时条；录制灯/提要进行低频脉冲。`prefers-reduced-motion` 下全部关闭或压缩至 0.001ms。

## 3. 组件

| 组件 | 规范 |
|---|---|
| BrandMark | 40×40 视图：荧光黄圆角方块（2.8 墨描边）+ 墨色播放三角 + 右上角场记红录制点。Popup 30px、Options 侧栏 34px、快捷键面板 30px、关于页 40px；扩展图标沿用同一母题。 |
| 图标 | `AppIcon.vue` 内联 SVG，24 视图、1.75 描边、圆角端点与连接；已覆盖 keyboard / sliders / globe / info / settings / close / reset / plus / minus / trash / check / download / upload / monitor / help。禁用 emoji 与 Unicode 图标替代。 |
| 按钮 | 主：墨底纸字（深色主题黄底墨字）；次：白底墨边；幽灵：透明底；危险：纸底红字红边。主按钮可内嵌反色键帽（`.vc-kbd--on-strong`）。按压位移 1px。 |
| 键帽 | `.vc-kbd`：等宽 10.5/700、白底（深色主题卡片底）、1.5px 描边 + 2.5px 下边模拟键帽厚度、6px 圆角。 |
| 开关 | 42×24、1.5px 描边、17px 滑块；浅色开=墨轨黄钮，深色开=黄轨墨钮；页眉内统一黄轨墨钮。 |
| 步进器 | 34px 三段式：− / 等宽数值 / 单位 / +，支持 ↑↓ 与直接输入，focus-within 3px 黄色光环。 |
| 快捷键录制 | 默认显示键帽；hover 出现虚线边框；录制态整块黄底墨字 + 闪烁红点 + 「请按下新按键…」，错误行内红字 max 210px 右对齐。 |
| 分段控件 | 3px 内边距的凹槽容器 + 激活项马克笔色块（略倾斜）；用于键位方案、Toast 位置、主题。 |
| 马克笔标题 | 页面标题使用 `.vc-marked`（黄底墨字，色块 0.8° 旋转、不规则圆角，padding 0 8px）；不用于正文与按钮。 |
| Popup | 348px；墨色页眉（品牌 + 版本 + 总开关）→ 便签（欢迎/更新，可关闭）→ 状态卡（域名标签、8px 状态点、15.5px 标题、当前视频序号或空状态提示、本站开关）→ 双按钮（快捷键速查 + 内嵌 `?` 键帽 / 设置）→ 常用快捷键卡（2 列 × 5 行，行间 1px 线）→ 页脚（本地运行说明 + 版本）。 |
| Options | 最大宽 1120px，左侧 214px 墨色侧栏（吸顶）：品牌、4 个带图标的导航项（激活=黄色马克笔）、自动保存状态；右侧纸质内容列。快捷键页：预设与恢复工具栏 + 前缀键行 + 两列语义分组（左：播放/进度/倍速/音量；右：视频/片段/工具/系统），每个分组为独立卡片。行为页：首卡为步长与偏好，第二卡顶部为 HUD 实时预览（示例 Toast + 选中框），下方为反馈与外观行，第三卡为字幕样式。站点页：添加输入 + 规则列表（状态文字 + 开关 + 删除）+ 偏好列表，均带教学型空状态。关于页：品牌头、隐私权限、配置导入导出、更新日志时间线、重置区。 |
| HUD 悬浮入口 | 42×42 墨色圆角方块，20px 线性监视器+播放图标；右上 7px 场记红录制灯（2px 墨环、低频脉冲）；多视频时右下角黄底墨字数量角标；hover 上移 1px 并亮黄描边；可拖拽，拖拽中取消过渡。 |
| 视频源列表 | 232px 墨色面板（12px 圆角、1px 描边、偏移阴影）；头部「视频源 · N」+「快捷键 ?」按钮；每行 01/02 编号（等宽）、单选圆点、名称、激活项末尾红色录像灯；激活行黄底墨字（-0.5° 倾斜），hover 白 7%。 |
| Toast | 墨色面板、10px 圆角、黄色键帽 + 12.5px 文案、底部 3px 黄色倒计时条（`scaleX` 线性归零，时长跟随设置）；顶部居中 18px 或右下（入口上方 76px）；展示后 160ms 透明度淡出并移除；`role=status`。 |
| 快捷键速查面板 | 500px 纸质卡片覆盖在 58% 墨色遮罩上（2px 模糊）；头部品牌 + 标题「快捷键」+ 副标题 + 关闭按钮；两列分组（小屏单列），分组标题带黄色马克笔下划线，行=功能名 + 白底键帽；底部提示前缀模式、输入区域避让、ESC 关闭。对话框带 `aria-modal`、标题关联，打开聚焦关闭按钮、Tab 焦点循环、关闭后恢复先前焦点；ESC 由内容脚本统一处理。 |
| 空/错误/加载态 | Popup 状态点 + 文案区分检测中、无视频、站点禁用、临时暂停、连接失败；Options 站点空态给出示例按钮；输入错误行内 `role=alert`；导入结果成功绿/失败红带图标。 |

## 4. Do / Don't

| Do | Don't |
|---|---|
| 黄色只标记「当前/选中/操作键」 | 把黄色当装饰铺在非交互区域 |
| 纸面用墨字，墨面用纸字；黄色块上永远墨字 | 在黄色块上放白色/浅色文字 |
| 卡片用 1px 描边，浮层用带偏移的柔和阴影 | 卡片叠加宽阴影，或偏移硬阴影 |
| 键帽用等宽粗体 + 下边厚度 | 用括号文本 `[Space]` 模拟按键 |
| 状态同时用颜色 + 文案/图标 | 仅靠红绿颜色传达状态 |
| 图标使用统一 1.75 描边内联 SVG | emoji、Unicode 字符或混用图标库 |

## 5. 无障碍底线

- 正文与背景对比度 ≥ 4.5:1（`--vc-muted` 在纸底约 5.2:1，警告色 6.3:1）；大字与图形 ≥ 3:1；深色主题对应值均 ≥ 4.5:1。
- 键盘可达：全部按钮、开关、输入、单选、分段控件可 Tab 到达；`:focus-visible` 2px 墨色/黄色描边 + 2px 偏移；输入类 focus-within 使用 3px 荧光黄光环；快捷键面板含焦点循环与恢复。
- 语义：开关 `role=switch` + `aria-checked`；Toast `role=status` `aria-live=polite`；录制按钮 `aria-pressed`；状态/提示使用 `role=status|alert`；快捷键面板 `role=dialog` + `aria-modal` + `aria-labelledby`。
- 尊重 `prefers-reduced-motion`：取消区块入场、脉冲与倒计时动画，移除过渡时长。

## 6. 资产与来源

- 字体：Archivo（Google Fonts，OFL），由 `impeccable font-fetch` 下载 latin / latin-ext woff2 到 `src/assets/fonts/`。
- 图标：`src/components/AppIcon.vue` 与 `src/components/BrandMark.vue` 为手写 SVG；扩展图标由 `BrandMark` 母题（`extension/assets/icon.svg`）经无头 Chrome 512px 透明背景渲染，再用 `sips` 导出 16/32/48/128 PNG。
- 设计记录：`PRODUCT.md`、`.impeccable/surfaces/src-popup-popup-vue.md`（方向契约）、`.impeccable/design.json`。评审截图位于 `.impeccable/review/`（不随仓发布）。
