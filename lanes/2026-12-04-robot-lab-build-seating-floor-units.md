# Robot Lab Build: pin seating depth, solid floor, palette units

- Owner: Claude Code session (iPad screenshot report).
- Worktree: /Users/christianstrobele/code/local/lite-work
- Base: 1231b64f26e1dd54368e38422060f5ed238aa5f5
- Status: DONE
- Scope: `overlay/scratch-gui/src/lib/bw-sim/editor/{snap,editor-view3d,editor-state,overlap,palette,floor-rest,units}.js`, `view/part-thumbnails.js`, `sim-lab.js`, `part-meta/parts.json` (32002 collar), `sim-lab-pane.jsx`/`sim-lab-palette.jsx` (unit names), tests `bw-sim-pin-seat-depth`, `bw-sim-floor-rest`, `bw-sim-part-units` (+ expectation updates in `bw-sim-editor`, `bw-sim-twinpoint-pin-clearance`).
- Tasks:
  1. Pins seat up to their stop (collar / own body): 3/4 pin, 1/2 pin, axle pin, ball pin, 3L pin with hole go fully in.
  2. The floor is solid: an edit pushing parts below it lifts their island in the same undo step, instead of the floor sinking under a hovering model.
  3. Palette units: linear actuator, pneumatic pump/cylinder, shock absorber, turntables offered as one tile (placed as grouped parts, one undo step); hubs' own batteries not offered separately.
- Negative proofs: pin-seat-depth 4/6 fail on the old snap.js; floor-rest and part-units fail without floor-rest.js / units.js.
