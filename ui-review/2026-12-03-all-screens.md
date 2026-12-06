# UI/UX review: 2026-12-03, all screens

Scope: **all 37 sidebar screens** at 375, 768 and 1440 wide in light theme, plus 1440 in dark theme, a 320-wide reflow check, axe in both themes, and hands-on use (navigation, calculators, Save to Todo, filled Todo/Task/General, help drawer, character add, backup import). Rubric: [.claude/skills/ui-review/references/rubric.md](../.claude/skills/ui-review/references/rubric.md).

Screenshots are in `raw/2026-12-03/`. Per-screen contact sheets (mobile, tablet and desktop side by side) are in `raw/2026-12-03/sheets/`.

## Verdict: below standard

Same result as the core-set review this morning. Two rules in rubric section 4 decide it, and either one alone is enough:

- Lighthouse mobile performance is **20**; "at standard" needs at least 75.
- axe finds **3 critical rules**; "at standard" allows none. The `label` rule alone fails on 28 of 37 screens.

There are **2 severity 3 findings**, which is within the "at standard" limit of 2. (The first version of this report had 3; see the revision note under finding 1.)

## Scorecard

### Lighthouse (production build, start screen)

| | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Mobile | **20** ❌ | 96 ✅ | 100 ✅ | 90 ✅ | **7.4 s** ❌ | **0.507** ❌ | **980 ms** ❌ |
| Desktop | 89 ⚠️ | 96 ✅ | 100 ✅ | 90 ✅ | 1.5 s ✅ | 0.005 ✅ | 120 ms ✅ |

### axe-core, WCAG 2.2 AA

| Rule | Impact | Screens affected (of 37) |
|---|---|---|
| `label` | critical | 28 |
| `aria-allowed-attr` | critical | 4 |
| `button-name` | critical | 3 |
| `color-contrast` | serious | 37 (light theme) |
| `aria-input-field-name` | serious | 8 |
| `aria-progressbar-name` | serious | 1 |
| `listitem` | serious | 1 |
| `target-size` | serious | 1 |

Unique rules: **3 critical, 5 serious**, 0 moderate or minor. Only 5 screens have no critical violation: General, ID, Task, Erosion Jade and Paradox Shop.

### Heuristic findings

| Severity | Count |
|---|---|
| 4 (catastrophe) | 0 |
| 3 (major) | 2 |
| 2 (minor) | 11 |
| 1 (cosmetic) | 7 |

## Change since last review

Compared with [2026-12-03.md](2026-12-03.md) (core set of 14 screens, same code):

| | Core set | All screens | Why |
|---|---|---|---|
| Lighthouse | same | same | Same build. Lighthouse only measures the start screen. |
| axe rules | 3 critical, 5 serious | 3 critical, 5 serious | No new rule types. `label` now shows on 28 screens (was 11 of 14). `button-name` also fails on Kilos and Gold Dragon's Jade, not only Setting. |
| Severity 3 | 3 | 2 | Finding 1 (rows must be ticked) was moved down to severity 2 after review; see its revision note. The other two are the same problems, now covering more screens. |
| Severity 2 | 4 | 11 | **Not a regression.** Finding 1 moved here, finding 20 is new, and the rest come from the screens the core set skipped. 4 of them only show up when screens are compared with each other. |
| Severity 1 | 4 | 7 | As above. |

Reviewing only one calculator per pattern hid real differences. Those differences are now findings 4 to 8.

## How the calculators differ

The 26 calculator screens use four interaction patterns. Most of the serious problems belong to pattern A.

| Pattern | Screens | Results on first load | Save to Todo on first load | Mobile |
|---|---|---|---|---|
| **A. Row table + From/To, tick rows** | Ancient, Kilos, Named EOD, Bone Dragon, Iona Accessories, Rubinart Accessories, Spun Gold, Gold Dragon, Gold Dragon's Jade, Lunar Jade (Craft), Paradox Equipment, Conversion | ❌ empty or all 0 | ❌ disabled | ❌ settings and results below the table; From/To columns cut off |
| **B. Level slider** | Skill Jade, Erosion Jade, Deeply Rooted Variant Jade (Unique), Ancients' Goddess, Golden Enhancement, Black Dragon's, Eternal, Paradox | ✅ | ✅ enabled | ✅ |
| **C. From/To selects, no table** | Velskud's, Otherworldly Nerwin, Terramai, Paradox Skill Dragon Jade, Deeply Rooted Variant Jade (Legend/Ancient) | ✅ | ✅ enabled | ✅ |
| **D. Enhance/Grow list builder** | Collapse Jade, Lunar Jade (Enhance), Bestie | ❌ shows warnings | ❌ disabled | ✅ but long |

