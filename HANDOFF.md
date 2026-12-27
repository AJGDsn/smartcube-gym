# HANDOFF.md — status + remaining work

The repository audit (`AUDIT.md`) has been worked through on a real machine.
**Read `CLAUDE.md` first** for durable architecture, build/verify commands, and
guardrails. Run `npm run build` + `npm run check` (expect 0 mismatches) after each
change.

---

## Done (2026-06)

- **Step 1** — deleted dead `src/solver.ts`; removed the `(e as any)` casts in
  `bluetooth.ts`; added `src/storage.ts` (centralised, validated, prefixed,
  per-device MAC) + `scripts/storage-check.ts` (13/13).
- **M2** — test oracles moved to `scripts/oracles.ts`; dead facade exports removed
  (`maskProgressState`, `statesEqual`, `maskProgressFromHistory`, `nearestMask`);
  `cube.ts` annotated (it's both an app dep via `KOCIEMBA_FACELET_COORDS` and a
  harness oracle — not dead).
- **M4** — `tsconfig.scripts.json` + `npm run check`; the validation harnesses
  carry CI exit codes and run in `.github/workflows/deploy.yml` before build/deploy.
- **M5** — the engine-boundary casts collapsed into one `cubeFromFaceletArray`
  helper (and the spurious `homePermutation` casts removed).
- **H2 (steps 1–4)** — `main.ts` carved into `theme.ts`, `dom.ts`, `stats.ts`,
  `eo-axis.ts` (~2,110 → ~1,720 lines). Pure moves, build-verified after each.
- **Multi-cube Bluetooth** — swapped `gan-web-bluetooth` for
  `smartcube-web-bluetooth` (GAN/MoYu/QiYi/Giiker/GoCube); per-device MAC cache +
  MoYu32 address search. MoYu Super Weilong v2 (`WCU_MY32`) verified on hardware.
- **EO axis modes** simplified to `detect`/`gb`/`ro` (dropped `ask` + `auto` and
  their gesture/prompt machinery; fixed a stray prompt that showed in detect mode).
- **CI / deps hygiene** — runner bumped to Node 22 with current action versions
  (the Node-20 deprecation warning is cleared); `smartcube-web-bluetooth` pinned to
  a commit (`44f1f09`) for reproducible builds.
- **EO review hands-free retry** — a 4× side-face spin (F/B/R/L) retries the case,
  mirroring the U/D advance gesture; the review loop is now hands-off bar Discard.

---

## Done (2026-07) — the block-building arc

Five commits (`2632a10..`): placement-aware coaching, 3D view, planning,
pattern vocabulary, curated course, lookahead drill. Eleven harnesses in
`npm run check`. Highlights:

- **Placement-aware core** (`src/placement.ts` + main wiring): coaching follows
  the placement the user is building; completion acceptance unchanged. (The
  original whole-piece hysteresis pick was replaced by reach + a step-start
  anchor on 2026-10-27 — see "Placement pick by reach" under Done.)
- **Solver finding:** the vendored IDDFS caps at 1e6 visited nodes; pd-4 tables
  made deep 2×2×3 searches return NULL on 11% of real scrambles (and burn up to
  5s). 223 configs now pd5. `idealLen` memoized; null optimal renders '?' and
  skips Stats/course.
- **3D cube view** (`renderCube3D`, CSS-3D, zero deps): CrystalCube-style hint
  panels (4u, flat ≥34u perspective — stronger perspective occludes the back
  panel), highlight rings mirrored to hints, camera survives re-renders.
  Settings › Cube view (3D default / flat net), all categories.
- **Planning:** review ranks placements ("cheapest was X (4) — you built Y (6)";
  222/123; 223 needs a worker), tap-a-corner pins the coaching (222), inspection
  time recorded (HistRec.insp) + per-move gaps (HistRec.gaps) since P0.
- **Pattern vocabulary** (`src/patterns.ts`): the 8 Lars Petrus block patterns as
  route-event classification; all 21 cases from the source page classify as
  themselves and only themselves (`scripts/patterns-check.ts`). Hints name the
  pattern; review tags ideal + yours.
- **Curated course** (course222): lessons keyed to patterns with seeded examples
  (`src/cases.ts`, excluded from grading) + generated same-technique practice.
  Named shapes are near-completion situations → lessons use SHORT scrambles
  (len 5–10). `humanSolveFromState` gained `rankCount` (generation passes 16:
  22ms/attempt vs ~600ms at the teaching default 96).
- **Lookahead drill:** mid-solve "Lookahead" on block steps — plan the join,
  predict the next-but-one piece, view blanks, execute, tap where it ended up;
  verified against tracked state; accuracy tally in Stats.

### Follow-ups from the arc
- 2×2×3 placement ranking + ranked human-solve in a Web Worker (its 12 pd5
  tables are ~1.6s each); 1×2×3 tap-to-aim needs a two-tap picker.
- Lookahead ladder: longer sequences, multi-piece, whole-block reconstruction;
  hesitation map from the accrued `gaps` data.
- ~~Course L3 seeds are all Broken corner; category+trainer navigation
  double-resets and can burn two lesson examples.~~ BOTH FIXED 2026-07-23:
  course examples now consume on scramble-APPLY (`courseSeedPending`, same rule
  as Foundations — navigation/retry can't burn them), and the L3 seeds span
  Roundabout / Broken corner / Pillar. `scripts/lessons-check.ts` now guards
  COURSE_SEEDS tags against the TEACHING-default route — which caught and
  fixed a mislabelled L2 seed (its rank-96 route had no named event; the old
  harvest had verified the rank-16 route).

---

## Done (2026-07-23) — Blockbuilding Foundations (the beginner course)

The taught bottom-up curriculum from the Foundations roadmap (its phases 1+2,
reordered to teach the whole ladder in one release):

- **`found223` trainer** (Course category, listed first): four lessons at the
  canonical DLF corner — pair (1×1×2) → 2×2×1 square (1×2×2) → 2×2×2 → 2×2×3
  extension. Every rung is a plain box mask (`blocks.ts` `MASK_PAIR_*` /
  `MASK_221_*`); `humanSolveFromState` teaches them via the single-stage ranked
  branch (family `'112'` added).
- **Lesson/phase engine** (`src/lessons.ts` — pure data + gate math; persisted
  by stats.ts under the NEW `foundations` storage key, so graded `course`
  records are untouched): observe → guided → coached → independent; gates
  2 / 3 / 3-of-latest-4; success = target completed with helpUsed < 3
  (ideal/walkthrough is 3); the phase is DERIVED from counts, never stored.
- **Serving**: observe examples (`cases.ts` `LESSON_SEEDS`, tags verified by the
  harness) are consumed when the scramble is APPLIED, not issued — immune to
  the double-reset example burn that bites course222. Other phases generate
  through the existing prereq path plus per-lesson difficulty caps
  (`gen.maxOptimal`, attempt-capped so serving never stalls).
- **Coaching**: L1 tap-identification (`answerIdentify`; `gym.identifyTarget`
  e2e hook), per-move guided narration from cheap geometry ONLY — piece placed
  (named), pair made/split (`patterns.isPairJoined`), prereq block
  broken/recovered (`scorePlacement`) — coached opening line, and a dashed
  `keep` outline on the prereq block (dom.ts renderers grew a 4th param;
  `.sticker.keep`).
- **Beginner review** (`buildLessonReview`): the roadmap's four answers;
  planning-verdict/inspection lines hidden on lesson reps. Discard pops the
  lesson rep and steps `current` back if it un-completes the lesson.
- **Harness**: `scripts/lessons-check.ts` (gates, mask geometry + nesting,
  seed servability + tag classification, '112' route sweep) in `npm run check`;
  `scripts/harvest-lessons.ts` is the offline seed harvester (run by hand,
  not in the chain).
- **e2e-verified in the browser** (`gym.apply` + new `gym.identifyTarget` /
  `gym.ideal` hooks): the full L1 ladder including a non-counting
  ideal-assisted rep, L2–L4 serving, retry not re-burning examples, Discard
  un-counting, and regression on course222 seeds / b223ext / Stats.

### Annotated walkthrough (2026-07-23)
The pattern vocabulary is now TAUGHT, not just named: block-step walkthroughs
group the taught route's moves by classified technique (`state.learn.seg` from
`classifyRoute` — the segments partition the route, guarded in lessons-check)
with the live group highlighted and the pattern's PATTERN_HOW line shown
mid-execution; each move carries a mechanical role from `patterns.routeRoles`
(setup / join / carry / place) spoken in the next-move caption. EO walkthroughs
keep the flat list. Roles are per-move geometric truth — the technique story
lives in the segment label (e.g. a Pillar's twist-out move reads "carry" when
another pair is already riding; correct, if occasionally deadpan).

### Foundations follow-ups (roadmap phases 3–5)
- ~~Recovery lesson~~ SHIPPED 2026-07-23 as L5 "Fix a broken corner"
  (`STEP_222_RECOVERY`, fixed-corner 2×2×2, no prereq). Every served case is a
  corner rescue: `LessonDef.gen` gained `patterns?: PatternName[]`, and
  makeScramble's lesson path keeps only scrambles whose taught route classifies
  as one (Broken corner / Pillar), rankCount 16 like course222. Guarded by a
  starvation sweep in lessons-check (≥8/80 at len 7) + the generic seed/tag/
  annotation checks. e2e-verified: gate progression and every generated case
  classifying as a rescue in hint/review/walkthrough.
- ~~Build-from-scratch capstone~~ SHIPPED 2026-07-23 as L6 "Build a 2×2×3 from
  scratch" (`STEP_223_BUILD`, fixed bottom-left 2×2×3, no prereq, gen len 14 /
  maxOptimal 11). The finale: a full build with no head start; the annotated
  walkthrough splits it into the 2×2×2 milestone + extension (classifier
  segments). Graduation message fires on completion. lessons-check relaxes the
  observe watchable-cap to 13 for this lesson only; now 271 checks.
- Placement-choice lesson (roadmap L5 remnant): data-only, once free-placement
  coaching is wanted in the course.
- Capstone walkthrough segments show the classifier's names (or "build" when
  unnamed); a milestone-aware label ("2×2×2" / "extension") would read cleaner
  than a bare "build" for the two staged halves — small buildLearnPane tweak.
- Track 3: 1×2×3 Foundations (Roux/LEOR) via the same LessonDef registry.
- Phase 3 renames: position `course223` as the post-Foundations practice
  ladder; graduation cross-links.
