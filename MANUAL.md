# SmartCube Gym — User Manual

SmartCube Gym trains the **intuitive fundamentals** shared by Petrus, ZZ, Roux,
LEOR and APB: **edge orientation (EO)** and **block building**. It connects to a
smart cube over Bluetooth, follows every turn you make live, and checks your
work against an exact solver — so the coaching is always grounded in what your
cube actually did.

Everything is stored locally in your browser. Nothing leaves your device.

---

## Contents

1. [Getting started](#getting-started)
2. [The screen](#the-screen)
3. [The cube views (3D and net)](#the-cube-views)
4. [Categories and trainers](#categories-and-trainers)
5. [Training modes](#training-modes)
6. [Help while solving](#help-while-solving)
7. [The review](#the-review)
8. [The lookahead drill](#the-lookahead-drill)
9. [The pattern vocabulary](#the-pattern-vocabulary)
10. [Hands-free gestures](#hands-free-gestures)
11. [Settings, option by option](#settings)
12. [Stats](#stats)
13. [Getting the most out of it](#getting-the-most-out-of-it)
14. [Troubleshooting](#troubleshooting)

---

## Getting started

**Supported cubes:** GAN, MoYu (Super WeiLong verified), QiYi, Giiker/Xiaomi
and GoCube smart cubes, over Web Bluetooth.

**Browser:** any Chromium browser on desktop/Android. On **iPad/iPhone** use the
**Bluefy** browser (Safari has no Web Bluetooth).

1. Click the **cube pill** in the top bar to connect. Some cubes need their MAC
   address once; it is remembered per cube afterwards.
2. **Start from a solved cube.** On connect the app assumes your cube is solved
   (most smart cubes cannot report their true state reliably at connect time).
   If yours is scrambled, press **Sync**.
3. Apply the displayed scramble. The tokens turn green as you go; solving starts
   automatically the instant the scramble matches.

**The one rule that explains everything:** the on-screen cube is a live model of
your physical cube, driven only by the moves the cube reports. Buttons like
"Try again" or "Learn the ideal" never teleport the model — they hand you a
short sequence to physically return your cube to where it needs to be, and
track you along it.

Both cube controls live in the **top bar**, next to the cube pill — they are things
you do to the physical cube, so they sit with it:

- **Reset** — declares "my physical cube is solved" and starts fresh.
  Only press it when the cube in your hands really is solved.
- **Sync** — reads the cube's true state and reconciles the model
  (use after missed moves / drift). Small drift is bridged invisibly; large
  divergence starts a fresh scramble from the cube's real state.

## The screen

- **Scramble panel** — the scramble to apply. Green = done, highlighted = next,
  **red = you turned a wrong face** (undo it, or follow the self-healing "next"
  move in the Now bar, which always shows a correct path from wherever you are).
  While solving, the scramble is hidden (it is the solution in reverse!).
- **Cube view** — the live model (see below). Its caption describes the *picture*:
  how to hold the cube, and what any highlight ring means.
- **Now bar** — directly under the cube: **what to do right now**, and nothing
  else. The next scramble move, the piece to find, the lookahead task, the
  inspection gate. It turns amber when something must be dealt with before anything
  else works (a turn off the scramble, an outstanding find-the-piece prompt). During
  a walkthrough or a review it steps aside, because those panes carry their own
  instructions.
- **Course panel** — level chips with stars and lock state.
- **Right pane**, top to bottom:
  - **Brief** — what this level or lesson asks of you, why it matters, and how far
    through it you are. Click the title to fold it away; it starts open while the
    level is new to you and folds itself once you have banked a rep there.
  - **Help** — one control, see below.
  - **Step meter** — moves used vs ideal, or the timer.
  - **Coaching** — the log: what you asked for and what came back. It never
    answers unprompted.

After a solve the layout shifts: the cube yields width and the **review** takes the
larger share, with your route beside the ideal so you can compare them at a glance.
**Stats** goes further and takes the whole window — it is a mode you enter and
leave, and the cube has nothing to say while you are reading it.

Status messages flash over the cube view and fade — they are only ever
confirmations. Anything you actually need to act on is in the Now bar, which stays.

## The cube views

**3D cube** (default): drag to spin (or use the arrow keys; the pitch is capped
so it can't flip over). The three **floating panels** are back-views — live
mirrors of the faces currently hidden, so you never have to spin to read the
whole cube. Highlights (hints, bad edges) appear on both the cube and its
panels.

**Flat net**: all six faces unfolded, everything visible at once — the more
analytical view. Some people prefer it for EO scanning.

Switch in **Settings → Cube view**. Everything works identically in both.

On some trainers stickers are **tappable** (a pointer cursor appears): on the
free 2×2×2 steps, tap any sticker of a corner to aim your block there; during a
lookahead rep, tapping is how you answer; in a Foundations guided rep, tapping
answers the find-the-piece prompts.

## Categories and trainers

Pick with **Change** in the bar under the title: Category → Trainer → Mode.

### Course — the curriculum

- **Foundations** — the taught beginner course, and the place to start if
  block building is new. Six lessons build the 2×2×3 from its smallest unit,
  all at one fixed corner (the orange-green-yellow one): **Make a pair →
  Complete the 2×2×1 → Finish the 2×2×2 → Extend to a 2×2×3 → Fix a broken
  corner → Build a 2×2×3 from scratch**. "Fix a broken corner" teaches
  recovery — every case is a corner that went in wrong (twisted in its slot,
  the *Broken corner*; or stacked beside it, the *Pillar*), and the fix is
  always pop it out, pair it, put it back. The final lesson is the capstone:
  no head start, you plan and build a whole 2×2×3 from one scramble — and the
  walkthrough groups it into the 2×2×2 and the extension you already know.
  Finish it and the course points you on to the graded 2×2×3 course and the
  free Blocks drills. Each lesson runs in phases:
  - **watch** — curated examples with the route already shown; walk them
    through with the guided replay. Never graded. The next example is served
    when you arrive with a solved cube.
  - **guided** — find-the-piece tap prompts ("tap the orange-green-yellow
    corner"), then live coaching on every turn: pieces placed, the pair made
    or split, your built block broken or recovered.
  - **coached** — one what-to-look-for line at the start, then you lead.
  - **independent** — no prompts.

  You advance on **proficiency, not efficiency**: 2 guided successes unlock
  coached, 3 coached unlock independent, and 3 of your latest 4 independent
  reps complete the lesson (the next one unlocks). A rep counts as a success
  when you finish **without "Show the route"** — Hint and More help are always
  fair game, and move counts are tracked in Stats but never gate a lesson.
  Lessons that pre-build a block outline it with a dashed ring: that is the
  part to protect. The review answers the beginner questions — did I build
  it, did my block survive, which pattern does the taught route use, and what
  to spot next time. Finish all six lessons, then graduate to the graded
  2×2×3 course and the free Blocks drills.

  Examples are always available: **Watch an example** in the Course panel hands
  you a tracked sequence that returns your cube to solved and sets up the next
  one, so you never have to be able to solve the cube to see a demonstration.
  You can also skip them — banking guided successes moves you on regardless.

The graded courses below unlock levels in order. Each level is graded on
**consistency**, not one lucky solve: over your last 12 graded solves at the
level, a solve is **clean** if it is within **+2 of optimal**; 70% clean earns
★ (and unlocks the next level), 85% ★★, 100% ★★★. **Discard** in the review
removes a botched rep.

- **2×2×2 course** — the technique curriculum. Levels are *lessons* keyed to
  the pattern vocabulary (Simple joins → Double joins & Swings → Roundabouts &
  rescues → full scrambles). Each lesson opens with a few **seeded examples**:
  the status names the technique, and you can walk it through with
  **Walk it through** (the route is already on screen). Examples never count
  toward your grade, and the note beside the help control says so.
  After the examples, the app generates practice cases that genuinely use the
  lesson's technique — short scrambles, because these patterns live near the
  end of a build. Note: the next example is served when you enter the lesson
  (or Reset) with a solved cube; mid-session "Next" gives practice cases.
- **2×2×3 and 1×2×3 courses** — graded ladders by difficulty (optimal move
  count), L1 easy → L4 full scrambles.

### EO — edge orientation

All EO trainers follow the app's conventions: **scramble white-top/green-front,
solve yellow-top**. An edge is *bad* if it cannot be solved without a quarter
turn of F/B (for the standard axis) — the hint explains per case.

**The app will not count the bad edges for you.** On EO steps the progress meter
holds back the orientation count, the bar and the ideal length for the whole rep:
counting them is the recognition skill these trainers exist to build, and it is
the one thing **Hint** charges a rung for. The number lands in the review as
"bad edges · N at the start", so you can check it against what you counted.

- **Full** — orient all 12 edges, nothing else. You may solve against either
  side axis (Blue front or Red front); by default the app just reads which one
  you solved off the finished cube. The review compares both axes ("Red was 7,
  you took Blue at 9") and offers **Try the other front** on the same scramble.
- **EOLine** — EO + the DF/DB edges, the classic ZZ start. The line is always
  built on the **white** face (bottom of the yellow-top view).
- **EOCross** — EO + the full white cross, the modern ZZ opening.
- **1×2×3** — the scramble pre-builds a left 1×2×3 (Roux/LEOR first block);
  orient all edges without breaking it.
- **2×2×3** — the scramble pre-builds a 2×2×3 (Petrus/APB); orient all edges
  keeping it. The long-side colour is random each scramble. **Settings →
  2×2×3 + EO · method** picks your hold: Petrus turns the block to the
  bottom-back (fix edges with R/L), APB keeps it on the left (fix with F/B) —
  same solve, different notation.

### Blocks — free block-building drills

- **2×2** — build a 2×2×2 corner block **anywhere**. The coaching follows the
  placement you are actually building (progress, ideal count, hints all track
  *your* block, not a prescribed one). Tap a corner sticker to aim explicitly.
  It reads work in progress, not just finished pieces — a pair waiting to go in,
  or a block one layer turn out of place, already counts as yours. And it only
  looks at the cube, never your path to it: a wrong turn undone, or an idle
  `U U U U`, can't change which block it's following. The same goes for every
  "anywhere" block trainer below.
- **2×2×3** — build a 2×2×3 anywhere, any route.
- **2×2 → 2×2×3** — the scramble pre-builds a 2×2×2; extend it.
- **1×2×3 L** — a Roux/LEOR first block; which blocks count is set in Settings ›
  Roux 1×2×3 · first blocks (default: white bottom, blue left). Hints, routes
  and the ideal use the moves a Roux solver makes: outer turns plus **M** and
  **r**.
- **1×2×3 R (L solved)** — the Roux second block, left block pre-built. Hints,
  routes and the ideal use only **R, r, U and M**, so they never disturb the
  first block.

## Training modes

- **Efficiency** — the default. Your move count (in HTM: a physical double turn
  counts as one) against the solver's ideal for the position you actually had.
  On the Roux 1×2×3 trainers both sides count in STM: an **M** or an **r** is one
  move, for you and for the ideal.
- **Timed** — a timer runs from your first solve move to completion, with
  moves and TPS in the review. Same detection, different emphasis.

## What the app thinks you turned

While you solve, the moves the app has received are listed under the step meter
(the last 16), and the review's **your solution** shows the whole lot. Each turn is
named the way you were holding the cube when you made it — so with yellow on top,
turning the white face reads as **D** — and quarter turns the cube reports one at a
time are written the usual way (R R reads **R2**). On the Roux 1×2×3 trainers an
**M** you turn reads as **M**, not the R L′ the cube actually sends, and the moves
after it are named as your hands now see the cube.

A wide **r** is harder: the cube reports it exactly like an L. So the app reads an
r as an r when it is **on a route it showed you** — a hint's next move, Show the
route, or a walkthrough — and you make it. The app follows only the moves that are
on screen: the one move of a **More help** hint, or the whole list after **Show the
route**, where it keeps your place until you turn off it, so an r halfway down the
list still reads as r, and so does a slow M. A quick M of your own still reads as M
while a route is showing. An r you make on your own, with no route on screen, reads
as the L it is reported as, and the hint names are then a slice turn off until you
undo it.

## Help while solving

Help is a **ladder with one button**, from least to most revealing. Press **Hint**
and it becomes **More help**; a note beside it records what you have taken this
rep, because that is the one thing the lesson grading reads.

A **Hint stays on screen while you work.** It survives your turns, and its
highlight follows the piece around the cube as you set it up, retiring itself the
moment that piece is home — so you can read it at your own pace instead of losing
it to the turn it prompted. A next move or a revealed route still clears on your
first turn: one move later, they are simply wrong.

1. **Hint** — names what you're looking at and how to approach it, without
   giving moves. On block steps it names the **pattern** the taught route is
   about to use ("Double join — one turn locks the pair and its second edge
   onto the centre") and points at the piece to focus on; on EO steps it
   highlights the bad edges and states the count.
2. **More help** — exactly one move. (If there was no single piece to point at,
   Hint gives you this directly and the ladder skips a rung.) On block steps,
   pressing it turn after turn continues **one route** for as long as your cube
   stays on it, rather than planning afresh each time; turn off it and the next
   press plans from where you are.
3. **Show the route** — the full teaching route for this step. Kept separate
   rather than being the third press, so you can always get the answer in one
   click when you know you are stuck. On a Foundations lesson the button says
   **· won't count**, because that is exactly what it costs. For blocks this is
   the **method route** (build the milestone, then extend — the way a human
   solves), which may be a move or two longer than the raw optimal; scoring
   always uses the true optimal, so the gap stays honest.
4. **Walk it through** — hands your cube back to the step start (with the
   return sequence tracked like a scramble), then guides the ideal move by
   move: green done, blue next, red wrong turn. A wrong turn re-plans from where
   the cube is — and on the Roux 1×2×3 trainers that includes the route's M or r
   made the wrong way, which re-plans in the hold your hands are now in. On block
   steps the route is
   **annotated**: moves are grouped into boxes by the named technique they
   perform (the live box is highlighted, with the pattern's one-line "how"
   underneath), and the next-move caption says what the move is *doing* —
   setup, the join, carrying the pair, or locking it in. This is where the
   pattern vocabulary is taught, not just named. Walkthroughs aren't scored.
5. **Retry** — back to the scrambled state (again, by physically undoing) for
   another attempt at the same case.

## The review

After each step completes:

- **Your solution vs ideal**, with a verdict (optimal / very efficient / room
  to tighten). "Ideal" here is the optimal for the placement you actually
  solved — build anywhere, you're judged fairly.
- **case:** a rough label of what the scramble demanded (buried piece, keep the
  block, …).
- **placements:** the planning verdict — was your block the cheapest one
  available? ("cheapest was the orange-blue-yellow corner (4) — you built the
  white-red-blue corner (6)"). Available on 2×2×2 and 1×2×3 steps.
- **inspection:** how long you looked before your first move.
- **bad edges:** on EO steps, how many you started with — the count the meter
  deliberately withheld all rep, so you can mark your own recognition.
- **patterns:** which named techniques the ideal route uses, and which your own
  solve used — the vocabulary making both visible.
- EO trainers add the two-axis comparison instead.
- **Learn the ideal / Try again / Next scramble / Discard** — Discard removes
  the solve from your stats and course grading ("that one didn't count").

## The lookahead drill

The skill: execute one thing while tracking the next. On any block step,
mid-solve:

1. Press **Lookahead**. The app names your next join *and* the piece after it
   ("place the white-green-red corner while predicting the green-yellow edge")
   — then **blanks the entire cube view**.
2. Execute the join on your real cube, keeping mental track of the predicted
   piece. The view stays blank; you're on your own eyes.
3. **Tap the spot** where you believe the piece ended up (either view).
4. The app checks your answer against the cube's true state: right or wrong,
   it names the actual spot and rings it, and your accuracy runs in Stats.

Start with one piece over a short join; as your rate climbs, do your reps
after longer setups. (Longer sequences and multi-piece prediction are planned.)

## The pattern vocabulary

The recurring micro-techniques of block building, as named by Lars Petrus.
The hints, reviews and course lessons all speak this language:

| Pattern | Meaning |
|---|---|
| **Simple join** | A corner and its edge are one turn from forming a pair. |
| **Double join** | One turn locks a pair and its second edge onto the centre — a 2×2×1 in one. |
| **Swing** | Two moves: a pure setup, then a double join. |
| **Double swing** | A symmetric out-join-back setup ending in a double join. |
| **Roundabout** | No pair exists; three turns around a corner manufacture one. |
| **Parallel roundabout** | Two roundabouts solved by the same sequence. |
| **Broken corner** | Nothing home yet; join a loose edge mid-flight, then merge — two simple joins adding up to a double join. |
| **Pillar** | The corner stacked against its own slot — twist out and back to join. |

## Hands-free gestures

In the review (step done, before pressing anything), on the physical cube:

- **Four identical U or D quarter-turns** (e.g. U U U U) — next scramble.
- **Four identical quarter-turns of any side face** (e.g. R R R R) — retry the
  same case.

Both net out to nothing on the cube, so they're safe. They only arm in the
review — mid-solve they're just moves.

## Settings

- **Theme** — Borland Pascal (the default retro look) or Holo (holographic HUD).
  Purely cosmetic; both cube views restyle with the theme.
- **Cube view** — 3D cube (spinnable, with back-view panels) or Flat net.
- **Inspection** — *Straight in* (the default) or *Plan first*. Plan first adds a
  step after the scramble lands: read the cube, decide your route, then press
  **Ready**. It is **untimed and unscored, with no clock on screen** — planning is
  not a speed test. On free 2×2×2 steps you can tap a corner during inspection to
  aim your block, which is the decision inspection exists to make.

  It is a *commitment button, not a lock*. Turning the cube also starts the solve,
  because the on-screen model always follows your real cube and a reported move can
  never be ignored. Either way your inspection time is reported in the review, so
  the measurement is the same whichever way you leave the gate.

  On a Foundations lesson with a find-the-piece prompt, the prompt comes first and
  the gate appears once you have answered it — answering *is* inspecting.
- **Hold** — how you hold the cube while solving: white or yellow top, and any of
  the four front colours (e.g. yellow top / red front). Scramble white-top /
  green-front, then pick the cube up this way; the cube view and every hint are
  shown in that hold. The Roux 1×2×3 and EO trainers hold the cube their own way
  and ignore this.
- **Roux 1×2×3 · first blocks** — which first blocks count, as a ladder towards
  colour neutrality: **Blue left** (white bottom, blue left: one block) → **Blue or
  green** → **Any left** (any side colour, white bottom) → **+ Yellow bottom** →
  **Any block**. The 1×2×3 trainers always show the cube with your block at the
  bottom-left, named by the block's own colours ("hold white-bottom / blue-left").
  The second-block drill pre-builds one of the rung's first blocks at random.
  After an **M** (M′, M2) the view and the hint names follow your hands — the app
  spots a slice from its two halves arriving together. A wide **r** is spotted only
  on a route the app showed you (see *What the app thinks you turned*).
- **Full EO · side axis** — Detect (default: solve either side, the app reads
  which off the finished cube), or pin Blue front / Red front to drill one axis
  deliberately.
- **2×2×3 + EO · method** — Petrus (block turned to the bottom-back, fix edges
  with R/L) or APB (block on the left, fix with F/B). Display only; same solve.
- **Cube** — forget saved MAC addresses if a cube won't reconnect.
- **Cube event log** — the raw Bluetooth event stream, for diagnosing quirks.

## Stats

The top-bar **Stats** shows: average over ideal and % optimal solves, course
stars per track, your **practice tally**, your lookahead accuracy, solve-time
trend (timed solves), extra-moves for the last 12, and per-step averages.

**Practice tally** — how many reps you finished today and of what, then one bar
per day for the last fortnight. Every other chart here measures how *well* you
solved; this is the one that answers whether you turned up, and on what. The
window is calendar days rather than the days you practised, so a week off reads
as a row of stubs instead of being averaged away. Hovering a bar gives that day's
breakdown. Only completed reps count, and discarding a solve rolls its count back.

History keeps the last 500 solves. The daily counts are stored separately so they
outlive that cap — they seed themselves from whatever history still holds the
first time you open Stats, so the tally doesn't start out pretending you have
never practised. All in your browser's local storage.

## Getting the most out of it

- **Learn the choice, not just the moves.** The planning verdict tells you
  every solve whether a cheaper block existed. Spend inspection time picking —
  the inspection number keeps you honest about whether you actually looked.
- **Let the coaching follow you.** You never have to build where the app
  suggests; hints and progress will follow whichever placement you commit to.
  Tap a corner when you want to declare it up front.
- **Use the course as a curriculum, drills as volume.** Work a 2×2×2 lesson
  until clean, then get repetitions in the free Blocks trainers where every
  review still names the patterns.
- **Walk through, then retry.** The Learn walkthrough plants the route;
  retrying the same case immediately afterwards is where it sticks.
- **EO: always try the other front.** The two-axis comparison in the review is
  the fastest way to develop axis-neutral recognition.
- **Add lookahead reps once a step feels comfortable** — one prediction per
  solve beats a separate session of twenty.

## Troubleshooting

- **Model doesn't match my cube** — press **Sync**. If you
  connected with a scrambled cube, Sync is the fix too.
- **Cube won't connect** — check Bluetooth, try forgetting saved MACs in
  Settings; on iPad make sure you're in Bluefy. Some cubes need waking with a
  turn first.
- **Scramble token turned red** — you turned a wrong face; the "next" hint
  under the scramble always shows a correcting path.
- **"ideal ?" in the meter** — the solver declined to answer for this position
  (rare); the solve simply isn't graded.
- **A solve counted that shouldn't have** — press **Discard** in the review.