Patterns B and C are the benchmark: the screen shows a useful answer before the player touches anything. Erosion Jade is the cleanest example.

## Findings

### Severity 3: major

**2. On mobile, the sidebar stays open after choosing a screen.**
Heuristic 3 (user control and freedom). Every screen at 375.
After tapping a screen name, the sidebar keeps covering the new screen until the player taps elsewhere.
Source: `goToTab` in [src/screen/SideBar.tsx](../src/screen/SideBar.tsx) never collapses the sidebar on small screens.
Screenshot: [raw/2026-12-03/flow-mobile-after-nav.png](raw/2026-12-03/flow-mobile-after-nav.png)

**3. On mobile, pattern A puts the controls and results far below a table that is cut off.**
Heuristics 1 and 8. All 12 pattern A screens at 375; Kilos and Spun Gold at 768 too.
The Settings block (the From/To that controls the table) comes after the whole table, at about 530 to 1,210px down. The Material List comes later still (Ancient about 1,200px, Lunar Jade about 1,140px). The table is wider than the screen, so its **To** column is hidden on 10 screens, and both **From and To** are hidden on Kilos and Spun Gold. Kilos and Spun Gold also hide To at 768.
Source: the calculator layout in each pattern A screen and [src/components/EquipmentTable.tsx](../src/components/EquipmentTable.tsx).
Screenshots: [sheets/ancient.png](raw/2026-12-03/sheets/ancient.png), [sheets/kilos.png](raw/2026-12-03/sheets/kilos.png), [sheets/conversion.png](raw/2026-12-03/sheets/conversion.png)

### Accessibility (axe and checks by eye)

**A1. Form controls have no accessible name.** WCAG 4.1.2 / 1.3.1, critical. 28 screens.
- `label`: row checkboxes and selects on every pattern A screen, selects on stage, brooch and Compare screens, and number inputs on Ancients' Goddess.
- `button-name`: the Craft and Evo switches in each row on **Kilos** (10) and **Gold Dragon's Jade** (5), and the three switches on **Setting**.
- `aria-input-field-name`: slider handles on all 8 pattern B screens.
- `aria-progressbar-name`: the "My Progress" bar on Ancients' Goddess.

**A2. Contrast.** WCAG 1.4.3, serious. All 37 screens.
White text on the default `#1677ff` primary colour is 4.1:1, which fails on every screen with a primary button. **Spun Gold** also shows its From/To values in red, adding 16 more failures. In dark theme, link text (3.55:1) and placeholder or empty-state text (2.24:1) fail on General, Character, Task and Setting.
Source: theme `token` in [src/screen/MainPage.tsx](../src/screen/MainPage.tsx).

**A3. Invalid ARIA attributes.** Critical. The status filter on Todo (`aria-selected` on a `Segmented`), plus Lunar Jade, Collapse Jade and Bestie (`aria-required` on the Type selector in the Enhance/Grow builder).

**A4. The mobile menu button has no name or role.** WCAG 4.1.2, found by checking by eye. It's the only way to navigate on a phone. Source: [src/screen/SideBar.tsx](../src/screen/SideBar.tsx).

**A5. Smaller items:** in Setting, `listitem` and `target-size` (the release search box is 22px tall).

### Severity 2: minor

