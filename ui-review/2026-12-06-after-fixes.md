# UI/UX review: 2026-12-06 (after fixes)

Scope: all 37 sidebar screens at 375, 768 and 1440 wide in light theme, plus 1440 in dark theme, axe in both themes, and spot checks at 320, 390 and 414 wide. Hands-on: ticking rows on the row-table calculators, the three chart screens, mobile navigation and the What's new popup. Rubric: [.claude/skills/ui-review/references/rubric.md](../.claude/skills/ui-review/references/rubric.md).

This review measures the work since [2026-12-06.md](2026-12-06.md):
- Step 3 (mobile performance): lazy screens and charts, and a first render that is already right for phones.
- Analytics now only load in production.
- UX findings 1, 3, 5, 6, 8, 10 and 13.

Screenshots are in `raw/2026-12-06-after-fixes/`. Per-screen contact sheets are in `raw/2026-12-06-after-fixes/sheets/`.

## Verdict: below standard

One rule in rubric section 4 decides it:

- **Lighthouse mobile performance is 59**; "at standard" needs every category to be at least 75.

Everything else now meets "at standard":

- **Heuristics: met.** There are no findings at severity 3 or 4.
- **axe: met.** All 37 screens are clean in both themes. The only remaining rule is antd's own `aria-required` markup in the Character and Task add dialogs (A6), which was accepted as a known antd issue.

Mobile performance is the only thing between this and "at standard".

## Scorecard

### Lighthouse (production build, start screen, analytics excluded)

| | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Mobile | **59** ❌ | **100** ✅ | 100 ✅ | 90 ✅ | 4.8 s ⚠️ | **0.019** ✅ | 490 ms ⚠️ |
| Desktop | **96** ✅ | **100** ✅ | 100 ✅ | 90 ✅ | 1.1 s ✅ | 0.005 ✅ | 0 ms ✅ |

### axe-core, WCAG 2.2 AA

| State | Critical | Serious |
|---|---|---|
| All 37 screens on load, light and dark | 0 | 0 |
| Character and Task add dialogs | 1 (`aria-allowed-attr`, A6, accepted) | 0 |

### Heuristic findings

| Severity | Count |
|---|---|
| 4 (catastrophe) | 0 |
| 3 (major) | 0 |
| 2 (minor) | 7 |
| 1 (cosmetic) | 5 |

## Change since last review

Compared with [2026-12-06.md](2026-12-06.md):

| | Before | Now | |
|---|---|---|---|
| Lighthouse performance (mobile / desktop) | 17 / 88 | **59 / 96** | ✅ improved a lot; mobile is still under 75 |
| Mobile LCP / CLS / TBT | 7.8 s / 0.512 / 860 ms | **4.8 s / 0.019 / 490 ms** | ✅ CLS fixed; LCP and TBT roughly halved |
| Desktop LCP / TBT | 1.5 s / 110 ms | 1.1 s / 0 ms | ✅ improved |
| Lighthouse accessibility | 100 / 100 | 100 / 100 | ➖ held |
| axe rules on screens | 0, 0 | 0, 0 | ➖ held |
| axe rules in dialogs and errors | 1 critical, 1 serious | 1 critical (accepted) | ✅ A7 fixed |
| Heuristics (sev 3 / 2 / 1) | 1 / 9 / 6 | **0 / 7 / 5** | ✅ the only major finding is gone |

The heuristic count includes one new finding (21, Setting overflow on phones), which was found in this review.

## Findings

Numbers match earlier reports, so findings can be tracked between reviews.

### Fixed since last review

