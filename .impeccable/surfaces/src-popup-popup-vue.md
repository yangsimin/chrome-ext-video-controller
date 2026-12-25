---
version: 1
slug: "src-popup-popup-vue"
primary_target: "src/popup/Popup.vue"
related_targets: ["src/options/Options.vue","src/contentScripts/views/App.vue","src/contentScripts/styles.css"]
---

# Surface brief · Video Controller UI refactor

Mode: operate · Platform: web (Chrome/Firefox MV3 extension: in-page HUD + Popup + Options)
Audience: desktop browser users who watch/study videos on arbitrary sites with keyboard shortcuts.
Job: confirm the page has controllable videos, control the right video fast, discover keys, change settings without hunting.
Constraints: no network, `storage` only, HUD must stay legible over any page/video, no page layout changes, reduce-motion + keyboard focus + zh/en.

## Direction contract

- THESIS: A script supervisor's desk for video playback — paper call sheets marked with highlighter yellow and tally red for the extension's working surfaces, and an ink monitor OSD in-page — refusing the category's near-black glass + neon-green control panel.
- OWN-WORLD: Office-paper ground `#F2F1EB`, ink `#171A1E`, highlighter yellow `#F2E05A`, tally red `#D9342B`, ruled 1px lines; Archivo grotesk + tabular mono for keys/timecodes; dense aligned rows; components are standard web controls dressed in ink borders and marker fills.
- STORY: The user sees the current site, whether videos are found and which video is live (tally dot), presses a key or a big primary button to open the shortcut sheet, and edits settings where every option shows its live effect (HUD preview).
- FIRST VIEWPORT: Popup 348px: ink masthead with brandmark + master switch; status card with domain chip, tally-dot status line and site switch; two actions (primary "快捷键速查" with keycap, secondary "设置"); ruled essential-shortcut card; footer. HUD: 42px ink slate dock bottom-right with tally dot and count badge; list opens above as 228px ink panel with numbered source rows and a marker-yellow swipe on the active row. Options: ink sidebar rail with brand, icon nav and save status; paper content column with marker-highlighted page titles and ruled cards.
- FORM: Replacement visual world; assigned direction candidate 4 of grounded list; seed:e6d3de0872eb40f5
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