- ~~Observe examples need a solved cube mid-session~~ FIXED 2026-07-23
  (external review flagged the invitation nuance): **Watch an example** in the
  Foundations panel (any phase, while unwatched examples remain) and **Next
  example** in an example's review hand back ONE tracked setup = undo the
  history back to solved, then the seed's scramble — the app's own
  never-teleport idiom, so a learner who cannot yet solve the cube can always
  reach a demonstration. Setups are bounded by `historyResetTo`: a setup that
  provably runs through solved lets `afterChange` replace the accumulated
  history with the seed (its exact from-solved equivalent) at the
  scramble→solve flip, so unwinds stop growing across a session (measured:
  2nd example 39 moves, 3rd 18 instead of ~55). Over `MAX_EXAMPLE_SETUP` (40)
  it declines and advises a reset rather than handing over a silly sequence.
  Examples remain OPTIONAL by design — banking guided successes still moves
  you on (`derivePhase` puts met gates above unwatched examples).
- Guided "pair made" narration only fires when the pair forms BEFORE the
  placing move (often simultaneous); narrating off the taught route's segments
  would catch more moments.
- First L4 generation pays the one-off ~2s pd5 table build on the main thread —
  covered by the existing Web Worker follow-up above.

---

## Done (2026-07-26) — the UI/UX overhaul

**Shipped in 8 commits on `ui-overhaul`, fast-forwarded to `main` and deployed:**
themes 4→2 · setup-phase meter fix · `repPhase()` · Now bar · verb tiers (one
escalating Help) · brief out of the console · Review/Stats layout modes · the
inspection gate (its own section below). The agreed direction below is kept as the
design record; the IA bullet (pillars on the skill axis) is the one part still
outstanding — see "Remaining".

A review found the shell to be a *document* layout being asked to behave like an
*instrument*: every phase of a rep is expressed by rewriting the contents of one
520px right pane and editing captions. Inspection, lookahead and piece tracking
are all new phases, so that shape has to change first. Agreed direction:

- **Three zones — Stage / Now / Log.** Stage holds only what is spatially tied to
  the cube (no prose). A **Now bar** under it holds the current instruction plus
  this phase's one or two verbs, replacing the fading toast, the hold caption, the
  scramble caption and the standing find-prompt. The console becomes a Log.
- **`repPhase()` is the keystone** (since shipped): `setup → inspect → solve →
  review`, with `walkthrough` / `lookahead` / `identify` / `track` as solve
  sub-phases. One function owns the phase; the Now bar, the allowed verbs, the
  stage decorations and the meter all read from it instead of re-deriving from
  raw state. `buildCubePanel` currently interleaves six such conditionals.
- **Verb tiers:** phase verbs in the Now bar · ONE escalating Help control with
  the grading cost on the button (mirroring `helpUsed` 0–3, where 3 voids a
  Foundations rep) · device utilities (Reset, Sync) up beside the cube pill.
- **Brief out of the console** into its own card; retires the `scrollTop` pin.
- **Review + Stats become full-width takeovers**, not tenants of the right pane.
- **IA:** pillars on the SKILL axis only (Build / Orient / Preserve & connect),
  taught-vs-graded-vs-free as a badge, and **lookahead/tracking/inspection as
  per-session drill LAYERS, not pillars** — you always track a piece *while*
  building something, which is how it is already implemented.
- **Inspection:** untimed "Ready" gate by default (`solveReadyMs` /
  `HistRec.insp` already record the measurement); a timed option is a later switch.

### Done so far
- **Themes cut 4 → 2.** Matrix deleted entirely (the rAF rain canvas, its CSS
  block, the `#app::before` reactor, the `.panel::after` brackets, the
  `buildCoachBody` cursor branch, and the Share Tech Mono webfont); `future`
  renamed **Holo** in Settings. Modern Dark demoted to the **base token layer** —
  a bare `:root` with no `data-theme='dark'` anywhere, so `THEMES` holds only the
  two real skins and a stored `dark`/`matrix` validates back to Borland rather
  than leaving the picker with nothing selected. `@keyframes meter-flow` was
  declared inside the Matrix block but is used by Holo — it survived as a shared
  animation. The three orphan `future` media one-liners are consolidated into the
  responsive section, which must name each skin explicitly (a skin's token block
  sets `--s` at specificity 0,1,1 and would silently beat a bare `:root`).
  **Theme budget rule** now in the stylesheet header: a skin may override tokens
  and add a short flourish list, never restructure layout.
- **Dead CSS swept:** `.tab` / `.tab.active` and the `--tabs-pad` /
  `--tab-active-*` tokens (the pane's tab controls went when it became one slot
  with four tenants — zero `.tab` elements rendered), `.menu / .mi / .hot`,
  `.top-meta`, `.statusbar / .sb / .key / .sep`, `.pill / .pill.ok`.
- **The setup-phase meter no longer lies.** It read `width: 100%` / "4/4 pieces
  placed" while the scramble was still being applied, because `progressInfo`
  measures the step target against a cube that hasn't been scrambled yet.
  `buildStepMeter` now delegates to `buildScrambleMeter` while `mode ===
  'scramble'`: applied/total, a real fill, and an off-track caption that agrees
  with the strip.

- **`repPhase()`** (step 3) — one definition of where a rep is:
  `setup | solve | identify | lookahead | walkthrough | review`, plus
  `isSolvingPhase()` for the three phases where you're working the target
  yourself. Replaced five re-derivations, including a review test written out
  verbatim in both gesture handlers. Two corrections fell out: `enterLearn` now
  abandons a lookahead rep in flight (Show ideal → Walk it through used to start a
  walkthrough with all 54 stickers still blanked), and tap-to-aim is disarmed in
  review. The frame helpers (`solveRotation`/`solveFrame`/`notationFrame`)
  deliberately still read `state.mode` and say why — they answer which frame the
  cube is DRAWN in, which must hold across the whole post-scramble half of a rep,
  so `isSolvingPhase` (which excludes walkthrough and review) is the wrong test.
- **`gym.move()`** — `gym.apply` goes straight to `step()`, the one path the
  hands-free review gestures don't run on (they hang off `handleMove`, the live BLE
  callback), so they had no e2e reach at all. Now verified from the browser.
- **Now bar** (step 4) — `buildNowBar`, directly under the stage. The instruction
  was previously spread across the strip's caption, the cube caption, a `[find]`
  console line and a 3.5s toast; all four now converge here. Rendered for the four
  phases that share the generic session pane — walkthrough and review are excluded
  because their dedicated panes already own their instruction and verbs, and a
  second copy would need filler text. Verbs appear only for a phase you can back
  OUT of (Cancel lookahead moved here out of the actions row). Styled from tokens
  only: both skins picked it up with zero per-skin CSS, which is the budget rule
  paying off. The setup line distinguishes the two errands that share the phase —
  applying a scramble vs `enterLearn`'s rewind — as does the meter's label.

  The hold note deliberately STAYED on the stage, against the original sketch: it
  describes the view, not the phase, and shouldn't turn over with the instruction.

  Note `scrambleRemaining()` is not used for the "N to go" count. `simplifyMoves`
  is a single pass over consecutive same-face runs, so a cancellation that only
  becomes adjacent after an inner pair vanishes survives and the count comes out
  inflated (the old strip caption had this too). On-track the Now bar reads
  `scrambleMoves.length - done` and the token the strip is highlighting, so the two
  always agree; off-track it quotes the self-healing head move and no count.