- **3.** Row-table calculators on phones now show Settings first (143 to 221px down instead of 545 to 1,098px), then a compact table that fits at 375, then the materials.
- **1.** A "Tick the equipment you want to calculate" hint shows until a row is ticked, on all 12 row-table calculators.
- **5.** The list-builder calculators (Collapse Jade, Lunar Jade Enhance, Bestie) open with a prompt instead of warnings.
- **6.** Status Charts shows "Tick equipment to see its stat chart". Empty result boxes say "Nothing to show yet". The brooches hide Skill ATK until the range reaches it.
- **8 (phone part).** Fission Maze, Night Shadow Training Ground and Compare Equipment scroll sideways with the first column pinned.
- **10.** The "reload this page" popup is replaced by a "What's new" popup, which only appears once per release for returning visitors.
- **13.** The dark strip beside the sidebar is gone.
- **A7.** Form error contrast (fixed in the previous review's follow-up).

### Severity 2: minor

**12. Mobile load is still slower than the benchmark.** All screens. Performance 59, LCP 4.8 s and TBT 490 ms on Lighthouse's mid-range phone profile. Layout shift is fixed (CLS 0.019). What remains is mostly antd's runtime CSS-in-JS and the main bundle's JavaScript on a throttled CPU. Build-time style extraction was tried and didn't help. This is the finding that decides the verdict. Source: [src/screen/MainPage.tsx](../src/screen/MainPage.tsx), [vite.config.ts](../vite.config.ts).

**21 (new). Setting overflows sideways on phones.** WCAG 1.4.10 (reflow). Setting at 375, 390 and 414 wide: the page scrolls sideways by 15 to 21px. The Submit/Reset row uses `wrapperCol: { offset: 8, span: 16 }`, which keeps its one-third offset after the labels stack on phones. The bug is older than this round; the smaller phone padding (12px) made it visible. Fix: a responsive `wrapperCol`, such as `{ xs: { span: 24, offset: 0 }, sm: { span: 16, offset: 8 } }`. Source: [src/screen/content/utility/SettingContent.tsx](../src/screen/content/utility/SettingContent.tsx).

**3b. Tablet (768) still uses the desktop arrangement on row-table calculators.** Heuristic 8. The phone layout starts below 768, so at exactly 768:
- Settings sit below the table.
- Kilos and Spun Gold cut off the To column.

The other 10 row-table screens fit at 768. Source: `PHONE_QUERY` in [src/hooks/useMediaQuery.tsx](../src/hooks/useMediaQuery.tsx), and the layouts in [src/components/EquipmentCalculatorPanel.tsx](../src/components/EquipmentCalculatorPanel.tsx).

**8b. Reference tables at tablet width.** At 768:
- Fission Maze and Night Shadow Training Ground still wrap words and gold values onto several lines.
- Task's Nightmare column is partly off-screen. It can be scrolled, but nothing shows that.

**4. Calculators that do the same job are laid out and labelled differently.** Unchanged:
- Section names differ.
- Result panels come in different orders.
- Level formats vary: "+0", "0", "Tier 1 +0", "lv.10", "Lv.4".
- Some screens use a slider and others use selects. Deeply Rooted Variant Jade mixes both.

**9. The Trading House formula is cryptic.** `( 550 - [0] ⓘ )x [Gold 0] = 0` on 10 screens. Source: [src/components/TradingHouseCalc.tsx](../src/components/TradingHouseCalc.tsx).

**11. The sidebar is a flat list of 37 items with no search or collapsible groups.** Source: [src/screen/SideBar.tsx](../src/screen/SideBar.tsx).

### Severity 1: cosmetic

**15.** Jargon and unexplained cues:
- Ancients' Goddess uses "AB", "ABF" and "TH" unexplained.
- Velskud's says "ATT(%)" where Nerwin says "ATK(%)".
- Skill Jade's +11 to +15 marks have no legend.

**16.** Cramped or truncated controls:
- The Paradox Skill Dragon Jade select reads "Dreamy / Blood Moon / Ver…".
- Paradox squeezes 16 slider stops together.
- The Ancients' Goddess progress label is clipped.

**17.** The round help button covers content on mobile. It's still visible over the Ancients' Goddess and Black Dragon's material lists at 375.

**18.** Desktop leaves most of the width unused on small calculators: Named EOD, the brooches, Paradox Skill Dragon Jade and Paradox Shop.

**19.** Small polish:
- The footer says ©2023.
- ID's empty table says "No data".
- General and Setting only get generic help.
- Setting's custom-image URL field shows a required asterisk while the feature is off.

### Update after this review

Fixed, and re-checked in the browser (no sideways overflow, axe clean on the changed screens):

- **21.** The Setting buttons drop the label offset on phones. There is no overflow at 375 or 414.
- **3b.** Calculators now use the stacked layout (Settings, then table, then materials) below 1280px, not just below 768px. The side-by-side layout only fits from about 1280. Settings are now near the top at 768, 1024 and 1200 on Ancient, Kilos, Spun Gold, Bone Dragon, Lunar Jade and Conversion. Kilos still wraps Settings under its (short) table between 1280 and 1365, but they remain visible without scrolling. Source: `NARROW_QUERY` in [src/hooks/useMediaQuery.tsx](../src/hooks/useMediaQuery.tsx).
- **8b.** Fission Maze, Night Shadow Training Ground and Compare Equipment also use the scrolling table with a pinned first column below 1280. Task's Weekly [Character] table pins Character on the left and Action on the right, so overflow shows a scroll shadow.
- **9.** Each Trading House item now reads "Black Dragon Memories · Need 550", then **Have** and **Price each** fields with captions, then "Buy 500 = 60,000 gold" with a copy button for the amount. Source: [src/components/TradingHouseCalc.tsx](../src/components/TradingHouseCalc.tsx).
- **Dev note.** `optimizeDeps.include: ["@ant-design/charts"]` is added to [vite.config.ts](../vite.config.ts).

Not changed: **12** (mobile performance). It needs a dedicated round, and the user had paused performance work.

### Second follow-up

- **4.** Dropped. Each calculator follows its in-game item's naming and layout on purpose (the owner's decision).
- **15.**
  - Ancients' Goddess spells out Blueprints, Fragments and Trading House.
  - Velskud's stat reads "Attribute ATK(%)", the game's own name, as Eternal already did. It's a different stat from Nerwin's ATK(%), so the earlier suggestion to match Nerwin was wrong.
  - Eternal's phone view says "ATK" where it said "ATT" for Attack.
  - Skill Jade has a "+11 to +15 might fail" legend under the slider.
