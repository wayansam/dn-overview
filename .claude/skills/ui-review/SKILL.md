---
name: ui-review
description: Benchmark DN Overview's UI/UX against published standards (Lighthouse, WCAG 2.2 AA via axe-core, Nielsen's 10 heuristics) and write a scorecard with an above/at/below-standard verdict. Use when asked to review, audit or benchmark the app's design, UX, accessibility or mobile layout, for the whole app or named screens.
argument-hint: "[screen names, e.g. \"Compare Equipment, Todo\"] (default: the core set)"
---

# UI/UX review

Score the app against the rubric in `references/rubric.md`, using the real app in a browser through the Playwright MCP tools (`mcp__playwright__*`). Read the rubric before starting.

If the Playwright tools aren't available, stop and tell the user: the server is configured in `.mcp.json` at the repo root, and Claude Code must be restarted (and the server approved) after it's added. Don't fall back to reviewing from source code alone, since the benchmark depends on what users actually see.

## Scope

Review the screens the user named. If none were named, review this core set, which covers every screen pattern in the app:

- Main: General, Character, Task, Todo, Compare Equipment
- One calculator per pattern: Ancient (equipment), Lunar Jade, Skill Jade, Ancients' Goddess (heraldry), Velskud's Dimensional Brooch, Paradox Equipment, Fission Maze (stage), Conversion (misc)
- Setting

Screen names are the sidebar labels, which are the `TAB_KEY` values in `src/constants/Common.constants.tsx`.

## Step 1: Lighthouse

Run `bash .claude/skills/ui-review/scripts/lighthouse.sh`. It builds the app, serves the production build, runs Lighthouse with mobile and desktop settings, and prints scores plus failing audits. It takes a few minutes. It needs Google Chrome; if it's missing, run `npx -y playwright install --with-deps chrome`.

## Step 2: Open the app

1. Start the dev server in the background: `npm start` (http://localhost:3000/dn-overview/, note the base path). Use an existing one if the port already answers.
2. Navigate there with `browser_navigate`.

How this app behaves in a browser:

- **There is no URL routing.** Change screens by clicking the label in the sidebar. Sidebar groups (Main, Stage, Equipment, ...) may need expanding first.
- **Below 768px the sidebar is hidden.** Open it with the sidebar trigger button. It overlays the content and closes when it loses focus.
- **All state is in localStorage**, and `--isolated` gives each MCP session a fresh profile, so Character, Task and Todo start empty. Review the empty state first, then add a little data through the UI (a character, a task, a todo saved from a calculator) and review again. Empty states and filled states are both part of the experience.
- **Dark mode** is the `DARK_MODE_DN` key. To switch: `browser_evaluate` with `() => localStorage.setItem("DARK_MODE_DN", "true")`, then reload. Set it back to `"false"` afterwards.

## Step 3: Review each screen

For each screen in scope, at each viewport (use `browser_resize`):

| Viewport | Size |
|---|---|
| Mobile | 375 × 812 |
| Tablet | 768 × 1024 |
| Desktop | 1440 × 900 |

1. **Screenshot** with `browser_take_screenshot` (full page) and look at it: hierarchy, spacing, alignment, overflow, truncation, cramped tables, readability of numbers.
2. **Use the screen** like a player would: change the main inputs, open selects, save a todo, open the help drawer. Note anything slow, confusing or surprising. Check `browser_console_messages` for errors.
3. **Run axe** once per screen in light theme and once in dark theme (dark theme at desktop size is enough):

   ```js
   async () => {
     if (!window.axe) {
       await new Promise((resolve, reject) => {
         const s = document.createElement("script");
         s.src = "https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js";
         s.onload = resolve;
         s.onerror = reject;
         document.head.appendChild(s);
       });
     }
     const r = await window.axe.run(document, {
       runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
     });
     return r.violations.map((v) => ({
       id: v.id,
       impact: v.impact,
       count: v.nodes.length,
       example: v.nodes[0].target.join(" "),
       help: v.help,
     }));
   }
   ```

4. **Check by eye** the WCAG items axe can't judge (rubric section 2). For reflow, also resize to 320 wide. For keyboard use, press Tab through the screen with `browser_press_key` and check that the focus ring is visible.
5. **Score the heuristics** (rubric section 3). Every finding needs a severity, the screen and viewport, what's wrong, and why it matters for the user.

Don't record the same problem once per screen. If an issue comes from a shared component in `src/components/` (a calculator panel, material table, modal), record it once and list the affected screens.

## Step 4: Write the scorecard

Write `ui-review/<YYYY-MM-DD>.md` (use today's date) with:

1. **Verdict**: above, at or below standard, and which rule in rubric section 4 decided it.
2. **Scorecard table**: Lighthouse mobile and desktop scores, Core Web Vitals, axe violation counts by impact, heuristic finding counts by severity.
3. **Change since last review**: if an earlier report exists in `ui-review/`, compare the scorecard numbers with it and say what improved or got worse.
4. **Findings**, most severe first. For each: severity, heuristic or WCAG criterion, screens and viewports, what's wrong, the user impact, and the likely source file (find it in `src/`). Link screenshots where they help.
5. **What's good**: the strengths worth keeping, briefly.

Save screenshots you reference in `ui-review/raw/<YYYY-MM-DD>/`. Everything in `ui-review/raw/` is gitignored; the scorecard markdown is meant to be committed so reviews can be compared over time.

Finish by giving the user the verdict, the scorecard table, and the top 5 findings, and ask whether they want any fixed. Don't change app code during the review itself.

## Cleanup

Stop the dev server if you started it, and close the browser with `browser_close`.