- **Verb tiers** (step 5) — three tiers, three homes. Help collapsed from three
  peer buttons (Hint / Next move / Show ideal) to ONE escalating control driven by
  `state.helpUsed`, the monotonic ratchet the lesson grading already reads: rung 0
  "Hint" → rung 1 "More help" → rung 2 (primary gone). Read off the ratchet, not
  the last request, because `assist()` degrades a nudge to a next-move when there's
  no focus piece — so the rung you land on isn't always the one you asked for.
  A `.help-rung` note reports what's been taken; it was previously visible nowhere.

  **"Show the route" stays separately reachable** rather than being the third
  press: escalation exists to make the cost legible, not to add friction, so a user
  who knows they're stuck still gets the answer in one click — with the cost on the
  button that charges it (`· won't count`, on Foundations lessons only, since
  `helpUsed` doesn't affect graded-course scoring). Observe examples are special-
  cased: `startLessonSolve` reveals the route FOR you, arriving at rung 3 unasked,
  so the note reads "a demonstration — nothing here is graded" instead of a cost.

  Reset and Sync moved from the step bar to a `.cube-group` cluster beside the cube
  pill in the top bar — they act on the physical device, and "Sync to Cube state"
  was spending 152px of prime width on a BLE-drift button. The step bar now holds
  only session verbs (Next scramble, Change). Labels shortened to Reset / Sync with
  explanatory titles; MANUAL.md updated to match.

- **Brief out of the console** (step 6) — `buildBriefCard` replaces `buildBriefing`.
  The standing brief (title, explanation, goal, why, phase ladder, grading rule —
  measured 335px on a fresh Foundations lesson) used to share the console's scroll
  box with the help output, which is why `render()` pinned the console to the bottom
  whenever help was asked for. **That pin is gone**: the help output is now the first
  line of its own box (verified `scrollTop` 0, `scrollHeight === clientHeight`, so
  the log doesn't even overflow). The console gained a `Coaching` header and reads as
  what it is — a log of what you asked for.

  The disclosure default is DERIVED, not stored: open while `briefIsNew()` (no reps
  banked at this level/lesson), collapsed once you have any. `state.briefOpen` holds
  an explicit override from clicking the header. Collapsed is 45px against 335px
  expanded. Free Blocks/EO drills get no card at all — their step blurb is in the
  Now bar.

  **Trap, and a warning for future components:** the log header first used
  `.panel-hd`, which Borland re-purposes STRUCTURALLY — absolutely positioned into
  the enclosing `.panel`'s top border as a DOS dialog legend. Inside a panel that
  put "Coaching" 12px above the right pane, 269px from the log it labelled. It now
  uses `.log-hd`, which duplicates the same typography tokens with no repositioning.
  Reusing a class whose skin override is structural rather than cosmetic is the one
  way to break the theme budget rule by accident — check both skins when reusing.

  The console-collapse half of the agreed "keep it, demoted" was NOT done, on
  purpose: the right pane is a fixed-height flex column, so collapsing the log only
  moves whitespace around. It becomes worth doing in step 7, when Review and Stats
  stop being tenants of that pane and its contents actually change.

- **Review and Stats stop being sidebar tenants** (step 7) — three layouts on one
  grid, set by a modifier in `render()`:
  - default `1fr 520px` — stage-led;
  - `.wide-right` (review) `minmax(260px, 32%) 1fr` — the cube STAYS but yields;
    measured 520px → 838px for the review at a 1280 viewport;
  - `.takeover` (Stats) `1fr` with the left column not built at all — 490px → 1226px,
    and Stats now fits without scrolling.

  Stats is a MODE (enter, read, leave; the cube is irrelevant) so it takes
  everything. Review is part of the rep, so the cube stays: you have just built
  something, and Try again / Learn the ideal hand the cube back a sequence.

  The comparison is now laid out for the width it has. `buildRouteComparison` is
  shared by both reviews — your route beside the ideal, counts in tabular numerals —
  replacing the pre-wrapped two-line `.coach` block each had, which wrapped
  mid-sequence in a 490px column. The "how well did you read it" lines became a
  `.facts` label/value grid, and the EO axis verdict became two marked rows instead
  of a two-line text blob. No `.coach` pre-wrap blocks remain in either review.

  **Trap:** the layout modifiers must be reset BY NAME in the narrow-screen media
  query. `.main.wide-right` is specificity (0,2,0) and beats a bare `.main` (0,1,0)
  whatever the source order, so the review kept a two-column grid on a phone —
  measured 260px + 162px at 375px, scrolling sideways. Same shape of bug as the
  `.panel-hd` reuse in step 6: the failure is invisible until you check the case
  where the other rule was supposed to win.

  `.col` also gained `min-width: 0`, so a grid item can never again be inflated past
  its track by its contents' min-content width. That incidentally fixes the
  page-level horizontal scroll in the chips bug below — the chips still don't wrap
  (their own row overflows), which is the part the separate task owns.

### Correction to step 6's note
Step 6 claimed the console's collapse would "earn its keep in step 7". It does not.
Review and Stats no longer share the session pane, but the pane is still a
fixed-height flex column with the log absorbing the remainder — folding it there
still just moves whitespace. The honest options are (a) drop the collapse idea and
let the log fill the pane, or (b) make the log yield its height to an open brief
instead of a manual toggle. **Ian's call** — it is a UX preference, not a defect.

## Done (2026-07-26) — Inspection: the first feature to land ON the new shell

The payoff for step 3. An `inspect` case in `repPhase()`, a branch in the Now bar,
a Settings switch, and one state field — no new conditionals threaded through the
builders, which was the whole argument for doing the refactor first.

- **Settings › Inspection** — `off` (default, "Straight in") / `gate` ("Plan
  first"). Default off so an existing session is unchanged until Ian opts in.
- **Phase** — `inspect` sits between `setup` and `solve`, and is DERIVED:
  `inspectMode === 'gate' && !state.inspectCommitted && movesThisStep.length === 0`.
  Nothing can get stuck, and flipping the setting mid-rep takes effect immediately
  (verified). `inspectCommitted` resets when a scramble lands.
- **Precedence** — `identify` OUTRANKS `inspect`. Both are pre-solve work, but the
  find prompt is the more specific task and answering it *is* inspecting, so the
  gate appears once it's answered rather than the two competing for the Now bar.
  Verified end to end: prompt → both stages → gate. `walkthrough` also outranks it,
  so `enterLearn`'s rewind is never followed by a gate.
- **Help is disabled during inspection** (`isSolvingPhase` excludes it, by
  omission). Asking for a hint IS committing, so you press Ready first. Retry and
  Lookahead are likewise off — there's nothing to retry and nothing turned yet.
- **Tap-to-aim is armed during inspection** as well as solve. Choosing where the
  block goes is the main thing inspection is for, and it's what the roadmap's
  inspection drill asks for before the first turn.

### The constraint that shaped it — read before "fixing" the gate
The original sketch said "turns rejected". **They cannot be.** The model mirrors the
physical cube and is driven only by reported moves; ignoring one desyncs the two,
which is the single thing this app must never do. So the gate is a *commitment
button, not a lock*: a turn ends inspection exactly as Ready does. Verified — the
turn is counted, the model follows it, and the phase advances with no desync.

`insp` (HistRec) is deliberately still measured scramble → first MOVE, not scramble
→ Ready, so the field keeps one meaning across all accrued history whether or not
the gate is on. Pressing Ready then pausing therefore counts the pause; that is
accepted, and it's what the Settings hint promises.

**No clock on screen, deliberately.** A counter would turn planning into a speed
test, which the roadmap explicitly rules out. The time reports afterwards in the
review, where it informs without pressuring.

### Next
Piece tracking (a `track` sub-phase alongside `lookahead`), then the pillar IA with
lookahead/tracking/inspection as per-session drill layers rather than trainers.
Everything from here is behaviour-visible — verify in the browser as well as through
`npm run check`.

### Known, not yet addressed
- `simplifyMoves` doesn't iterate to a fixed point (above). It also feeds
  `undoToScramble`, `enterLearn`'s rewind and the review's "your moves" display, so
  fixing it would shorten real rewind sequences — but it touches a graded-adjacent
  display, so it wants its own change rather than riding along with UI work.
- ~~On free-placement block trainers the displayed `ideal` can change mid-solve
  without the cube state changing~~ — **fixed 2026-10-27 (`b487388`).** See
  "Placement pick by reach" below.
  Correction for the record: this bullet used to say the "no-signal half" was
  addressed in a separate session. It never landed — it sat uncommitted in a
  worktree — so `main` still had the full drift until this branch.
- The chip row overflows narrow viewports: at 375px the six Foundations lesson
  chips exceed their row. `.chips` is a non-wrapping flex row (`src/style.css`
  line ~686 — no `flex-wrap`). Isolated by hiding each child of `.col` in turn;
  trainers with no chips panel are clean. CSS-only, unrelated to the overhaul.
  **Half-fixed:** the knock-on effect — `.col` was a grid item with the default
  `min-width: auto`, so the track expanded to the chips' min-content width (527px)
  and the *whole page* scrolled sideways — went away with `.col { min-width: 0 }`
  added during overhaul step 7. So the page no longer scrolls; the chips still
  overflow their own row, which is all that remains.

---

## Done (2026-08-22) — the cube-sync repair that was merged and then reverted

An externally-produced repair (PR #2, `repair/cube-sync-reliability`) for
smart-cube seeding and idle resynchronisation. Five files, +226/−44, green on every
harness and on CI. **Merged (`796b4cd`), deployed, and reverted the same afternoon
(`d387d4b`) — the tree is byte-identical to `ae34bd3` again.** Read this before
re-landing any part of it.

What it contained, and the verdict on each half:

- **Connect seeding** (`MoveSeedGate` in a new `src/cube-sync.ts`). Bounds the wait
  for the first `FACELETS` at 1.8s and replays buffered moves exactly once, so a
  cube whose state request goes unanswered can't leave the scramble stuck at 0/16.
  Sound in itself — but its premise needs checking on hardware, see below.
- **Idle reconciliation.** Accept a passive `FACELETS` once the cube has been still
  for 700ms, bridge up to six moves. **This is the half that broke, and it was
  already known to break.** Essentially line-for-line the policy shipped in
  `3d91503` and reverted hours later in `69409b0` (June): same 700ms, same
  `explicit = awaitingSync` split, same `findBridge(…, 6)`, same explicit-only
  big-divergence reset. The PR described it as behaviour an older commit
  "introduced but which was subsequently lost" — it was not lost, it was
  deliberately removed for corrupting move tracking on the real cube.
- **Bounded manual Sync**, and the `bluetooth.ts` reordering (FACELETS before
  battery/hardware, each optional command isolated, `requestFacelets()` returning
  `Promise<boolean>`). Uncontroversial in themselves, but the reordering is a real
  behavioural change for GAN that went out untested on hardware.

**What hardware said.** MoYu worked; every GAN cube "connected, but no moves
registered" — verbatim the symptom the pre-June comment predicted: *"Acting on them
would 'correct' the model backwards by a move (undoing a turn you just made, so
progress never advances)."* The moves did register; the idle snapshot 700ms later
computed the inverse of the turn just made and undid it.

**The finding that matters most — the library already does this, properly.** In
`node_modules/smartcube-web-bluetooth/src/gan-cube-protocol.ts` every GAN move
carries a serial (0–255, incremented per state change). `evictMoveBuffer` detects a
gap (`diff > 1`) and calls `requestMoveHistory` to fetch **the real missed moves out
of the cube's own buffer**, holding the FIFO back until the gap is filled. So
app-level bridging from a lagging facelet snapshot is a strictly worse mechanism
layered on top of a correct one. **Don't duplicate it.**

Two corollaries:

- **Why MoYu was fine.** That serial/move-history recovery lives only in the GAN
  core protocol — the MoYu/QiYi/GoCube wrappers have no equivalent — and MoYu
  reports true absolute state, so snapshot reconciliation is both useful and safe
  there. The exact split observed falls straight out of that asymmetry, so any
  future reconciliation should be **per-protocol, not global**.
- **Check the seeding premise before rebuilding it.** The same file accepts MOVE
  events only after the first FACELETS (`if (this.lastSerial != -1)`), so on GAN the
  library emits nothing until state arrives — meaning the "every move swallowed
  during seeding" bug may not exist on GAN at all, and a 1.8s replay timeout would
  have nothing queued to replay.

**Why CI could not catch any of it.** `scripts/cube-sync-check.ts` (11/11) exercised
only the pure `cubeIsAtRest` predicate and the `MoveSeedGate` class. The
reconciliation *policy* is observable only with a cube in hand. A green harness on a
BLE change means the units are sound, not that the behaviour is.

`de01962` and `origin/repair/cube-sync-reliability` still exist if a narrower version
is wanted. PR #2 reads as merged-then-reverted, which is the honest record.

## Done (2026-08-22/26) — two coaching fixes on the new shell

### A hint outlives the turn it prompted (`470dbab`)
`step()` cleared `state.assist` on **every** move, and both the cube-card note and
the coaching box read from it — so one turn wiped the highlight, the pattern name and
the technique together, usually before they had been read. Recovery was impossible
rather than merely awkward: the escalating Help button reads the `helpUsed` ratchet,
so once a hint had been taken the button was already "More help", and pressing it
spends a rung and hands over a move. **A regression introduced by the overhaul
itself** — the old three-button version let you press Nudge again for free
(`helpUsed` is a `Math.max`).

`survivingAssist()` now keeps a **nudge** across turns, refreshing `focus.current`
through `locatePieceNow` so the highlight follows the piece, and retiring it once
that piece is home. Next-move and route still clear: they are move lists, wrong one
turn later, and refreshing them would be autopilot that quietly makes every rep a
rung-3 rep. Deliberately does **not** re-derive the route per turn —
`locatePieceNow` is a table lookup, but `idealRoute` is a search (~130ms on a deep
2×2×3, which is why `idealLen` is memoized), and that lag would land on every move.

**Design lesson worth keeping:** collapsing several controls into one escalating
control can strand the rungs below it. When doing that, check that every state the
old controls could reach is still reachable.

### EO stops printing its own answer, and a daily practice tally (`1fd01e5`)
**EO concealment.** The step meter read `8/12 edges oriented · ideal 4` from the
moment the scramble landed — the bad-edge count (the recognition skill the five EO
trainers exist to build) plus the optimal length (the shape of the solution). The
inspection gate made it worse by putting both on screen during the one phase meant
to be planning. It was also inconsistent with the app's own grading: **Hint** says
"4 bad edges", spends a rung and prints "used: a hint" on the review — for the same
number the meter gave away one line below. `concealsProgress(s)` (`s.kind === 'eo'`)
holds back the fill, the caption and both copies of the ideal (the header tag in
`buildSessionPane`, the `· ideal N` in `buildStepMeter`), and the count lands in the
review as a `bad edges · N at the start` fact. The empty meter track still renders so
the pane keeps its shape. **Blocks are deliberately untouched:** their pieces are
visible on the cube, so a placed-count reports what you can already see.

**Practice tally** (`stats.ts`: `DailyTally`, `dayKey`, `loadDaily`, `bumpDaily`,
`discardDaily`, `dailyRows`; `buildPracticeTally()` in `main.ts`; new `'daily'`
storage key). Reps per day per step, under course progress, with a
14-**calendar**-day chart so the gaps show. Stored rather than derived from
`history`, because history is capped at 500 solves and the early days would age out
of their own chart; the first read seeds itself from whatever history still holds,
and `discardLastSolve` rolls a count back.

`scripts/daily-check.ts` (16 checks, wired into `npm run check` — **now 14
harnesses**: `cube-sync-check` left with the revert, so this took the suite 13 → 14)
covers exactly the hazard that two records of one fact create, and
earned its keep on the first run: `recordSolve` appended to `history` *before*
bumping, so the lazy seed inside `bumpDaily` found the new rep already in history and
counted it twice. Every first solve would have logged as two. Fixed by settling the
seed first.

### Deploy note (2026-08-26)
The push for `1fd01e5` produced no workflow run: Actions was in a major outage and
had throttled inbound traffic. The run arrived later as a `push` event once the
backlog drained — pushes in that window were **delayed, not dropped**. Don't read a
slow build as a broken one; `workflow_dispatch` on `main` is the clean re-trigger if
one is ever genuinely lost.

---

## Done (2026-10-27) — Placement pick by reach (merged to `main` as `b487388`, deployed)

**The problem.** Which block the coaching follows (progress, ideal, hints) was
picked by *whole pieces placed*, with hysteresis threading the last pick through
every move. Two faults, measured against simulated human solves whose target is
known (`scripts/placement-accuracy.ts`):
- **It was mostly guessing.** Placed counts tie on 70–80% of the states where the
  user's block is identifiable at all, so late in a solve the pick named the
  right block only 68% (2×2×2), 56% (1×2×3) and 64% (2×2×3) of the time.
- **It drifted.** Threading made the pick a fold over the move path: ~19% of no-op
  excursions (U U U U, a wrong turn undone) handed the job to another block for
  good and moved the displayed ideal while the cube was unchanged.

**The fix.** Rank candidates by **reach** — most pieces solved within one turn,
then within two, then now — and keep the step-start pick unless strictly
out-reached. A pair waiting to be inserted or a block offset by one layer shows
up in reach while a placed count sees nothing, so ties mostly disappear and
memory stops being necessary. The pick is a pure function of (start state, live
state): **no-op drift 0**, by construction and asserted.

| late-solve accuracy | before | after |
|---|---|---|
| 2×2×2 (random target / easiest target) | 68% / 74% | 93% / 98% |
| 1×2×3 (random / easiest) | 56% / 76% | 83% / 91% |
| 2×2×3 (random) | 64% | 73% |

Visible switches per solve are about the same on 2×2×2 and 1×2×3; on 2×2×3 they
rise 4.1 → 5.9. **That is the open cost of this design.** I expected the extra
switches to be churn between "sibling" 2×2×3s sharing an already-built 2×2×2
(harmless — the coaching barely changes), but only ~0.3 of the extra 1.9 are;
the rest are real re-aims. A threaded variant cuts them to 5.0 but brings back
~7% no-op drift, i.e. the old fault. If 2×2×3 feels jumpy in hand, that's where
to look.

(Table figures come from the exploratory comparison; `placement-accuracy.ts`
with its own seed reproduces them within a few points: 93.5 / 78.3 / 71.8.)

**Things tried and rejected:** three-turn reach (+1–3 points for ~13× the cost);
placed-count first with reach as tiebreak (same accuracy, more switches);
threaded hysteresis on the reach key (fewer switches but 5–8% drift — the old
fault back); the stranded worktree fix (see Stranded work).

**Cost.** Reach uses facelet permutations read off the engine's own cube at load
(1 + 18 + 270 probes in one flat table): 0.35–0.75ms per move; measured 2–5ms per
move including the full re-render on a 1×2×3 step in the dev app. The step-start
anchor is memoized, and `idealLen`'s memo now keys on the mask in use so the first
move doesn't redo the 130ms 2×2×3 search.

**Harness.** `placement-check.ts` rewritten for the new contract: reach agrees
with brute-force engine turning; the pick is the anchor unless strictly
out-reached; no-ops never move it (asserted at every sampled state, placed pieces
or not); a finished block is always the pick. Mutation-tested: dropping the
anchor, the two-turn probes, or reintroducing threaded memory each fail it (129 /
105 / 795 mismatches). Runtime 58s vs 53s before.

**Behaviour change to know about.** Before the first move, the ideal now refers
to the step-start pick (the best-reaching block on the scrambled cube), not
always the canonical placement. Ties still go to the canonical, so on most
scrambles nothing visible changes. Tap-to-aim pins are unaffected. Grading never
depended on the pick — it scores the block you actually finished.

**Not verified:** feel on a real cube. The harnesses prove the pick follows the
simulated solver; whether it follows *Ian's* blockbuilding better needs hands.

## Done (2026-10-29) — Hold setting, colour-neutrality ladder, slices in the hand frame
Built after Ian's in-hand test of the slice fix. `src/hold.ts`, guarded by
`scripts/hold-check.ts` (in `check`; 10 684 checks, 0 mismatches; mutation: no
re-hold → 1289, always reconsider → 187).
- **Hold (Settings › Hold)** — replaces the White-top / Yellow-top (x2) toggle with
  top (white/yellow) × front (4 colours). Seeded once from the old `orient` key
  (yellow-top was blue-front). Display only; applies to every trainer except the Roux
  1×2×3 and EO trainers. `orientLabel` now names any rotation from its centres.
- **Roux 1×2×3 trainers hold by the block.** `b123L`, `course123` and `b123R` show the
  cube with the coached block at the bottom-left (`holdFor`), labelled by the block's
  own colours ("hold white-bottom / blue-left"), since after a slice the centres no
  longer say how you hold it. `eo123` keeps its own x2 view (its EO axis is model F/B).
- **Colour-neutrality ladder (Settings › Roux 1×2×3 · first blocks)**, Ian's rungs,
  each adding to the last (read as cumulative — confirm with Ian): blue left → blue or
  green → any side colour on white → + yellow bottom; a fifth **Any block** = the old
  accept-all-24. Default: blue left. `main.ts` `withRung` derives the 1×2×3 steps
  (cached, so identity-keyed caches hold); `b123R` rolls which first block to pre-build
  (`state.fbRoll`, an absolute index into `ALL_FB`, kept on retry) and targets the
  block opposite it (`bothBlocks`). 2×2×2 / 2×2×3 / Foundations targets untouched (Ian).
- **The hand frame (stage 2, partly).** `state.handFrame` re-holds the display on a
  **timed slice pair** through the block's axis (two opposite-sense turns ≤ 150 ms
  apart, `SLICE_PAIR_MS`), with the new frame read exactly from the state
  (`reholdAfterSlice`). Picture, highlights and hint names all go through the one
  display rotation, so they follow. Browser-verified on `b123R`: an M keeps the first
  block pinned bottom-left while the centres move exactly as in hand; finishing from
  an offset completes.
  - **Why timing, not pieces:** a piece-count rule (frame with most of the block in
    place) is exact for a real Roux solver, but the app's own routes are OUTER turns
    that imitate M with the block's face (L), and a hint-follower's L is reported
    exactly like an r. Measured: it re-held 37/60 hint-following FB builds and 20/25
    SB builds wrongly. Timing doesn't collide with hints (read at human pace).
  - **Not detected: wide turns.** r arrives as a lone L — indistinguishable from L by
    state or timing. Needs prerequisite 3 (routes that use r, so an L the app
    suggested as r can be read as r).
  - **Hardware:** the 150 ms window is an assumption (cubedex uses 100 ms on GAN).
    MoYu / QiYi slice timing is unverified — needs a cube in hand.
- **Follow-up (2026-11-25): what the app thinks you turned.** Ian's in-hand test
  passed (hold caption; an M re-holds; it "flickers on the R face but resolves
  correctly" — the R half is drawn before the L′ half lands and re-holds), but he had
  no way to see the moves the app read. Added `state.movesShown`: each solve turn
  named in the hold *before* it (`disp` at that moment), one token per reported turn,
  a timed slice pair relabelled to M / M′ / M2 (`reholdAfterSlice` now returns the
  slice too); `mergeTurns` combines neighbours for display (quarter-turn reports
  R R → R2). Shown live under the step meter (last 16) and as the review's "your
  solution". The review's ideal is now named in the step-start hold (it was renamed
  in the finishing hold, wrong after an M). hold-check: 1800 turns named as made, 0
  mismatches; dropping the relabel → 589. Browser-verified on `b123L`: M then M′
  cancels; two white-face quarters read D2; Try again with an M gives the same ideal.
  The flicker is left as is (Ian: resolves correctly); delaying a lone R for the
  slice window would remove it at ~150 ms latency on every R.
- **Also found (pre-existing):** the outer-turn `b123R` route often doesn't exist
  within the solver's depth 12 — 13/30 served cases (6/30 even over frames), so Hint /
  Show the route are blank and the rep stays out of Stats. A Roux second block needs M;
  this is prerequisite 3's strongest case.
- **Speed fix (`3eb8222`, deployed):** the planning verdict ranked every side 1×2×3 in
  every frame unbounded (~4 s at a finish); now bounded by the best so far (6–13 ms
  warm; the first finish of a session still builds 24 tables, ~2 s, as before).

## Done (2026-11-09) — Phase 2: first-block structures (merged to `main` 2026-11-25)
Run unattended at the master thread's request, after Ian's "Yes to SmartCube". Branch
only: nothing merged, pushed or deployed. Pure modules + harnesses; no UI change.

- **`src/fb-structures.ts`** — teoidus's vocabulary as masks on the block's own pieces,
  defined once on the display's bottom-left block and carried to any first block via
  `hold.ts`; judged with `frame.ts` (centre-less structures count joined anywhere, ones
  with the centre in any of 4 placements around it):
  - doubles: edge+centre (`ecD`, `ecF`, `ecB`), F2L pair = corner + middle edge
    (`pairF`/`pairB`), line block = corner + bottom edge (`lineBlockF`/`B`);
  - lines: 3×1 bottom `lineD`, 3×1 E line `lineE`; squares `squareF`/`B`; the block.
  - `presentStructures`, `disjointedPairs` (one outer or slice turn from formed),
    `flowchart` (the video's branch order → the approaches it points to).
  - **Approaches under fixed colour** fall out of how a square splits into two doubles:
    DL+C with an F2L pair (DL+C first = F2L-style, pair first = pair-first), or FL/BL+C
    with a line block (line block first = line-block square, E edge + centre first =
    E-line square); plus line + line. teoidus's E-line "treat it as DL, pretend you're
    colour neutral" builds a *different* block; for one fixed block it is exactly the
    E edge + centre joined to a line block.
  - `readApproach(states)` reads which approach a solve used: at the turn the square
    (or, for line + line, the block) forms, which halves stood just before and which
    formed first and stayed. Null if nothing was joined.
  - `bestForApproach` — the approach's best staged route: optimal to its first
    structure (placements within one move of the shortest), then to its square, then
    to the block. Each stage optimal for its own target (so not forced to keep the
    first structure — the route a follower of the approach has to beat).
- **`scripts/fb-structures-check.ts`** (in `check`, ~2 min): each structure covers
  exactly the named pieces; detection, disjointed pairs and the branch agree with an
  **independent geometric oracle** (home stickers as 3D points + directions under the
  24 proper rotations — no engine moves, masks or frames) on random and planted states
  for 8 blocks; built-by-construction solves read back as their approach; best routes
  reach the block and never beat the optimum. 12 183 checks, 0 mismatches. Mutation:
  no frames → 2676, approach order swapped → 24, `ecF` given the wrong pieces → 8.
- **`scripts/fb-flowchart-measure.ts`** (report, not a gate) — results below.

### Measured (2026-11-09)
1000 random scrambles (lengths: first 300).

#### 1. How often a feature is free

Video (50 of his solves): edge+centre 88%, corner+edge 66%, either 96%.

| first blocks | edge+centre pair | corner+edge pair | either | 3×1 bottom line | 3×1 E line |
|---|---|---|---|---|---|
| blue (1: white-bottom / blue-left) | 45% | 21% | 56% | 1% | 1% |
| bluegreen (2: any of) | 68% | 37% | 80% | 1% | 2% |
| white (4: any of) | 84% | 50% | 92% | 2% | 4% |
| dual (8: any of) | 92% | 74% | 98% | 4% | 4% |

#### 2. Which flowchart branch fires (fixed white-bottom / blue-left)

| branch | share |
|---|---|
| lineD | 1% |
| lineE | 1% |
| cornerEdge | 20% |
| edgeCentre | 35% |
| disjointed | 20% |
| fallback | 24% |

#### 3. Move counts (fixed white-bottom / blue-left, HTM, outer turns, 300 scrambles)

Block optimum (any route): mean 6.61.

| approach | mean best staged route | among the best (ties count for each) |
|---|---|---|
| F2L-style | 8.28 | 30% |
| F2L pair first | 7.82 | 48% |
| Line-block square | 7.69 | 52% |
| E-line square | 8.14 | 30% |
| Line + line | 7.72 | 52% |

Best approach vs the optimum: mean +0.44; equal in 60%.
Following the flowchart's pick vs the best approach: mean +0.62; as good in 55%, within 1 in 84%, within 2 in 99%.

(114 s for the move counts.)

**Reading it:**
- **The video's 88% / 66% / 96% fit a colour-neutral solver, not one fixed block.**
  For white-bottom/blue-left only: 45% / 21% / 56%. Any side colour on white: 84% /
  50% / 92%; dual (white or yellow bottom): 92% / 74% / 98%. teoidus was counting
  across several blocks. For the fixed-colour course, the flowchart lands on its
  fallback (no feature at all) about a quarter of the time — expectations should say so.
- **No approach dominates.** Pair-first, line-block and line + line are each among the
  best on about half of scrambles; F2L-style and E-line about a third. That is the
  course's premise holding up: a toolkit beats one habit.
- **The best approach is close to optimal**: +0.44 moves on average, equal in 60%.
- **Following the flowchart's pick costs +0.62** against the best approach: as good in
  55%, within 1 in 84%, within 2 in 99%. Good, not perfect — worth teaching as the
  default with "check the other approach when it's close".
- **Rerun with M and r (2026-11-26, Phase 1):** STM, outer turns + M + r, same 120
  scrambles. Block optimum 6.47 (was 6.61 HTM). Approaches: F2L-style 8.13 (29%),
  pair-first 7.63 (53%), line-block 7.55 (51%), E-line 7.98 (32%), line + line 7.59
  (48%). Best approach +0.45 over the optimum (equal 61%); flowchart pick +0.62 (as
  good 53%, within 1 88%, within 2 98%). Each approach is ~0.15–0.2 shorter, and the
  ranking is unchanged: M and r help a little everywhere, line + line no more than
  the rest. `fb-flowchart-measure.ts` now counts this way by default (`outer` for the
  old count).
- **Caveat (historical): HTM, outer turns only.** Routes don't use M or r until Phase 1; with them,
  counts drop and the ranking between approaches may shift (line + line in particular
  is a u2 / r-heavy approach). Rerun after Phase 1.

## Done (2026-11-26) — Phase 1: routes that move like Roux (merged to `main` 2026-12-27)
Ian: "Start phase 1". Built on branch `roux/moves` (`ad7a191`), reviewed 2026-12-10,
fixed on `roux/moves-fixes` 2026-12-15 (next section), and merged to `main` on
2026-12-27 after Ian's cube-in-hand test: "All four passed" (the test list at the end
of this section).

- **`src/notation.ts` — one vocabulary between routes and the cube.** Every translation
  between positional turns (what the hands do: R, M, r, named by position) and
  reported turns (outer faces only, named by centre — M arrives as R L′ and re-holds
  the cube by x′, r as a lone L and x) goes through it, read off the engine's own
  permutations:
  - `renameMove`/`rename`/`unrename` — the same turn in a re-held frame, slices and
    wide turns included. **The engine's `translateMoves` misnames slices** under
    half-turn rotations (M under y2 stays M; it should read M′): 36 of 45×24 cases,
    484 in the oracle's sweep. `orient.ts` toDisplayMoves/toModelMoves and
    `frame.ts` movesToFrame/movesFromFrame now go through notation.ts (identical on
    outer turns — checked, 0 differences).
  - `decompose`, `toReported` (a route → the reported turns per move and the hand
    frame after each), `partialReports` (half an M, a quarter of R2 — on the way,
    not off it), `walkReported`, and `startFollow`/`followTurn` (route following,
    below).
  - `ROUX_HELD` (outer + M + r) and `ROUX_SB_HELD` (R r U M), named as held with the
    first block bottom-left; `heldMoveSet` names them for the model.
- **Solver.** `StepSolverConfig` gains `heldMoves` (and `view`, the model → hands
  rotation). The 1×2×3 family searches `ROUX_HELD` (pd4, depth 12); `b123R` searches
  `ROUX_SB_HELD` at **pd7**, depth 16. `hold.ts resolveSolver(cfg, fb, hand)` renames
  them for the model against the block held and the **hand frame**: after an M the
  hands' U is another model face, so R r U M are other model moves. (Found in the
  browser: a re-planned second block contained F turns before the fix. The full set
  is the same in every hand frame; the second-block set is not.) `frame.ts
  cfgInFrame` renames a set per searched frame. `main.ts solverFor(s, mask, hand)`
  at every call site: 0 from the step's start (grading, planning verdict, scramble
  generation), `state.handFrame` from the live cube (hints, routes, walkthrough,
  lookahead). Scramble builds (b123R's pre-built first block) stay outer turns — the
  scramble strip is checked against reported turns.
  - Measured (20 scrambles, white-bottom/blue-left): first block ~0.1 s table,
    ~20 ms solve, mean 6.55 STM (outer: 6.65 HTM, ~40 ms). Second block: R r U M at
    pd5 burnt the 1e6-node budget (a null, worst 9 s); pd7 solves every case, ~10 ms
    mean, 75 ms worst, mean 9.9 STM. **The b123R "no route" bug is gone** (was 13/30).
  - **Table-cache bug fixed** in `engine-api.ts`: the key used the move set's
    *length*, so two different 24-move sets would have shared a pruning table.
- **Counting in STM.** `state.movesHeld`: each turn as your hands made it, positional,
  named for the model at the step's start (`rename(o, FRAMES[hand])`; a timed slice
  pair becomes one M via `unrename(slice, hold)`; a route move finished on a shown
  route becomes that move). Grading's `used`, the live meter and the pattern replay
  of "yours" read it (`mergeTurns(movesHeld).length`) — the same as HTM over
  reported turns for every other step. The pattern replay now replays the hands'
  moves (an M is a slice), in the frame that replay finishes in.
- **Route-aware hand frame (`followRoute`).** When a route is shown (a hint's next
  move, More help, Show the route) `state.follow` walks the cube along it as the cube
  reports it. A turn that finishes a route move relabels the turns it took as that
  move (an r that reported as L, a slow M, R R for R2) and takes the route's hold;
  leaving the route drops it. This closes the wide-turn gap left by `bf82bcb` for
  shown routes. Timing still catches slices off-route. **Not covered:** an r you make
  with no route on screen (reported exactly as an L).
- **Walkthrough.** Learn walks the route as reported (`walkReported`), re-holds the
  picture on its own slices and wide turns (`learn.hands`), and names the route in
  the hold it was planned in (`dispAt`). The old face-token `progressOver` couldn't
  see an M and was removed.
- **Typed moves** (the `gym.apply` test hook) go in as reported turns, so a typed M
  is R L′ in one instant (re-holds like a real slice) rather than a slice applied to
  the model, which moved its centres.
- **human-solve:** comfort (the D/B penalty) is judged in the hands' names via
  `cfg.view`. The build-then-extend **seam fix** prefers a stage-2 route that doesn't
  open on the layer stage 1 ended on (it used to read "U′ U", undoing the move that
  finished the milestone); `joinRoutes` merges only if every route does. The taught
  route is also **cut where the target is done in any frame** (`coachRoute`) — it
  could end with an L that only spins the finished block about its axis.
- **Guards** (all at 0 mismatches):
  - `scripts/notation-check.ts` — **new, written by a Fable 5.2 subagent** as an
    independent oracle (geometry: 54 stickers as position + normal, layer turns as
    quarter-turns of space; it never read notation.ts's function bodies). 144,824
    checks; 16/16 mutants caught (e.g. toReported never carrying the rotation:
    43,727). It found my brief's statement of toReported wrong (the route is in the
    model's names at its start, not the hands') and gated on the module's reading,
    which is how main.ts calls it.
  - `hold-check.ts` — the replayed tracker now includes `followRoute` and
    `movesHeld`; r turns in hand; 24 of the app's own routes (FB and SB, half shown
    once with slow slices, half hint by hint) followed on the physical cube to the
    target, the picture equal to the cube in hand throughout, each move shown and
    held as the route named it; 211 live re-plans (112 with the centres off) must
    stay in the step's move set. Mutants: no route following 3,490 (and the
    shown-route variant: picture ≠ hand), slice held under the wrong name 1,215.
  - `human-solve-blocks-check.ts` — no same layer twice in a row (the seam; the old
    behaviour is caught, 2–7 per run) and a Roux 1×2×3 family through resolveSolver.
  - `frame-check.ts` / `slice-scan.ts` resolve held moves (b123R's raw config is
    outer turns at pd7 — building that table ran `npm run check` out of memory).
