---
version: 1
slug: "src-popup-popup-vue"
primary_target: "src/popup/Popup.vue"
related_targets: ["src/options/Options.vue","src/contentScripts/views/App.vue","src/contentScripts/styles.css"]
---

# Surface brief · Video Controller UI

Mode: operate · Platform: web (Chrome/Firefox MV3 extension: in-page HUD + Popup + Options)
Audience: desktop browser users who watch/study videos on arbitrary sites with keyboard shortcuts.
Job: confirm the page has controllable videos, control the right video fast, discover keys, change settings without hunting.
Constraints: no network, `storage` only, HUD legible over any page/video, no page layout changes, zh/en, keyboard accessibility, reduced motion.

## Direction contract

- THESIS: The tool disappears into the task — neutral greys, system fonts, white surfaces and one functional blue accent — refusing the previous concept-styled paper/marker/highlighter look and the category's dark neon control panel.
- OWN-WORLD: System font stack; light `#F6F6F7` ground, white cards, 1px `#E5E5E8` dividers, ink `#18181B` text, one blue `#2563EB` that marks actions/selection/focus/progress; dark theme mirrors the same tokens; HUD is always a dark neutral panel with light keycaps.
- STORY: User opens the popup to see the site status and current video index, presses the blue shortcut button or a key, reads the plain shortcut list, and edits settings in flat row-based pages where every control looks standard.
- FIRST VIEWPORT: Popup 340px white panel: header with blue brand mark + master switch; status block with domain, blue status dot, 15px status line, current video sub-line and site switch; primary blue "快捷键速查" button with `?` keycap + "设置"; two-column essential keys; quiet footer. Options: 1040px centered, 184px transparent nav column + main column with 22px title and one white shortcut card split by a vertical rule. HUD: 40px round dark dock with blue count badge; 220px dark list with radio rows.
- FORM: refinement of the replacement world; seed: none (pinned): "去 ai 味"
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
