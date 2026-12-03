# UI/UX benchmark rubric

The review scores the app against published standards so results can be compared between reviews. Use the thresholds below exactly; don't adjust them per review.

## 1. Lighthouse (automated, from `scripts/lighthouse.sh`)

| Category | Good | Needs work | Poor |
|---|---|---|---|
| Performance, Accessibility, Best practices, SEO | ≥ 90 | 50–89 | < 50 |

Core Web Vitals (Google's "good" thresholds):

| Metric | Good | Poor |
|---|---|---|
| LCP (Largest Contentful Paint) | ≤ 2.5 s | > 4.0 s |
| CLS (Cumulative Layout Shift) | ≤ 0.1 | > 0.25 |
| INP (Interaction to Next Paint) | ≤ 200 ms | > 500 ms |

Lighthouse can't measure INP without a real user, so use TBT as the lab stand-in: ≤ 200 ms is good, > 600 ms is poor.

Lighthouse only sees the start screen. The per-screen checks below cover the rest.

## 2. WCAG 2.2 level AA (axe-core, per screen)

Run axe on every screen reviewed, in both light and dark theme. Report each violation with its axe rule id, impact (critical / serious / moderate / minor), the number of elements, and one example selector.

Things axe can't judge, which you check by eye from screenshots and the accessibility snapshot:

- **Contrast of text on images or gradients**: ≥ 4.5:1 for normal text, ≥ 3:1 for text ≥ 18.66px bold or ≥ 24px.
- **Non-text contrast** (1.4.11): input borders, focus rings, icons that carry meaning ≥ 3:1.
- **Reflow** (1.4.10): no horizontal page scroll at 320px wide, except data tables, which may scroll inside their own container.
- **Target size** (2.5.8): interactive targets ≥ 24×24px, or with enough spacing. Note anything under 44×44px on mobile as a minor issue (Apple and Google's recommended size).
- **Focus visible and not obscured** (2.4.7, 2.4.11): tabbing through the screen shows where focus is, and the fixed sidebar never covers the focused element.
- **Information not by colour alone** (1.4.1): for example, gains and losses in Compare Equipment need more than red and green.

## 3. Nielsen's 10 usability heuristics

For each screen, check each heuristic and record findings. Give each finding a severity:

| Severity | Meaning |
|---|---|
| 0 | Not a problem |
| 1 | Cosmetic: fix if there's time |
| 2 | Minor: low priority |
| 3 | Major: important to fix |
| 4 | Catastrophe: blocks users or loses their data; fix before release |

What each heuristic means for this app:

1. **Visibility of system status**: does the user know what was saved, which character or todo is loaded, and when the weekly reset happens?
2. **Match with the real world**: game terms, item names and material names match Dragon Nest SEA as players know them. Numbers are formatted readably (gold, thousands separators).
3. **User control and freedom**: users can reset a calculator, undo a delete, and leave a modal without losing work.
4. **Consistency and standards**: calculator screens share the same layout, From/To controls, totals position, button order and wording.
5. **Error prevention**: invalid ranges (To below From) are impossible or explained. Destructive actions (delete character, import backup) ask first.
6. **Recognition rather than recall**: the selected tab is highlighted. Item and material images or labels mean users don't have to remember codes.
7. **Flexibility and efficiency**: frequent tasks are quick, for example search in long selects, Keep Screen, and save as todo.
8. **Aesthetic and minimalist design**: clear hierarchy and the totals stand out. No crowding, cramped tables or overflow at mobile width.
9. **Error recovery**: a bad backup import or corrupt saved data gets a clear message and a way out.
10. **Help and documentation**: the help drawer exists for the screen, is accurate, and is easy to find.

## 4. Overall verdict

| Verdict | Rule |
|---|---|
| **Above standard** | All Lighthouse categories ≥ 90, no serious or critical axe violations, no heuristic finding at severity ≥ 3 |
| **At standard** | All Lighthouse categories ≥ 75, no critical axe violations, no severity 4 findings, at most 2 severity 3 findings |
| **Below standard** | Anything else |

State which rule decided the verdict, so the reader can see what to fix to move up a level.