- **Browser-verified** (dev server, `gym` hook): b123R route "R r2 U R M2 U r′ U R′"
  in 60 ms where there was none; the walkthrough follows it through both r's and the
  M2 to completion; six b123R and eight b123L routes followed straight off Show the
  route all complete, routes ending on their last move; the review reads e.g. "your
  solution 9 · ideal 9 — optimal" with r's named.
- **Open, for Ian:**
  - Taught routes are ~3.4 moves over the optimum (~3.9 before Phase 1, outer
    turns) — the build-then-extend design, not Phase 1. Phase 3's per-approach
    routes replace it for the course.
  - Comfort penalises D and B in the hands' names. Roux first blocks use B turns
    freely; judging comfort in model names gave shorter taught routes (+2.7 vs +3.4)
    but means nothing in a block-bottom-left hold. What's awkward for you in FB?
  - Course 1×2×3 bands (L1 ≤ 6 … L4 ≥ 11) now grade STM; the optimum dropped
    ~0.1–0.15, so the bands are effectively unchanged.
- **Test with the cube:** (1) b123R: Hint → More help until a next move is an r; make
  it; the move list should read r, the caption "centres off by a slice turn", and the
  next hint should be R/r/U/M. (2) Show the route on b123R and follow it all the way,
  slices at your normal speed — the list should match the route move for move. (3) An
  r on your own (no route shown) will read as L — expected. (4) Walk it through on a
  route with an M or r. **Result (Ian, 2026-12-27): all four passed.**

