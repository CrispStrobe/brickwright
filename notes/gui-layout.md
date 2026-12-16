# Costume designer and GUI layout — notes

Detail for the `gui-layout` lane. Open tasks with their definition of done are in
[PLAN.md](../PLAN.md); finished work is in [HISTORY.md](../HISTORY.md). The sections below
were moved here verbatim from the old PLAN.md and ROADMAP.md (ROADMAP.md was removed on
2026-12-15); they are context and evidence, and any status they state is as of their own date.

## Task detail (triage of 2026-12-15)

The fuller wording of the tasks that PLAN.md condenses, as extracted from the
sections below when PLAN.md and ROADMAP.md were restructured.

- Owner decides whether restoring the collapsed stage strip should go to the snug `FIT` width instead of the `m` share (725px) in `pane-sizes.js`.
  *Done when:* decision recorded in notes; if FIT chosen, strip restore yields `flex-basis: min-content` verified by `npm run probe:layout -- --report`.

<!-- moved verbatim from ROADMAP.md on 2026-12-15 -->
## 1. Costume designer & GUI layout

### 1.1 Collapsed stage column is a clipped stage, not a strip — RESOLVED (`pane-strip.jsx`)
Collapsing showed 28px of live stage: a fragment of the green flag, a sliced sprite, two orphaned
letters from the sprite panel — the same thing reported as "broken/nonsensical" about the old `xs`
step of the cycling button. The divider changed how that state was reached, not what it looked
like.

`pane-strip.jsx` now covers the collapsed column with a labelled, clickable strip. It covers
rather than replaces: `StageWrapper` stays mounted underneath, because unmounting it would take
scratch-render's canvas with it and make restoring a remount. Verified by probe — the canvas
backing store stays 480px wide throughout, and clicking the strip restores 28px → 725px.

Retired `pane-column.jsx` from the ratchet in the same commit (§4).

### 1.2 Properties rail reserves width globally — NOT REPRODUCIBLE (measured 2026-08-28)
Measured before touching anything, which is the only reason the CSS was not rewritten for nothing.
`npm run probe:layout -- --report`, editor column `min-content`:

| when | min-content |
| --- | --- |
| blocks tab, before the costume tab is ever opened | 250px |
| costume tab, rail **closed** | 776px |
| costume tab, rail **open** | 776px |
| back on the blocks tab | 250px |

Both halves of the original claim are wrong. **The rail costs nothing** — 776px is identical open
and shut, so it is what the paint editor's own controls need, not what the rail reserves. And the
floor **does not persist**: an unselected tab panel is `display: none` (`gui.css` `.tab-panel`),
and a `display: none` subtree contributes no min-content at all. `forceRenderTabPanel` keeps panels
MOUNTED, which is not the same as keeping them LAID OUT — that conflation is where the claim came
from.

So the proposed fixes (overlay the rail, or move sections into a flyout) would have solved nothing.
`.rail` is already `position: absolute`; only `.rail-spacer` is in flow, and it is inside the paint
editor's own 776px either way.

Nothing to do. The numbers are printed by `--report` rather than asserted, because 776px is a
property of today's paint toolbar and a threshold would just freeze it.

### 1.3 Grey band at the robot's feet — RESOLVED (155fc7f + 333fae8)
Was not a viewport bug: paper's view measured 521x606 against a 521x606 element at dpr 1, an exact
match. The two costume SVGs were replaced in place by branding, keeping the cat's rotation centres
(48,50)/(46,53) on 220x260 robot artwork centred at (110,131.5). The art board is positioned on
the rotation centre, so it slid up until its bottom edge crossed the canvas. Same cause also made
`turn 15 degrees` swing the robot around its shoulder and put a sprite at x:0 y:0 off centre.
Guarded by `test/default-costume-centre.test.mjs`.

### 1.4 Draggable pane divider — RESOLVED (77e6789)
Replaced the cycling debug button. A named size is a share that grows into free space; a dragged
size is a number 0..1 rendered with `flex-grow: 0`, because a share also takes a cut of the free
space and the first version moved the boundary 90px for a 220px drag. Double-click is detected
from pointerdown timestamps: the `preventDefault` that stops a drag selecting text also suppresses
`dblclick`, which never fired once in Firefox.

### 1.5 Stage-size buttons now fit the column to the stage — RESOLVED (`FIT` in pane-sizes.js)
The buttons used to step the column between the `s` and `m` shares, which was an estimate of how
much room a stage of that size wants and a poor one. Measured at 1600px: a small stage needs a
258px column and got 630px; a large stage needs 498px and got 725px. "Switch to small stage" is a
request for editor room, and it was handing over 95px of the 372px available.

The column is now `flex-basis: min-content` (the `FIT` size), so it is exactly as wide as the
stage and sprite pane need. `min-content` rather than a pixel table because the stage is 480px
scaled by 1, 0.85 or 0.5, and a table would need keeping in sync with all three. Editor at small
stage: 866px → **1333px**.

Note: restoring from the collapsed strip still goes to the `m` share (725px), not `FIT`. That is
the documented default rather than an oversight, but a one-word change if the snug width is wanted
there too.

---