- **16.**
  - The Paradox Skill Dragon Jade select is wider, and its list shows full names.
  - Range sliders get at least 26px per step, so Paradox's 16 stops have room.
  - The Ancients' Goddess progress percentage is no longer clipped.
- **11.** The sidebar has a "Search screens" box. It matches screen or group names, Enter opens the first match, and "No screen matches" shows when nothing does.
- **17.** Help moved from the floating button into the header beside the screen title: labelled on desktop, icon-only on phones. On phones the menu button now sits in the header row, left of a smaller title, so long titles can't run into it.
- **18.** Select-based calculators (the three brooches, Paradox Skill Dragon Jade, Deeply Rooted) put Settings beside the Material List from 1280px.
- **19.**
  - The footer reads "©2023–<current year>" and has less padding on phones.
  - ID's empty table says "No ID yet, use Add to create one".
  - Setting's URL field is only required while custom images are on.
  - General and Setting have their own help. A test checks that every sidebar tab has help.
- **New, found while checking:** patch-note links in the help drawer were 3.37:1 in dark theme on the grey panels, and only colour set them apart from the text. They're now underlined antd links, and dark-theme links use #69b1ff (5.8:1). axe is clean on screens and the open drawer in both themes.

### Developer note (not scored)

On a freshly started dev server, the first visit to a chart screen can show the error boundary while Vite optimises `@ant-design/charts` ("504 Outdated Optimize Dep"). Reloading fixes it, and production isn't affected. Adding `optimizeDeps: { include: ["@ant-design/charts"] }` to [vite.config.ts](../vite.config.ts) would avoid it.

## What's good

- **Phones now get a usable calculator layout**: Settings first, a table that fits, then results, on every row-table screen.
- **Empty states explain themselves** across all calculators. Nothing opens with a warning or an unexplained blank box.
- **Layout shift is solved** (CLS 0.512 → 0.019), and desktop performance is 96.
- **Accessibility holds at 100**, with all 37 screens clean in both themes after this round of layout changes.
- **The What's new popup** replaces an alert that appeared on every visit with one that appears once per release.
- **A lazy screen that fails to load** (after a deploy) offers a reload instead of a blank screen.
- Strengths from earlier reviews still hold:
  - Compare Equipment.
  - The Save to Todo flow.
  - Safe destructive actions.
  - Clear import errors.
  - Slider calculators that show results immediately.

## Coverage

✓ = checked. Findings 11, 12 and 17 apply to every screen and aren't repeated.

| Screen | Mobile | Tablet | Desktop | Dark | axe (light / dark) | Findings |
|---|---|---|---|---|---|---|
| General | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 19 |
| ID | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 19 |
| Character | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | A6 (dialog) |
| Task | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 8b, A6 (dialog) |
| Todo | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | none |
| Compare Equipment | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | none |
| Fission Maze | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 8b |
| Night Shadow Training Ground | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 8b |
| Ark of Transcendence | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | none |
| Ancient | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4 |
| Kilos | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4 |
| Named EOD | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4, 18 |
| Bone Dragon | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4, 9 |
| Iona Accessories | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4 |
| Rubinart Accessories | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4 |
| Spun Gold | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4, 9 |
| Gold Dragon | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4, 9 |
| Lunar Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4, 9 |
| Skill Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 9, 15 |
| Erosion Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4 |
| Collapse Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4, 9 |
| Deeply Rooted Variant Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4 |
| Gold Dragon's Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4, 9 |
| Ancients' Goddess | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4, 9, 15, 16 |
| Golden Enhancement | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4 |
| Black Dragon's | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4, 9 |
| Eternal | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4, 9 |
| Paradox | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 16 |
| Velskud's Dimensional Brooch | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 15, 18 |
| Otherworldly Nerwin Brooch | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 18 |
| Terramai Brooch of Faith | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 18 |
| Paradox Equipment | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4 |
| Paradox Skill Dragon Jade | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 16, 18 |
| Paradox Shop | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 18 |
| Conversion | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 3b, 4 |
| Bestie | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 4 |
| Setting | ✓ | ✓ | ✓ | ✓ | ✓ / ✓ | 19, 21 |

On some screens the full-height screenshot method squeezes the sidebar. That comes from the screenshot method, not the app; the real layout was checked at normal viewport size.

## Notes on this review

- Lighthouse ran on the production build and only measures the start screen. Analytics don't load on localhost, so the live site will score a little lower.
- The per-screen checks ran on the dev server. axe checks each screen's state on load plus the dialogs; other interactive states weren't scanned.
- No real users were tested. A SUS survey with 5+ players would complete the benchmark.