## Done (2026-12-10/15) — Phase 1 reviewed, nine bugs fixed (merged to `main` 2026-12-27)
An independent bug review of `roux/moves` before it went live (Ian's go-ahead,
2026-12-09), then one commit per finding on `roux/moves-fixes` (`775f3a2`…`ff105ce`).
The review ran a scratch copy of the real `main.ts` under Node against a simulated
cube that moves its centres on slices and reports only what a smart cube reports.
**Everything here was found and fixed on a simulated cube; Bluetooth timing is still
only as proven as the cube-in-hand test above.**

| # | What went wrong | Fix | Before → after |
|---|---|---|---|
| 1 | Second block: "Next move" gave up one turn from the end (the coaching frame could switch to one where R r U M can never finish) | `frame.ts homeFramed`: coach only where the first block is home (`775f3a2`) | 20 of 40 solves gave up → 40 of 40 finish |
| 2 | Walk it through: a slice or wide turn made the wrong way lost the hold, and the walk could not be finished | `hold.ts walkTurn` (`6f5b73b`) | 2 of 77 finish → 77 of 77 |
| 3 | Walk it through looped on some first-block routes, every turn right | `notation.ts walkReported` looks from where you were last seen, forward first (`3d5b16e`) | 98 of 100 finish → 100 of 100 |
| 4 | "Next move" pressed turn after turn went back and forth (**also on the old live site, and worse: 58 of 80**) | Hints come from one remembered route while the cube stays on it (`planRest`/`restOf`, `e21b7af`). **Every block trainer, not only Roux** | 65 of 80 finish → 80 of 80 |
| 5 | Following "Show the route" could turn the picture the wrong way and miscount | `followTurn` walks from the follow's own position (`dcc74b4`) | 216 of 240 → 240 of 240 |
| 6 | After a "Next move" hint the hidden rest of the route misread your own turn | Only the moves on screen are followed; a quick slice hands its first half back to the timed pairing (`bf6e270`) | 54 of 82 → 82 of 82 |
| 7 | Second-block solver tables: ~47 MB per first block, never freed (~1 GB at "Any block") | `frame.ts homeFrames`: whole-solve searches look only where the first block is home (`32691a6`). **Reduced, not removed** — tables are still kept until the page closes | 5 tables per first block → 2; 47.1 MB → 5.5 MB |
| 8 | Some first-block routes held two or three moves that only turn the whole cube over (`L r'`) | `notation.ts dropRotations`, used by `human-solve.ts routeInFrame` (`f1138cc`) | 7 of 300 routes → 0 |
| 9 | The move count had changed for every trainer (R U U′ R′ counted 0, not 2) | `notation.ts countTurns`: the old count restored; a slice still counts 1 (`ff105ce`) | 159 mismatches against the old count → 0 |

