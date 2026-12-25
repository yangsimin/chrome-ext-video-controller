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
