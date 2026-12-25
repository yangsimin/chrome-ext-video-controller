export const APP_VERSION = __APP_VERSION__

export interface ChangelogEntry {
  version: string
  date: string
  titleZh: string
  titleEn: string
  notesZh: string[]
  notesEn: string[]
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '0.8.0',
    date: '2026-12-25',
    titleZh: '完善中英文双语与实时切换',
    titleEn: 'Complete bilingual support with live switching',
    notesZh: [
      '补全配置导入校验、错误提示、按钮与无障碍标签的双语文案；界面文本全部由词典提供',
      '语言切换实时重译已显示的提示、错误、快捷键面板与 Toast，同时保持当前页面、输入与交互状态',
      '扩展清单名称与描述接入 Chrome / Firefox _locales，按浏览器语言显示对应版本',
      '统一空格键、全屏与快捷键入口等文案长度，避免英文截断与布局异常',
      '补充双语词典完整性、占位符一致性与语言切换状态保持的自动化测试',
    ],
    notesEn: [
      'Completed bilingual copy for config validation, errors, controls and accessibility labels; all visible strings now come from the dictionary',
      'Switching language immediately retranslates active notices, errors, shortcut sheet and toasts while preserving page, input and interaction state',
      'Manifest name and description now use Chrome / Firefox _locales and follow the browser language',
      'Aligned labels for Space, fullscreen and the shortcut entry to avoid English truncation and layout issues',
      'Added automated tests for dictionary parity, placeholder consistency and state preservation across language switches',
    ],
  },
  {
    version: '0.7.1',
    date: '2026-12-25',
    titleZh: '统一设置中心间距与栅格对称',
    titleEn: 'Consistent spacing and symmetrical columns in Options',
    notesZh: [
      'Options 四个分区改为统一纵向节奏：页头、卡片、提示与页脚间距统一 12px，卡片之间不再贴边',
      '卡片统一 16px 内边距；设置行上下 12px、最小高 44px，首行去掉上内边距、末行去掉下内边距',
      '修复双列快捷键分隔线两侧留白不等：左右列各保留 24px 对称留白，内容等宽',
      '快捷键行统一 56px 高，标签、键帽与重置图标垂直居中对齐，双列底部对齐',
      '站点、关于与空/错误状态的内外边距同步调整；版本升至 0.7.1',
    ],
    notesEn: [
      'Options now uses one vertical rhythm: header, cards, hints and footer are separated by 12px, and cards no longer touch',
      'Every card uses 16px padding; setting rows have 12px vertical padding and a 44px minimum height with first/last rows trimmed',
      'Fixed unequal gaps around the shortcut column divider: both columns keep matching 24px inner gutters and equal widths',
      'Shortcut rows share a 56px height, centering labels, keycaps and reset icons with matching column bottoms',
      'Sites, About, empty and error states follow the same spacing; version bumped to 0.7.1',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-25',
    titleZh: '增强边框层次与明暗主题一致性',
    titleEn: 'Clearer borders and consistent light/dark depth',
    notesZh: [
      '建立「画布 → 卡片 → 内嵌控件 → 浮层」表面层级，亮色与深色主题共用同一套边框、底色与阴影规则',
      'Popup 状态区与常用快捷键改为描边卡片，便签加边框，画布与页眉分层，保持 16px 栅格与等宽按钮',
      'Options 卡片补充标题分隔线，空状态改为内嵌描边盒，导航激活项与保存状态改为描边胶囊',
      '输入框、步进器、分段控件与键帽补充控件底、描边与激活阴影；危险操作区使用柔和语义描边',
      'HUD 悬浮入口、视频列表、Toast 与快捷键面板加强描边与内外层次，当前视频行增加蓝色内描边',
    ],
    notesEn: [
      'Introduced a canvas → card → control → overlay surface hierarchy with one border, fill and shadow rule shared by light and dark themes',
      'Popup status and essential-shortcut blocks are bordered cards again, with a framed note and a distinct canvas/header; 16px gutters and equal-width buttons stay intact',
      'Options cards gained header dividers, empty states became inset bordered boxes, and active nav plus save status are bordered pills',
      'Inputs, steppers, segmented controls and keycaps gained control fills, borders and active shadows; danger actions use a soft semantic border',
      'HUD dock, source list, toast and shortcut sheet have stronger borders and depth; the current source row adds a blue inner outline',
    ],
  },
  {
    version: '0.6.1',
    date: '2026-12-25',
    titleZh: '修复 Popup 间距与英文文案',
    titleEn: 'Popup spacing and English copy fixes',
    notesZh: [
      'Popup 统一 16px 左右栅格：便签、状态区、操作按钮、常用快捷键与页脚外缘对齐',
      '状态区与快捷键区改为通栏分区并恢复完整留白，分隔线保持一致',
      '主按钮与设置按钮改为等宽；修正英文下快捷键标签截断与视频数量单复数',
      'Options 侧栏保存状态的英文换行与状态点对齐修正',
    ],
    notesEn: [
      'Popup now follows one 16px gutter: note, status, actions, essential keys and footer share the same edges',
      'Status and shortcut blocks became full-width sections with proper inner padding and consistent dividers',
      'Shortcuts and Settings buttons are equal width; fixed truncated English labels and video-count plurals',
      'Fixed the English autosave status wrap and status dot alignment in the options sidebar',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-25',
    titleZh: '界面视觉收敛',
    titleEn: 'Quieter interface',
    notesZh: [
      '界面改为简洁的中性风格：系统字体、浅灰背景、白色卡片与单一蓝色强调色',
      '蓝色只用于可操作、选中、聚焦与进行中状态；重新整理 Popup 的信息层级',
      'Options 将快捷键分组整合为一张双列卡片，行为、反馈与站点规则改为清晰的行式设置',
      '页面内悬浮入口改为圆形按钮加数量角标；视频列表、Toast 与快捷键面板统一为深色样式',
      '更新应用图标；全部功能、快捷键与配置保持兼容',
    ],
    notesEn: [
      'Interface moved to a quiet neutral style: system fonts, light grey ground, white cards and a single blue accent',
      'Blue now marks actions, selection, focus and progress only; popup hierarchy was reorganized',
      'Options consolidates shortcut groups into one two-column card and presents behavior, feedback and site rules as plain rows',
      'In-page dock is a round button with a count badge; source list, toast and shortcut sheet share a dark style',
      'Refreshed app icon; all features, shortcuts and settings remain compatible',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-25',
    titleZh: '界面与交互重构：Slate & Marker',
    titleEn: 'UI & interaction rebuild: Slate & Marker',
    notesZh: [
      '全新视觉系统：纸质通告单界面 + 墨色监视器 HUD，荧光黄马克笔与场记红强调',
      'Popup 重做：墨色页眉、状态卡与当前视频序号、空状态提示、快捷键主入口与常用键速查',
      'Options 重做：墨色侧栏导航、双列快捷键分组、HUD 实时预览、分段控件与空状态引导',
      '页面内 HUD 重做：方形悬浮入口（录制灯 + 数量角标）、带快捷键入口的视频源列表、倒计时进度条 Toast 与纸质快捷键速查面板',
      '新增 Archivo 字体与自绘 SVG 图标体系，更新多尺寸扩展图标；默认浅色主题并适配深色主题',
    ],
    notesEn: [
      'New visual system: paper call-sheet surfaces plus an ink monitor HUD with highlighter yellow and tally red',
      'Rebuilt popup: ink masthead, status card with live video index, empty-state hint, primary shortcut entry and essential keys',
      'Rebuilt options: ink sidebar rail, two-column shortcut groups, live HUD preview, segmented controls and teaching empty states',
      'Rebuilt in-page HUD: square slate dock with tally light and count badge, source list with shortcut entry, countdown toast and paper shortcut sheet',
      'Added Archivo type and hand-drawn SVG icon set, refreshed multi-size extension icons; light default theme with matching dark theme',
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-25',
    titleZh: '播放增强与发布准备',
    titleEn: 'Playback power-ups & release readiness',
    notesZh: [
      '新增 A-B 片段循环与单视频循环',
      '悬浮入口支持拖拽记忆位置，新增深色/浅色主题',
      '新增标准/单手/自定义键位方案与配置 JSON 导入导出',
      '新增中英文界面、键盘焦点与减少动态效果支持',
      '新增逐帧步进、视频截图、复制时间戳、字幕开关与样式、音轨切换',
    ],
    notesEn: [
      'Added A-B clip loop and single-video loop',
      'Draggable HUD button with saved position and dark/light themes',
      'Standard / One hand / Custom keymaps with JSON config import/export',
      'Added Chinese/English UI, focus rings and reduced-motion support',
      'Added frame stepping, screenshot, copy timestamp, subtitle toggle/style and audio track cycling',
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-25',
    titleZh: '深度兼容与场景深化',
    titleEn: 'Deeper compatibility & site controls',
    notesZh: [
      '支持开放 Shadow DOM 内的视频发现与动态监听',
      '新增当前视频识别与上一个/下一个视频切换',
      '新增站点禁用规则与站点播放偏好记忆',
      '新增全屏 HUD 反馈、画中画快捷键与临时暂停快捷键',
      '新增前缀键模式与 frame 懒初始化性能优化',
    ],
    notesEn: [
      'Discover and observe videos in open Shadow DOM',
      'Active video detection with previous/next video switching',
      'Site disable rules and per-site playback preference memory',
      'Fullscreen HUD, Picture-in-Picture and temporary shortcut pause',
      'Prefix-key mode and lazy frame initialization',
    ],
  },
  {
    version: '0.2.0',
    date: '2026-12-25',
    titleZh: '可用性闭环',
    titleEn: 'Usability foundation',
    notesZh: [
      'Popup 与 Options 真实化：当前页面状态、开关、快捷键与反馈设置',
      '快捷键支持录制改键、冲突与浏览器保留键检测、恢复默认',
      '配置本地持久化与跨标签页实时同步',
      '新增页面内快捷键帮助浮层（?）与首次使用/更新引导',
      '拆分共享配置与指令模块并补齐核心单元测试',
    ],
    notesEn: [
      'Real popup and options: page status, switches, shortcuts and feedback settings',
      'Shortcut recording with conflict and reserved-key detection, reset support',
      'Local persistent settings with live cross-tab sync',
      'In-page shortcut help overlay (?) plus first-run and update onboarding',
      'Shared settings/action modules with core unit tests',
    ],
  },
]

export function getVersionChangelog(version: string): ChangelogEntry | undefined {
  return CHANGELOG.find(entry => entry.version === version)
}