- **Guard:** `scripts/roux-coach-check.ts`, in `npm run check` (about 70 s), one
  section per finding. Where it can it calls the app's own code — which is why
  `routeInFrame`, `homeFramed`, `homeFrames`, `walkTurn`, `planRest`/`restOf`,
  `dropRotations` and `countTurns` moved out of `main.ts` into modules. What is left in
  `main.ts` (follow and hold bookkeeping, the walkthrough re-plan, the hint loop) is
  **replayed** in the harness, as in `hold-check.ts`.
- **Trap (why the first harness missed all nine):** a harness that replays its own
  copy of `main.ts` logic proves the copy. `hold-check.ts` followed 24 routes in one
  turning style and never ran a walkthrough or a hint loop. **If the follow/hold/
  walkthrough code in `main.ts` changes, change the replay in `hold-check.ts` and
  `roux-coach-check.ts` with it** — or better, move the logic into a module first.
- **Not fixed (known limit):** an r made with no route on screen reads as L. On the
  second-block drill that costs more than it sounds, because r is a quarter of its moves.
- **Open, for Ian:**
  - Three further cube-in-hand checks the fixes ask for, not yet reported: (a) in Walk
    it through, turn the route's M or r the wrong way — it should re-plan in the right
    hold; (b) after a "Next move" hint, turn a quick M of your own — it should list as
    M; (c) how far apart the two halves of a real slice arrive (fixes 2 and 6 lean on
    the 150 ms window, `SLICE_PAIR_MS`).
  - The move count (9): the old count is restored, so a take-back undone in reverse
    still costs its moves. Net moves instead? Change `countTurns` and section 9.
  - Fix 4 changes "Next move" on the 2×2×2 and 2×2×3 trainers too. Limit it to Roux?
  - Fix 8 shortens about 2% of first-block routes by two or three moves; the comfort
    ranking was not re-run on them.
  - Memory (7) was measured under Node only; "Any block" is untried on an iPad.
- The full review and fix reports (`docs/review-roux-moves-2026-12-10.md`,
  `docs/fixes-roux-moves-2026-12-15.md`) are on the Mac, untracked — not in the repo.

## Plan of action (2026-11-05) — Roux moves, the first-block course, and an optional AI coach
Ian asked to revisit AI coaching (removed in `6090c39`, "Remove the AI coaching hook";
`src/coaching.ts` is recoverable from `6090c39^`: a browser-direct Anthropic call with
the key in localStorage) and for one plan covering everything outstanding.

### The AI stance
- **The engine stays the brain; the AI is only the voice.** Language models are
  unreliable at cube spatial reasoning: they invent moves, piece positions and move
  counts. So the AI never generates moves, never judges a solve and never decides
  what counts. It turns facts the app has already computed into explanation.
- **It is only as good as the facts.** For Roux first blocks the facts that matter
  (which approach you used, which pairs and lines were free, the best route per
  approach) don't exist until phase 2. An AI added now would have little true to say.
  Petrus / 2×2×2 already have facts (pattern vocabulary, placement verdict), so a
  small trial can run there first.
- **Where it pays:** the post-solve debrief, a free-form "ask the coach" in the
  review, and a periodic progress review from Stats. **Not mid-solve:** eyes are on
  the cube, and reading a paragraph then is the wrong ask.
- **Cost and access (checked 2026-11-05):** DeepSeek's API is OpenAI-compatible
  (`https://api.deepseek.com`) and answered a CORS preflight from
  `https://ajgdsn.github.io` with that origin allowed, so the static site can call it
  directly, no server. `deepseek-flash`: $0.30 / M input (cache miss), $1.20 / M output
  at peak, half off-peak. A debrief is roughly 2k tokens in and 300 out, about $0.001.
- **Key safety:** every Pages project on the account shares the `ajgdsn.github.io`
  origin, so any of them can read a key in localStorage. Use a key made for this app
  only, with a small balance or spend limit. The key is entered in Settings, stored
  through `storage.ts`, and never committed.
- **Provider-agnostic:** one OpenAI-format client with base URL / model / key settings
  covers DeepSeek, OpenAI, OpenRouter and a local Ollama. DeepSeek also serves an
  Anthropic-format endpoint. Off by default; the app works fully without it.

### Phase 0 — answers from Ian (no code)
- In-hand test of `bf82bcb`: does an M re-hold the hint names, and does a slow R then
  L′ leave them alone? If an M is missed, send the Settings event log: the slice-pair
  window (`SLICE_PAIR_MS`, 150 ms) needs the real timing.
- The 2×2×2 that wasn't recognised: did the screen show the block finished?
- Colour-neutrality rungs: cumulative (as built), or each practised on its own?

### Phase 1 — routes that move like Roux (prerequisite 3) — BUILT 2026-11-26, reviewed and fixed, merged 2026-12-27 (see Done)
1. A Roux move set for the 1×2×3 family (outer turns + M + r; SB drill U R r M).
   Check pruning cost at the current depths. `src/engine/` stays untouched.
2. Count in STM for this family: ideal, course bands, grading, so your M costs one move.
3. One vocabulary between routes and the cube: a route's M is the reported R L′ plus
   a frame change. Learn's wrong-turn check, the next-move hint and lookahead all
   compare through it.
4. Route-aware hand frame: when the app suggested r and the cube reports L, it was an
   r. This closes the wide-turn gap left by `bf82bcb`. Log M rather than R L′.
5. Fixes that come with it: `b123R` often has no outer-turn route within depth 12
   (13/30 cases); the `humanSolveFromState` build-then-extend cancelling seam
   ("R′ R …").
6. Guard: a harness that applies slice-bearing routes as the cube reports them and
   requires the target done, plus hold-check extended to r.

### Phase 2 — first-block structures (prerequisite 2) — BUILT 2026-11-09, merged 2026-11-25 (see Done)
1. Detect the flowchart's features on any cube state: corner+edge pairs, edge+centre
   pairs, 3×1 D lines, 3×1 E lines, disjointed pairs (one move from joined). Each is
   checked against a brute-force oracle harness at 0 mismatches.
2. Approach inference: which approach a solve used, from the stage completed first.
3. Best route per approach (optimal to the first stage, then on to the block).
4. Measure the flowchart against the best block, and the video's frequencies, for the
   fixed white–blue block.

