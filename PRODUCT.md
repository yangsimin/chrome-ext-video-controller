# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

在桌面浏览器里长时间看网页视频的人：用 B 站、YouTube、网课平台、嵌入式 iframe 播放器学习或娱乐的用户，习惯键盘操作、希望同一套键位在所有站点生效。次要用户是对站点快捷键冲突敏感、需要按站点禁用或改键的重度用户。

## Product Purpose

给任意网页里的 HTML5 `<video>` 提供统一的键盘控制层：播放/暂停、进度、倍速、音量、静音、全屏、画中画、循环、片段、字幕、截图等，并让每次操作都有清晰、可预期的反馈。成功意味着用户装上后不用看说明就能开始按键，几秒内能确认「这个页面有没有视频、现在控制的是哪个视频、有哪些键可用」。

## Positioning

不绑定具体视频站点、不修改站点 DOM 结构、不抓流不下载；只做「控制 + 反馈 + 记忆」。一个轻量本地扩展，把视频网站式的快捷键体验带到所有网页与跨域 iframe。

## Operating Context

- 用户在任意网页（视频站、课程平台、文档内嵌视频、iframe 广告或播放器）中浏览，扩展的 HUD 浮在页面角落，不能遮挡播放器控件。
- 扩展包含三个界面：页面内 HUD（悬浮入口、视频选择列表、Toast、帮助浮层）、浏览器工具栏 Popup、独立 Options 设置页。
- 用户会频繁调整：换视频、调倍速/音量、遇到站点冲突临时禁用、自定义键位、记住某站点的播放偏好。
- 全屏、iframe、Shadow DOM、输入框/可编辑区域是常见边界场景；close shadow DOM 与跨域截图受限。
- 所有数据只存本地 `storage.local`，无网络请求。

## Capabilities and Constraints

- 内容脚本注入顶层页面与所有 iframe（`all_frames` + `match_about_blank`），支持开放 Shadow DOM 视频扫描、无视频 frame 懒挂载。
- 快捷键可录制、可改单键、可切换标准/单手/自定义方案，支持前缀键模式和临时禁用；Pop und Options 通过 `storage.onChanged` 实时同步。
- 设置项：进度/音量/倍速步长、Toast 开关/时长/位置、高亮框开关/颜色、主题（深/浅）、语言（自动/中/英）、站点禁用规则（含 `*.domain` 通配）、按站点记住倍速/音量/静音、HUD 位置拖拽记忆、字幕样式、配置导入导出、首次引导与更新日志。
- 通知类反馈：Toast 显示 [键帽] + 动作文案；错误/冲突用行内警示与角色提示。
- 已知约束：closed Shadow DOM 不可访问；直接 `<video>` 原生全屏时 HUD 不可见，需依赖容器全屏或原生控件；Chrome 不支持音轨切换时给出提示；跨域视频截图受限。
- 权限仅保留 `storage`。

## Brand Commitments

- 名称：Video Controller（中文语境可称「视频控制器」）。
- 双语：简体中文与英文，默认跟随浏览器语言。
- 图标体系：统一线性 SVG 图标，圆角端点；不使用 emoji 或 Unicode 字符充当图标。
- 原有「Keycap HUD」视觉规范（README 中）是上一版实现证据，本次经用户确认允许替换，不再作为约束。

## Evidence on Hand

- 源码：`src/contentScripts/`（HUD）、`src/popup/`、`src/options/`、`src/components/`、`src/shared/`、`src/styles/`。
- 文案与词典：`src/shared/i18n.ts`；快捷键定义：`src/shared/shortcuts.ts`。
- 文档：`README.md`、`CHANGELOG.md`、`docs/{PRIVACY,STORE_LISTING,REGRESSION}.md`。
- 扩展图标：`extension/assets/icon-{16,32,48,128,512}.png` 与 `icon.svg`。
- 自动化测试：`src/**/__tests__/*.spec.ts`（Vitest + jsdom，含 Popup/Options 冒烟与 App 集成）。

## Product Principles

1. 零配置可用：不设置也能直接按键，设置只是增强。
2. 键盘优先、所见即所得：快捷键、当前视频、生效状态和反馈始终互相印证。
3. 克制不打扰：HUD 浮在页面之上，不遮播放器、不改变页面布局、不拦截站点点击。
4. 本地优先与诚实边界：无网络、最小权限；能力受限时明确说明原因和替代方案。
5. 同一操作在所有站点、所有界面里有一致的结果与反馈。

## Accessibility & Inclusion

- 正文对比度 ≥ 4.5:1，大字/图形 ≥ 3:1；状态不只靠颜色区分。
- 所有可交互控件可 Tab 遍历，焦点环清晰；开关、按钮、录制控件提供 `aria-label`、`aria-pressed` 等语义。
- Toast 通过 `aria-live` 播报；帮助浮层是带焦点管理的对话框；尊重 `prefers-reduced-motion`。
- 支持中英文与键盘完整操作路径。
