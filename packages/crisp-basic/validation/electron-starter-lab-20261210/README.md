# Electron Starter · Driving and learning experiments

[Try the programs](../../examples/electron-starter/README.md) ·
[Inputs](cases.json) · [Display hashes](frames.json) ·
[Earlier 65 trials](../electron-starter-studio-20261210/README.md)

On 10 December 2026 we ran 25 further trials on the English cassette in
ElkJS. We repeated the experiments, then replayed the combined input file.
All **247 display checkpoints** matched, including 17 in the run that reached
board 2. The repository now records 90 trials and 648 checkpoints across
the four reports. Some checkpoints show the same screen or a partial redraw.

These observations concern one tape image and one emulator. The driver
controls the tape and keyboard and records the display. It does not read
guest RAM or inspect listings. Elapsed units below count calls to the
emulator's timer callback. They are neither seconds nor a specification
for a physical machine. No archival media, ROMs or display images are shipped.

## DODGEMS

### Which input changes the route?

The first nine trials start from the same position. Time zero here is the
end of the opening Space key event, including its release delay. Every run
samples the same 14 times from 465 through 1060. It then presses A and
samples three more times. The table gives the visible score at the first
collision, before the new attempt.

| Trial | Held input and interval | Score |
| --- | --- | ---: |
| coast | None | 43 |
| outward | Colon 465–605 | 43 |
| tap | Slash 465–489 | 43 |
| fast | Space 465–605 | 47 |
| down | Slash 465–605 | 73 |
| delay | Slash 535–675 | 73 |
| long | Slash 465–800 | 73 |
| fast-down | Space and slash 465–605 | 84 |
| weave | Slash 465–605, then X 660–800 | 71 |

At 585 the brief tap left the red car on the outer road at 42 points.
Holding slash moved it to the third road from the outside at 40. With
Space held as well it was on the second at 49. A quick tap before the
crossing and a sustained direction through it gave visibly different
results. In the down run the rival was on the outer road at 585. At 730
the magenta car was on the second road in both down and fast-down, while
red was on different roads. These samples do not determine the opponent's
decision rule. After the crash, A in coast led back to board 1 with scores
of 12 and then 35.

### Reaching the second board

Use the last trial, `board-two`. The offsets below start at its **first
checkpoint**, 465 callbacks after the opening key event. Use the exact key
holds in [the final input row](cases.json). No further keys were sent after
the release at +1908.

| Checkpoint | Offset | Observation |
| --- | ---: | --- |
| 2 | +1908 | Score 231, final key release |
| 3–4 | +2088, +2096 | 247, then 248 |
| 5–8 | +2108 to +2118 | Board 1, score 249 |
| 9–10 | +2119 to +2120 | Old drawing clears |
| 11–12 | +2228, +2268 | Dots return, then 2 appears in the centre |
| 13–15 | +2278, +2288, +2328 | Scores 250, 251 and 255 |
| 16–17 | +2478, +2678 | Score 269, then a collision at 284 |