### Phase 3 — the Roux first-block course
The lessons from "Planned (2026-10-27)", with the learner-review gates (approach used
+ within N moves of that approach's best; inspection gate from coached; per-approach
best in every review):
1. Recognition: find the features, pick the best start, estimate its move count.
2. Placement test (baseline) + refinement of F2L-style.
3. F2L pair first.  4. Line-block square.  5. E-line square.
6. Line + line (niche).  7. Flowchart inspection drill.  8. First block into second.

Seeds: the video's own scrambles (credited) as observe examples, plus harvested
cases where each approach is clearly best.

### Phase 4 — the AI coach (optional layer)
- **4a, the plumbing and a trial on Petrus / 2×2×2 (can start any time):** client +
  Settings (provider, model, key, a test button, running cost); a deterministic
  **facts packet** (step, hold, the case label, your moves vs the ideal, patterns,
  placement verdict, inspection time); an output guard that rejects or strips any move
  sequence not in the packet; a **Debrief** button in the review.
- **4b, the Roux debrief (after phase 2):** the packet gains approach used vs best,
  features available at the start, and per-approach best. Example aim: "a free pair
  was waiting at the front; pair-first did it in 7, you took 11 via the edge".
- **4c, ask the coach:** a question box in the review, answered from the same packet.
- **4d, progress review:** from Stats and lesson history, what to practise next.
- **4e, maybe:** spoken debriefs through the browser's built-in speech (free), so
  your eyes stay on the cube.
- **Guard:** fixed packets with a recorded model reply run through the output guard in
  `check`. Live calls cost money, so they never run in CI.

### Order
Phase 0 → 1 → 2 → 3, with 4a whenever Ian wants a feel for it and 4b–4d after phase 2.

## Planned (2026-10-27) — Roux first-block course (design, for Ian's review)