**1. Pattern A calculators show nothing until rows are ticked, and the screen doesn't say so.**
Heuristics 1 (visibility of system status) and 6 (recognition rather than recall). All 12 pattern A screens, at every size.
On first load, the Material List shows all zeros (Ancient, Kilos, Named EOD) or "No data" (the other 9), and Save to Todo is disabled. Nothing on the screen says the row checkboxes are required. The cost falls on first visits, for example a player arriving from a community link who leaves before finding the help.
Source: [src/components/EquipmentTable.tsx](../src/components/EquipmentTable.tsx) (`rowSelection`).
Fix ideas: select all rows by default, as pattern B effectively does, or replace the zeros with "Tick the equipment you want to calculate".
*Revision: first rated severity 3. Moved to 2 because the cost is mostly limited to a player's first visit (regular users learn the pattern once), the checkbox column with "select all" is a familiar table control, nothing breaks or is lost, and the help drawer explains it: "To use the calculator, please select the equipment you want to…" ([src/screen/content/drawerHelp/equipmentHelp.tsx:18](../src/screen/content/drawerHelp/equipmentHelp.tsx#L18)). The original rating didn't account for the help text.*

**20. Lunar Jade defaults to a quantity that calculates nothing.**
Heuristic 1. Lunar Jade (Craft).
The quantity preset defaults to "Min", which is 0 jades per slot. Even a player who knows to tick rows still sees nothing until they also change the quantity.
Source: [src/screen/content/jade/LunarJadeCalculatorContent.tsx](../src/screen/content/jade/LunarJadeCalculatorContent.tsx) and [src/data/jade/lunarCalculatorData.tsx](../src/data/jade/lunarCalculatorData.tsx).
Fix: start on the "Mid" preset (1 per slot, 2 for the ring).
*Revision: this finding first also covered **Spun Gold** and **Gold Dragon's Jade**, which default to +0 → +0. That's intentional: both have a Craft option, and a player may only want to craft the item without enhancing it, which +0 → +0 with Craft turned on does. They're no longer counted as a problem.*

**4. Calculators that do the same job are laid out and labelled differently.** Heuristic 4 (consistency and standards).
A player moving between screens has to re-learn each one:

| What differs | Examples |
|---|---|
| Section names | "Stats / Mats / Calculate" (most screens), "Stats - Iona / Mats - Iona / Calculate - Iona" (Named EOD, Iona, Rubinart, Deeply Rooted), "Armor Craft Reference / Calculate" (Ancient, Kilos), "Craft Reference / Craft" (Lunar), "Erosion Conqueror Craft Table / Calculator" (Erosion), "Ancients' Goddess Heraldry Required Item Table" (wraps to two lines on mobile), "Resource / Grow" (Bestie) |
| Result panel names | "Material List" everywhere except "Growth Material List" (Bestie); "Status Increase" everywhere except "Enhancement Status Increase" (Collapse) |
| Result panel order | Black Dragon's: Materials, Status Increase, Trading House. Eternal: Materials, Trading House, Status Increase. Bone Dragon, Spun Gold, Gold Dragon: Trading House sits under the input table, separate from the other results. |
| Input control | Slider (pattern B), selects (C), a row table (A). **Deeply Rooted Variant Jade uses a slider for one grade and selects for the other on the same screen.** |
| Level formats | "+0", "0" (Iona, Ancient), "Tier 1 +0" (Kilos), "Normal +0" (Paradox Equipment), "lv.10" (Eternal, Ancients' Goddess), "Lv.4" (Golden Enhancement), "Magic Lv.1" (brooches) |
| Per-row options | Switches for Craft (Kilos, Gold Dragon's Jade) but plain "No" text for Craft (Spun Gold) |
| Empty results | Rows of 0 (Ancient, Kilos, Named EOD, Bestie) vs a "No data" illustration (9 others) |

Fix idea: one shared calculator layout, with inputs on the left or top and results in a fixed order (Material List, Status Increase, Trading House, Extra Info). Use one level format and one set of section names.

**5. List-builder calculators show warnings before the player has done anything.** Heuristics 5 and 9. Collapse Jade, Lunar Jade (Enhance), Bestie.
They open with a yellow "Some of the item you input is not valid" and an orange "Nothing to calculate in Enhance 1" / "Grow 1". It reads as if the player made a mistake. Show guidance ("Pick a type, then add an enhancement") until there's an actual input.

**6. Empty boxes and placeholders with no explanation.** Heuristic 8.
- **Status Charts** is a large empty frame on Iona Accessories, Rubinart Accessories and Conversion at every size, about 700px tall on mobile.
- **Extra Info** and **Status Increase** appear as empty bordered boxes before any input on 12 screens (pattern A plus Collapse and Bestie).
- **Velskud's, Nerwin and Terramai** show a "Dragon Jade Skill ATK" box reading "From - / To -".

**7. Ancient lists "Ring 1" twice.** Heuristic 2 (match with the real world). The second ring row is labelled Ring 1 instead of Ring 2, so players can't tell which ring a row means. Iona, Rubinart, Paradox Equipment and Conversion label both rings correctly.
Source: [src/data/equipment/AncientCalculatorData.tsx:87](../src/data/equipment/AncientCalculatorData.tsx#L87) (`EQUIPMENT.RING1` should be `RING2`).

**8. Reference tables hide or break data on mobile.** Heuristic 8.
- **Night Shadow Training Ground** hides its Gold, Hero Coins and Shiny Hero Coin columns at 375.
- **Fission Maze** cuts off Concentrated Erosion Fragment, and breaks gold values onto four lines ("3,06 / 4g / 00s / 00c"). Both stage screens break "Ascension" mid-word.
- **Compare Equipment** cuts off its Difference column at 375.
- **Task** cuts off the Nightmare column at 768.
Screenshots: [sheets/night-shadow-training-ground.png](raw/2026-12-03/sheets/night-shadow-training-ground.png), [sheets/fission-maze.png](raw/2026-12-03/sheets/fission-maze.png)

**9. The Trading House formula is cryptic.** Heuristic 2. Bone Dragon, Spun Gold, Gold Dragon, Skill Jade, Lunar Jade, Collapse Jade, Gold Dragon's Jade, Black Dragon's and Eternal show `( 550 - [0] ⓘ )x [Gold 0] = 0`. Ancients' Goddess has its own version ("Buy in TH: Blueprint: [0] x [Gold 0] = 0").
Source: [src/components/TradingHouseCalc.tsx](../src/components/TradingHouseCalc.tsx).

**10. A "Don't miss out, reload this page" popup appears on every visit.** Heuristic 8. All screens. Source: [src/screen/content/MainContent.tsx:265](../src/screen/content/MainContent.tsx#L265).

**11. The sidebar is a flat list of 37 items with no search or collapsible groups.** Heuristic 7. Source: [src/screen/SideBar.tsx](../src/screen/SideBar.tsx).

**12. Mobile load is slow and the layout jumps** (7.4 s LCP, CLS 0.507). All screens and `@ant-design/charts` are in the first bundle. Source: [src/screen/content/MainContent.tsx](../src/screen/content/MainContent.tsx).

### Severity 1: cosmetic

**13. An empty dark strip sits between the sidebar and the content** at 768 and wider. Source: `maxWidth: 200` in [src/screen/SideBar.tsx](../src/screen/SideBar.tsx).

**14. Typos.** "Spesific Type" on Ancient, Bone Dragon, Spun Gold, Gold Dragon, Lunar Jade, Paradox Equipment and Conversion ([src/components/TypeFilterToggle.tsx:23](../src/components/TypeFilterToggle.tsx#L23)). "Total Gold need" on every Trading House screen ([src/components/TradingHouseCalc.tsx:210](../src/components/TradingHouseCalc.tsx#L210)).

**15. Jargon and unexplained cues.** Ancients' Goddess uses "AB", "ABF" and "TH" without explaining them. Velskud's shows "ATT(%)", which is the short form for Attribute but reads like Attack, next to Nerwin's "ATK(%)" ([src/utils/common.util.tsx:1031](../src/utils/common.util.tsx#L1031)). Skill Jade colours +11 to +15 orange with no legend.

**16. Cramped or truncated controls.** The Jade select on Paradox Skill Dragon Jade truncates to "Dreamy / Blood Moon / Ver…" at every size. Paradox's 16 slider stops are squeezed into about 130px on desktop. The progress label on Ancients' Goddess is clipped ("0!" instead of "0%"). At 320px, a Conversion section title overflows by 2px.

**17. The round help button covers content on mobile.** It sits over table cells and empty-state text, for example on the Ancient rows and in Task's Weekly Rewards.

**18. Desktop leaves most of the width unused.** Most calculators fit into the left half of a 1440 screen, leaving a large empty area beside and below (for example Named EOD, the brooches, Paradox Skill Dragon Jade).

**19. Small polish.** The footer says ©2023. ID's empty table says "No data" while General's says "No ID yet, add one in the ID screen". General and Setting only get the generic help text. Setting's custom-image URL shows a required asterisk while the feature is off.

## What's good

- **Pattern B and C calculators** (14 screens) show a useful answer straight away, have Save to Todo ready, and work well on mobile. Erosion Jade, Golden Enhancement and Paradox are clear and compact.
- **The Save to Todo flow is excellent.** The title is pre-filled ("+0 → +10"), the dialog says what will be saved, there's a confirmation message, and the Todo card on mobile is clean, with an "Items needed" total across todos.
- **Compare Equipment** formats numbers clearly and shows differences with a sign and a percentage, not colour alone.
- **Helpful empty states** on Todo, Task and General, which explain the next step. ID even notices characters without an ID.
- **Safe destructive actions** (confirmation everywhere), a warning on unsaved changes, clear backup import errors, and inline validation in the character form.
- **No page-level horizontal scroll at 320px** on any of the 37 screens (one section title overflows by 2px). Focus rings are visible.
- **Dark theme is consistent** across all 37 screens; the only problems are the contrast items in A2.

## Coverage

✓ = checked. The numbers are the findings that apply to the screen. Findings 2, 10, 11, 12, 13, 17, A2 and A4 apply to every screen and aren't repeated in the table.

| Screen | Mobile | Tablet | Desktop | Dark | axe (light / dark) | 320 | Findings |
|---|---|---|---|---|---|---|---|
| General | ✓ | ✓¹ | ✓¹ | ✓ | ✓ / ✓ | ✓ | 19 |
| ID | ✓ | ✓¹ | ✓¹ | ✓ | ✓ / ✓ | ✓ | 19 |
| Character | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | A1 |
| Task | ✓ | ✓¹ | ✓¹ | ✓ | ✓ / ✓ | ✓ | 8 |
| Todo | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | A3 |
| Compare Equipment | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 8, A1 |
| Fission Maze | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 8, A1 |
| Night Shadow Training Ground | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 8, A1 |
| Ark of Transcendence | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | A1 |
| Ancient | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 7, 14, A1 |
| Kilos | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, A1 |
| Named EOD | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 18, A1 |
| Bone Dragon | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 9, 14, A1 |
| Iona Accessories | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, A1 |
| Rubinart Accessories | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, A1 |
| Spun Gold | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 9, 14, A1 |
| Gold Dragon | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 9, 14, A1 |
| Lunar Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 5, 6, 9, 14, 20, A1, A3 |
| Skill Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 9, 15, A1 |
| Erosion Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, A1 |
| Collapse Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, 5, 6, 9, A3 |
| Deeply Rooted Variant Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, A1 |
| Gold Dragon's Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 9, A1 |
| Ancients' Goddess | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, 9, 15, 16, A1 |
| Golden Enhancement | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, A1 |
| Black Dragon's | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, 9, A1 |
| Eternal | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, 9, A1 |
| Paradox | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 16, A1 |
| Velskud's Dimensional Brooch | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 6, 15, 18, A1 |
| Otherworldly Nerwin Brooch | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓² | 6, 18, A1 |
| Terramai Brooch of Faith | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 6, 18, A1 |
| Paradox Equipment | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 14, A1 |
| Paradox Skill Dragon Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 16, 18, A1 |
| Paradox Shop | ✓ | ✓¹ | ✓¹ | ✓ | ✓ / ✓ | ✓ | none |
| Conversion | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 1, 3, 4, 6, 14, 16, A1 |
| Bestie | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 4, 5, 6, A3 |
| Setting | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | ✓ | 19, A1, A5 |

¹ The full-height screenshot method squeezes the sidebar on these screens. I re-checked them with normal viewport screenshots (`real-*.png`, `flow-paradox-shop-*.png`, and General in the core-set review); the real layout is fine.
² The browser tab crashed during the first run. The screen was re-run on its own and completed.

## Notes on this review

- Lighthouse is from this morning's run on the same code, since no app files have changed. It only measures the start screen.
- The per-screen checks ran on the dev server (`npm start`).
- The browser tab crashed twice during batch runs. Both screens were re-run on their own and completed.
- No real users were tested. A SUS survey with 5+ players would complete the benchmark.
