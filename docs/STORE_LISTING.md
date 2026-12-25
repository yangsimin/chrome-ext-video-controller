# 商店上架材料 / Store Listing

适用版本：`v0.8.0`

## 基本信息

| 字段 | 内容 |
|------|------|
| 扩展名称 | Video Controller |
| 版本 | 0.8.0 |
| 分类 | 生产工具 / Productivity |
| 语言 | 简体中文、English |
| 单一用途说明 | 为网页中的 HTML5 视频提供统一的键盘快捷键控制与反馈 |

## 简短描述（Chrome Web Store 132 字符内）

用键盘快捷键控制任意网页视频：播放、进度、倍速、音量、全屏、画中画、循环与字幕。

## 详细描述

Video Controller 把视频网站式的快捷键体验带到所有网页的 HTML5 视频上，无需针对每个站点单独适配。

主要能力：

- **统一快捷键**：空格播放/暂停，`j/k/m` 音量，`h/l/H/L` 进度，`x/c/z` 倍速，`f` 全屏，`p` 画中画
- **跨域 iframe**：内容脚本注入每个 frame，嵌入式播放器同样可用
- **多视频与 Shadow DOM**：右下角悬浮入口选择目标视频，支持开放 Shadow DOM 内的视频
- **完全可配置**：在设置页录制改键、检测冲突与浏览器保留键，提供标准/单手/自定义键位方案
- **本地偏好记忆**：按站点记住倍速/音量/静音（可选开启）
- **播放增强**：A-B 片段循环、单视频循环、逐帧步进、视频截图、复制时间戳、字幕开关与样式、音轨切换（浏览器支持时）
- **轻量 HUD**：墨色监视器浮层、带倒计时条的 Toast 反馈、带快捷键入口的视频源列表、悬停高亮框、全屏 HUD/原生控件兜底
- **中性工具界面**：系统字体与中性色板，蓝色只表达操作与选中；页面内 HUD 为深色中性面板
- **中英文界面、浅色默认主题与深色主题**

隐私承诺：所有数据仅保存在浏览器本地，无网络请求、无数据上传、无统计埋点。

## 权限理由

| 权限 | 理由 |
|------|------|
| `storage` | 保存本地设置、快捷键、站点规则与可选播放偏好 |
| Host permission（网页与 iframe） | 注入内容脚本以发现视频、监听快捷键并展示页面内 HUD |

未使用 `tabs`、`cookies`、`history`、`downloads` 等权限。

## 上架前检查清单

- [x] 名称与描述已通过 `extension/_locales/{zh_CN,en}/messages.json` 本地化
- [x] 16/32/48/128 图标已生成（`extension/assets/icon-{size}.png`）
- [x] 扩展描述、权限理由、隐私政策（`docs/PRIVACY.md`）已准备
- [x] 变更日志已生成（`CHANGELOG.md` 及 Options 关于页）
- [ ] 截取 3–5 张 1280×800 或 640×400 截图：Popup 状态、快捷键设置、行为与反馈设置、页面内帮助浮层、视频高亮框
- [ ] 如发布 Firefox 版本，确认 `browser_specific_settings.gecko.id` 与 AMO 账号匹配
- [ ] 上传前执行 `pnpm build && pnpm pack:zip`，检查 `extension/` 与 `extension.zip`

## 审核注意事项

- 扩展仅在检测到 `<video>` 后挂载界面，空白/广告 iframe 只运行轻量探测脚本
- 不在页面中注入远程脚本，不修改网页内容与账号数据
- 收起/禁用后快捷键与 HUD 不生效
- 截图文件下载由本地 Blob 触发，不经过服务器

## English store copy

**Short description (132 chars max)**

Control web videos with keyboard shortcuts: play, seek, speed, volume, fullscreen, PiP, loops and subtitles.

**Detailed description**

Video Controller brings video-site keyboard shortcuts to every HTML5 video on the web, without per-site configuration.

- **Unified shortcuts**: Space to play/pause, `j/k/m` volume, `h/l/H/L` seek, `x/c/z` speed, `f` fullscreen, `p` Picture-in-Picture
- **Cross-origin iframes**: content scripts run in every frame, including embedded players
- **Multi-video & Shadow DOM**: pick the active video from the floating dock, including videos inside open shadow roots
- **Fully configurable**: record custom keys, detect conflicts and browser-reserved keys, with Standard / One-hand / Custom presets
- **Optional per-site preferences**: remember playback rate, volume and mute state per site
- **Playback enhancements**: A-B and single-video loops, frame stepping, screenshots, timestamp copying, subtitle toggles/styles and audio track switching (when supported)
- **Lightweight HUD**: dark neutral overlay, toast feedback with countdown, source list, hover outline and fullscreen fallback
- **Neutral utility UI**: system fonts, neutral greys, white cards and one functional blue accent; light and dark themes
- **Full Chinese & English interface with live language switching**

Privacy: all data stays in local browser storage. No network requests, uploads or analytics.