Built on teoidus, *Finding an Efficient First Block in Inspection*
(https://youtu.be/0Cq3YDud1dA) and its hand-drawn flowchart: learn a toolkit of
first-block approaches, then use inspection to spot which one the scramble favours.
This is the "1×2×3 Foundations track" from the roadmap. Nothing is built yet.

### Ian's decisions (2026-10-27)
- **Fixed colour first:** yellow top, red front, so the first block is white/blue
  on the left. Colour neutrality is a later rung, once that is mastered.
- **Order:** bottom-up as below; adjust after trying it.
- **Line + line** gets a full lesson, flagged as a niche technique.
- **Slice turns must work everywhere**, not just in this course (prerequisite 1).
- **Fold in the learner review (2026-10-28):** Ian accepted the changes below.

### Learner review (2026-10-28) — what the design was missing
Reviewed from the seat of the course's real audience: someone who knows Roux basics,
solves in about a minute and builds the first block as "DL edge + 2 F2L pairs". The
content (toolkit, order, video as the source) was right; what the plan lacked was
pressure to *change*: fewer moves, planning in inspection, and turning like a Roux
solver. Without these, that learner passes every lesson with the habit they came in
with. Folded into the sections below:
1. **Routes must move like Roux** → prerequisite 3. The block solver uses outer turns
   only (`BLOCK_MOVES = MOVESETS.RUFLDB`, `steps.ts`), so every route, observe example
   and walkthrough avoids M and r — teaching the F2L habits the course exists to
   replace.
2. **The screen must match the hands** → stage 2 of prerequisite 1 is now a
   prerequisite of the course, not polish. Guided phases narrate move by move; after
   one M, "B" means the learner's top face and they are lost on the first slice.
3. **Gate on approach and efficiency, not completion.** Foundations counts any
   completion with helpUsed < 3 and logs move counts without gating (`lessons.ts`).
   This learner can already build a first block, so each lesson also gates on (a) the
   inferred approach being the lesson's own, and (b) moves within N of that
   approach's best for the scramble (N per lesson, tuned in hand).
4. **Plan in every lesson, not only at the end.** The inspection gate is on from the
   coached phase onwards: plan at least stage 1 before turning (the square once
   independent), record inspection time with an optional 15 s limit, and flag pauses
   mid-solve.
5. **Lesson 2 becomes a placement test.** F2L-style is what the learner already does,
   probably inefficiently; a full four-phase lesson (11+ reps) is a chore. Instead:
   five scrambles that measure moves and inspection against the best possible (the
   learner's baseline, kept for later comparison), then a few refinement reps on the
   efficient version (DL edge in ≤ 2 moves, pairs inserted with r/M, no rotations).
6. **Recognition includes counting.** Inspection asks "which feature is closest and
   is it the best start?", not just "is there one?". The recognition lesson asks for
   the best feature and an estimated move count, then shows the true count.
7. **Every review shows the best route per approach**, not only lesson 7's: "you took
   11; pair-first did it in 7" is what changes habits.
8. **Finish into the second block.** A closing rep: first block then straight into
   SB without stopping (builds on `b123R`), since the FB→SB transition is where a
   sub-minute solver loses time.
9. **Honest frequencies.** The video's 88% / 66% / 96% probably assume some colour
   neutrality. With only the white–blue block, the fallback branch fires more often;
   the flowchart measurement reports fixed-colour numbers.

### Prerequisite 1 — slice and wide turns (blocks every Roux lesson)
A smart cube only reports outer-face turns, by centre identity: M arrives as R L',
r as L, u as D, and the next turn is named by whichever centre now sits on that side.
The app's model keeps its centres fixed, so after one M or r a finished first block
reads as **not solved, 0/5 pieces placed**. That was measured from a real built block
(scratchpad probe, 2026-10-27); progress, hints and the ideal all go with it. The
video's line + line examples use r, u-wide and S', so M, E **and** S all matter.

Proposed rule: judge each target relative to **its own centres**. It counts as solved
if a whole-cube rotation that leaves those centres in place makes it solved.
- Side 1×2×3 (one centre): the 4 rotations about its axis, i.e. any M offset.
- 2×2×2 and 2×2×3 (centres on two or three faces): identity only, so these trainers
  are unchanged.
- Centre-less structures (pairs, 3×1 D lines) need their own rule; see prerequisite 2.

The rule goes in ONE shared check used for solved, progress, the block pick, hints
and the ideal, with an oracle harness at 0 mismatches.

**Scan done (2026-10-27): `scripts/slice-scan.ts`** (a measurement, not in `check`).
It builds every target from `steps.ts` plus the lesson steps (15 in all), applies 29
physical slice, wide and arrow turns with the engine's real slice moves, re-holds the
result with centres home (what the cube reports), and compares the app with the cube
in hand. Controls (U, R) agree. Today the app is wrong for:
- **1×2×3 L (`123L`, also course123 and the free drill):** M, M', M2, r, r', r2, M' U.
  Every sample fails: the block is intact in hand.
- **Roux second block (`123Rd`):** M, M', M2, M' U. SB drills are all M moves, so this
  is the worst one.
- **1×2×3 + EO (`eo123`):** M2, r2. A quarter M changes F/B EO in hand too, so the app
  is right there.
- **2×2×1 (lesson):** S, b, and E/u for one of its two placements.
- **Pair (lesson, no centres):** E, S, u, b and some M/r. *Semantics question for Ian:*
  is a joined pair that has drifted off its centres still "the pair"? The proposed
  rule, and the in-hand oracle, say yes.
- Unaffected: every 2×2×2 and 2×2×3 target, EO, EOLine, EOCross and 2×2×3 + EO,
  including the arrow M' U M.

The proposed rule matched the cube in hand on **every** row (0 wrong).

**Built (2026-10-27): `src/frame.ts`.** Ian's pair call: a joined pair counts
wherever it sits ("the extra move to put it back is the user's inefficiency").
- **Judging.** Each target has allowed frames: rotations fixing its own centres,
  plus keeping F/B on F/B for EO targets. 2×2×2, 2×2×3 and the EO family get only
  the identity, so their behaviour is unchanged. 1×2×3s and 2×2×1 get 4 frames,
  1×2×3 + EO gets 2, and the pair gets all 24. These feed completion, scramble
  rejection (no case that is already solved in some frame), the course-band optimal,
  the ideal count, grading's optimal (shortest over frames), and the planning
  verdict's per-placement optima.
- **Coaching.** The placement pick (`activeFramed`) chooses a candidate *and* a
  frame. It is still reach + anchor, and frame-0 entries come first, so ties never
  re-hold. Progress, flash, hints, the lesson coach, lookahead and Learn's
  segment/role notes all work on the cube re-held in that frame. Results leave
  through three doors back to the model: moves (`movesFromFrame`), highlights
  (`faceletToModel`), and pieces (located by colour, so no translation needed). The
  cube view itself is unchanged: it still draws the model. A pair is complete in any
  frame, but its coaching stays in frame 0, so hints don't chase whichever rotation
  happens to line pieces up.
- **Grading.** Grading replays the user's solve in the frame they finished in, and
  the taught route in the frame it was planned in. The review shows both in the
  model's move names.
- **Guard.** `scripts/frame-check.ts`, now in `npm run check`, checks three things:
  the renaming and facelet tables against the engine; 960 target verdicts against
  the cube in hand (15 targets × 32 physical turns); and that the framed pick lands
  on a solved candidate. It is mutation-tested: the old identity-only rule gives 70
  mismatches.
- **Verified in the browser** on `b123L`: build partway, do an M (R L'), and
  progress holds. Finish, and the step completes with the block a slice turn off the
  centres. The review's ideal (5) and the user's solve both check out as building
  the blue–white block.
- **Not verified:** a real cube in hand.
- **Behaviour changes worth knowing:**
  - The 1×2×3 ideal and course bands can be one move shorter, when the identity
    optimal ended in a turn of the block's own face.
  - The pick may coach toward a block that is offset from the centres even before
    any slice turn, if that one strictly out-reaches the others. That's correct for
    Roux, and it's invisible apart from the route.
- **Pre-existing, seen while testing:** `humanSolveFromState`'s build-then-extend can
  emit a cancelling seam (stage 1 ends U', stage 2 starts U → "R' R …" in model
  names). Not caused by frames; worth its own fix with
  `human-solve-blocks-check`.
- **Stage 2, PARTLY BUILT 2026-10-29** (see "Done (2026-10-29)"): the 1×2×3 trainers
  draw and name moves in the hand frame, re-holding on timed M pairs. Still to do: wide
  turns (r) — needs prerequisite 3 — logging M rather than R L', and counting a slice
  as one move (STM).

**Prior art: cubedex** (github.com/poliva/cubedex, MIT, by the author of our BLE
library; read at `398add9`, 2026-10-27). In `src/lib/smartcube-parity.ts`:
- It pairs opposite-face turns arriving within 100 ms into a slice (R L' → M,
  U D' → E, F' B → S).
- It then tracks the implied whole-cube rotation and renames later reported faces into
  the held frame, so a B after an M shows as U.
- It disables this when the cube's gyro is in use.

That solves cubedex's problem: an alg trainer matching your moves against notation
written with M. It's a timing heuristic, and it holds back every face turn up to
100 ms waiting for a partner. For our state-based targets, the rotation-tolerant
check above is the right tool: it needs no timing, and M versus R L' doesn't matter
to it. The cubedex idea is worth borrowing for display and notation only: draw the
net in the held frame, and log M rather than R L'. Relabel the pair retroactively
when the second turn lands rather than delaying the first.

**EO is already right through M moves.** Ian's case: set up 4 bad edges as the Roux
"arrow" and flip them with M' U M. The cube reports this as R' L F R L'. It flips 4
edges in the model's F/B EO and equals the physical state exactly (engine-verified).
EO measured against the green/blue centres is therefore tracked correctly. The risk is
only while an M offset is still open, mid-trick: masks that include M-slice centres,
such as EOLine's, would misread until the closing M.

### Prerequisite 2 — structures that have no centre
Corner+edge pairs, 3×1 D lines (corner-edge-corner) and disjointed pairs (one move
from joined) aren't fixed-position masks. They count as "joined correctly to each
other, wherever they sit", generalising `isPairJoined` (`patterns.ts`) to lines.
Edge+centre pairs and 3×1 E lines (edge-centre-edge) carry a centre, so they follow
prerequisite 1. Move counts to a centre-less stage come from solving each placement
and taking the minimum, as the block pick already does.

### Prerequisite 3 — routes that move like Roux (learner review, item 1)
Routes, observe examples, walkthroughs and the per-approach "best" must be allowed M
and r (and count them in STM, with stage 2), or the course teaches outer-turn F2L
habits. Work involved:
- A Roux move set for the 1×2×3 family (outer turns + M + r at least; E/S/u only if
  line + line needs them). Check what the engine's `MOVESETS` offers and the pruning
  cost at the current depths; `src/engine/` stays untouched.
- Solver output then contains slices, but the model only ever sees outer turns. Any
  comparison of a learner's moves against a route (grading, guided "next move",
  lookahead) must compare in one vocabulary: either pair the learner's R L' into M
  (stage 2) or expand the route's M into R L' plus a frame change.
- Move counts: ideal, course bands and the new efficiency gate switch to STM for this
  family, so a slice the learner makes costs one move, like the route's.
- Guard: extend `frame-check` (or a new harness) so slice-bearing routes, applied as
  the cube reports them, still complete the target.
- **Measured 2026-10-29, raising the priority:** with outer turns only, the Roux
  second block often has no route within depth 12 (13/30 served `b123R` cases), and
  outer routes turn the first block's face to imitate M — which also blocks reading
  r from the cube (see "Done (2026-10-29)"). Route-aware hand tracking (the app
  suggested r, the cube reported L → it was r) lands with this.

### Lessons (Foundations model: observe / guided / coached / independent)
Each approach is an ordered list of stages. The app infers which approach you used
from the stage you complete first, and logs it. **Gates differ from Foundations**
(learner review, items 3–4): a success needs the lesson's own approach AND a move
count within N of that approach's best; the inspection gate is on from coached
onwards; every review shows the best route per approach (item 7).
1. **Recognition:** tap to find edge+centre pairs, corner+edge pairs, 3×1 lines and
   disjointed pairs on real scrambles — then pick the best starting feature and
   estimate its move count; the app shows the true count. The flowchart's actual
   skill.
2. **Placement test + refinement (was "F2L-style"):** DL edge → F2L pair → square →
   F2L pair, the fallback, ~10–11 moves at best. Five scrambles measure the learner's
   moves and inspection against the best (stored as their baseline), then a few
   refinement reps on the efficient version: DL edge in ≤ 2 moves, pairs inserted with
   r/M, no rotations. Short, not a full four-phase lesson.
3. **F2L pair first:** free pair → its DL edge → square → last pair. ~7 moves.
4. **Line-block square:** D-layer corner+edge + edge+centre → square → last pair
   (D / u-wide inserts).
5. **E-line square:** an E-slice edge+centre treated as DL. A colour-neutral
   reframing, so introduce it gently under the fixed-colour rule.
6. **Line + line** (niche): 3×1 D line and 3×1 E line in either order, joined with
   u2. Needs prerequisite 1 on the E axis.
7. **Inspection drill (the flowchart):** the app detects the flowchart's features
   (3×1 line block → 3×1 line → corner+edge pair → edge+centre pair → disjointed pair
   → fallback) and so knows its branch. After the attempt, show your approach, the
   flowchart's pick and the solver's best per approach. Compare against the lesson 2
   baseline.
8. **Into the second block:** first block, then straight into SB without stopping
   (built on `b123R`'s target). Grades the transition pause as well as both blocks.

### Data
- Seeds: harvest scrambles where each approach is clearly best (per-approach optimal
  = optimal to the first stage, plus optimal from there to the block), in the style
  of `scripts/harvest-lessons.ts`. The video's own scrambles (pastebin TnZyxeAJ,
  three per approach) make credited observe examples, so the learner can watch
  teoidus solve the same one.
- Measure the flowchart: how close does following it get to the best block? Also
  recompute the video's 50-solve frequencies (88% edge+centre pair, 66% corner+edge
  pair, 96% either) exactly — for the fixed white–blue block, which will fall to the
  fallback more often than the video's numbers suggest (learner review, item 9).

### Open
- Confirm white/blue-left is what "yellow top, red front" means for the first block.
- Display while an M offset is open: the net is drawn in the model frame, so it
  differs from the cube in hand until the offset closes. Now scheduled as stage 2,
  a course prerequisite.
- Efficiency margin N per lesson, and whether the 15 s inspection limit is on by
  default: tune in hand.
- Build order: prerequisites 1-stage-2 and 3 first, then the lessons.

## Remaining — TODO

### H2 step 5 — `view/` extraction (deferred; NOT a pure move)
The ~18 `buildXxx()` panel builders in `main.ts` are bound to module-scope
`state`, `render()`, `cube` and dozens of handlers. Extracting them needs a
**state-context refactor first** — lift `state`/`render`/`cube`/the handler set
into a shared module that both `main` and `view/` import. Behaviour-risky (not a
pure move), so left as a deliberate follow-up.

### Low priority (from the audit)
- Match build targets: vite `es2020` vs tsconfig `ES2022` (`vite.config.ts`).
- Enable `noUnusedLocals` / `noUnusedParameters` (auto-catches orphaned imports;
  exclude `src/engine/`).
- Gate the `window.gym` debug hook behind `import.meta.env.DEV`.
- A `noUncheckedIndexedAccess` pass (~84 fixes; worthwhile for index-heavy code).
- `npm audit`: esbuild/vite **dev-server-only** advisory; fix is a Vite major — defer.

### Stranded work — resolved 2026-10-27
The uncommitted placement fix in `.claude/worktrees/hungry-shaw-506939` was
reviewed, measured (drift only ~19% → 10–15%, accuracy slightly worse), superseded
by the reach pick, and the worktree and its branch removed with Ian's OK.

A second worktree, `.claude/worktrees/practical-morse-7ea324`, is clean and on a
detached HEAD at `a7202de`; nothing to rescue there.

### Method / feature roadmap (Ian's, longer-term)
- Roux LSE-EO needs a separate **M/U engine EO axis** (engine EO is F/B only) — the
  main blocker for a real Roux path.
- EOLine / EOCross: the cross/line completion targets the WHITE (model-U) face —
  built on the bottom of the yellow-top solve view (a standard white cross, yellow on
  top). Previously it required the cross on the yellow (D) face, so a white cross with
  EO done was never recognised. Detection (eo-axis.ts), optimal, ideal-target highlight
  (steps.ts canonical masks) and the hold text were all moved to the white face. The
  side AXIS is free: solve R/O or G/B, whichever is easier, and the program reads which
  off the finished cube (detectSolvedEoAxis) — but the cross/line pole is fixed to white
  (Ian's confirmed convention; we do NOT also accept a yellow cross). Guarded by
  `scripts/eo-cross-axis-check.ts` in `npm run check`.
- 2×2×3 + EO (unified APB/Petrus): one EO trainer (`eo223`) replaces the old
  `eo223L`/`eo223B`. Geometry in `src/block-eo.ts`: ONE canonical model target — a
  2×2×3 on WHITE (yellow-top / white-bottom) + the F/B orbit — and a **Method** setting
  (Settings › "2×2×3 + EO · method", default Petrus) that only picks the DISPLAY: APB
  (`x2` view) shows the block bottom-left / F-B moves; Petrus (`x2 y`) shows it
  bottom-back / R-L moves — same solve, notation transposed through the existing
  `disp()`/`toDisplayMoves` path. Each scramble rolls one of 4 whole-cube-`y`
  orientations (a random long-side colour); the app KNOWS the roll, so detection is one
  determined mask (`isBlockEoSolved`, colour-identified) — not "accept any". State:
  `state.blockEoOrient`; module `block-eo.ts` (`blockEoTarget`/`blockEoDisplayRots`/
  `blockEoAxis`); main.ts branches gated by `isBlockEo`. Guarded by
  `scripts/block-eo-check.ts` in `npm run check`.
- **Journey category REMOVED (2026-07-12).** A complete method journey needs
  the algorithmic last layer (CMLL/ZBLL/OCLL+PLL/…), which is explicitly out of
  this app's mission (see CLAUDE.md — not an algorithm trainer) and already
  well served elsewhere. The one distinguishing value it had — practising the
  transition between steps without resetting — is real but better delivered
  later as a feature ON Blocks/EO (chain into the next step without a reset)
  than as a separate, permanently-incomplete category. Cut: the `petrus`
  Journey trainer, the `Journey` category, `STEP_PETRUS_EO`/`MASK_223_EO`,
  `buildJourneyPanel`, and the orphaned `scripts/petrus-eo-check.ts` probe
  (a pre-registry exploration script, never wired into `npm run check`/CI).

---

## Guardrails (also in CLAUDE.md)
- **Don't edit `src/engine/`** (vendored, MPL-2.0) beyond import paths.
- **Grep `scripts/` before deleting any "unused" symbol** — it may be an oracle.
- **Keep every harness at 0 mismatches**; add one when adding a non-trivial algorithm.
- **Don't pipe `tsc` through `head`** (SIGPIPE undercounts errors) — redirect to a file.
- **BLE can't be tested without hardware** — verify cube changes live with the
  in-app event log; don't ship blind BLE changes. A green harness proves the units,
  not the behaviour (see the 2026-08-22 revert). Two specifics learned there:
  **the library already recovers missed GAN moves** from the cube's own history via
  the move serial, so never bridge from a facelet snapshot to do the same job; and
  reconciliation differs per protocol, so it must never be applied globally.
- All `localStorage` access goes through `src/storage.ts`.