The score continued across the redraw. This run does not establish a
universal point threshold or a board-2 speed change. Our [Circuit Courier
campaign](../../examples/electron-starter/specs/games.md#drive-school-and-campaign)
has its own terrain, scores, braking, queued steering and pursuit policies.
Its tests cover 324 bridge choices and reach board 9 on streets and rings
using both the junction command and individual steps with the rival active.

## MARSLANDER

Each `sixth-burn-*` case repeats the [five-landing approach](../electron-starter-depth-20261210/lander.md).
Only the last Space hold varies, followed by 230 callbacks of coasting.
All seven checkpoints for each of the five cases were repeatable.

| Final hold | Displayed result | Score |
| ---: | --- | ---: |
| 20 | Impact at 35 m/s | 50 |
| 35 | Impact at 30 m/s | 50 |
| 40 | Sixth landing, 195 fuel | 60 |
| 45 | Sixth landing, 195 fuel | 60 |
| 50 | Impact at 30 m/s | 50 |

Five more callbacks helped at 35 and hurt at 45. This comparison is
specific to that approach. In Mars Courier, press L to compare descent,
drift, tilt, credit and fuel over the last twelve contacts.

## GOMOKU and BUGZAP

- In `block-six` and `block-eleven` the human played J10, M10, I10 and
  L10. The replies were K9, K8, K7 and K10. Covering K6 left K11 for the
  winning reply and covering K11 left K6. Both ended 1–0. Y at the
  rematch prompt reached the colour choice. Try E in Fivefold to look
  for an opponent win before committing to a move.
- The four `pulse-width-*` cases waited 20 callbacks, held X for 45 and
  released it for four. At 69 they pressed Space for 0, 1, 5 or 12 callbacks.
  After 40 more callbacks and another 12,000 the final scores were 0, 20,
  20 and 20 respectively. A one-callback pulse was sufficient in this
  position. This does not establish a general score per hit. Our BUGZAP
  log separates earned, missed and interrupted attempts.

## Teaching dialogues

- **KEYBOARD** requested E. A correct E gave 5 seconds individually and
  on average. The other run named W as the mistaken key and highlighted E.
  Space advanced the prompt to R.
- **RIVERGAME** accepted C, B and F with Return after each choice. The
  display traced procedure calls and showed the farmer and a passenger
  in the boat. In our River Lab, L then C predicts danger and L then T
  replays the steps with the remaining distance. Tests compare all 80
  state and puzzle combinations with an independent search.
- **GREETER** received FINE, KIM and HI, followed by SAD and KIM.
  The return visit reused HI. In our program L edits a visitor's mood rules
  and P tests predictions. Closing the session discards the names and
  custom replies. The browser saves only numerical learning records.

## Reproduce the cassette observations

From the repository root, with a separate checkout of dmcoles/elkjs at
`ff123355407f79a91f808e31222dcca5d51ea87f` and your own matching media,
run the following. The [driver](../electron-starter-workflows-20261210/observe.cjs)
verifies the sources, ROMs and tape before starting. Allow roughly 310 MiB
for the temporary 640 × 512 RGBA files.

```sh
dir=validation/electron-starter-lab-20261210
out=$(mktemp -d)
node validation/electron-starter-workflows-20261210/observe.cjs \
  /path/to/elkjs /path/to/Intro_E.uef "$out" "$dir/cases.json"
cmp "$out/frames.json" "$dir/frames.json"
```

Each row contains a trial identifier, a tape position and input steps.
Numbers advance time. Strings type characters. Arrays press simultaneous
keys. Objects specify a timed hold or explicit key-down and key-up events.
An exclamation mark captures the visible frame. The generated filenames
use one-based ordinals within each trial.

## Local checks of the new collection

Linux x64 passed 252 starter source, packaging and logic checks, 129 SDL
checks, 27 launcher checks, eight interpreter tour tests and 27 Chromium
checks. The latter included offline storage, profile isolation, drafts,
touch selection, audio and both languages.

The [compiled suite](../electron-starter-depth-20261210/compiled.mjs)
also ran 36 standalone editions. The [external consumer check](../electron-starter-depth-20261210/brickwright.mjs)
used this branch's runtime and [Brickwright PR #2644](https://github.com/CrispStrobe/brickwright/pull/2644).
All 36 sampled journeys used a 640 × 512 React canvas with content below
row 16 and no unsupported graphics warnings. This measures the embedded
runner and preview. The full IDE has independent runtime pins.

```sh
npm run test:electron-starter
npm run test:electron-starter:sdl
npm run test:electron-starter:launcher
node --test tests/electron-starter-tour-wasm.test.mjs
node validation/electron-starter-depth-20261210/compiled.mjs
CRISP_BASIC_BRICKWRIGHT=/path/to/brickwright CRISP_BASIC_FULL_VDU=1 npm run test:browser
```

Use the [build instructions](../../examples/electron-starter/README.md) and
[external prerequisites](../electron-starter-depth-20261210/README.md)
first. The historical replay is optional and independent of all builds.
