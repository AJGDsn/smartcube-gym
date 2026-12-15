// Harness for the Roux coaching fixes of 15 Dec 2026 (docs/review-roux-moves-2026-12-10.md).
//
// Each section plays the part of someone using the app the way the review's
// simulated user did, on the app's own planning code (human-solve.ts routeInFrame,
// placement.ts, frame.ts, notation.ts), with main.ts's glue between them replayed
// as thinly as it can be. The cube in hand is the oracle: every turn is made on a
// physical cube (slices and wide turns move its centres) and the app is told only
// what a smart cube reports.
//
//   1. Second block, "Next move" pressed turn after turn, each hint made as shown:
//      every solve gets a hint at every turn and finishes. (Review finding 1: the
//      coaching frame tied with one in which the first block is not home, and
//      R r U M can never finish there — "Nothing to suggest" on the last turn.)
//   2. Walking a route turn by turn (Walk it through, Show the route): routes with
//      the shapes that pass through an earlier-looking position — `L r'`, `L2 r2`,
//      `L2 r`, `L r L2` — are walked forward one reported turn at a time, and 100
//      first-block walkthroughs followed exactly as the pane says must all finish.
//      (Finding 3: the walk took the first matching position from the start, went
//      back to it, and asked for the same moves for ever.)
//   3. "Walk it through" with one slice or wide turn of the route made the wrong
//      way (M' for M, r' for r), slowly or quickly, or a quick M of your own where
//      the route wanted an outer turn; then doing exactly what the pane says. The
//      picture must stay the cube in hand and the walkthrough must finish.
//      (Finding 2: the re-plan kept the old hold, so every move after was named
//      for the wrong hold and the walkthrough never finished.)
//   4. First block, "Next move" pressed turn after turn, each hint made as shown:
//      every solve finishes within 40 hinted moves. And notation.ts restOf (the
//      rest of a remembered route from part-way) reports exactly as the route's own
//      tail. (Finding 4: re-planned from the middle, the two-stage route could
//      begin by undoing the turn just made, and the coaching frame could flip, so
//      the hints went U U' U U' … for ever.)
//   5. "Show the route" on a first block, followed exactly in four turning styles
//      (slice halves quick or slow, right or left half first, half turns whole or
//      as two quarters): the picture is the cube in hand after every move, and the
//      move list and the record grading counts are the route, move for move.
//      (Finding 5: following took the first matching position from the start, so
//      after `L r'` it went back, drew the old hold, and miscounted the moves.)
//   6. Your own turn after a route on screen: (a) a "Next move" hint made, then a
//      plain turn of your own on the face its hidden next move (an r) reports;
//      (b) a second-block hint made, then a quick M of your own where its hidden
//      next move was R; (c) "Show the route", and a quick M where it wanted an
//      outer turn on the block's axis. The picture and the record grading replays
//      must be the cube in hand, and the M recorded as M. (Finding 6: the whole
//      route was followed after a one-move hint, and a turn the route had named
//      could not pair with the next as a quick slice.)
//   7. Second block, four first blocks (the "Any left" rung), each served a few
//      times: the ideal count and grading search (main.ts idealLen / grading) and
//      a few hints must build at most two solver tables per first block, and the
//      shortest solve must be the same as over every frame. (Finding 7: tables
//      were built for all four frames, three of which can never hold an answer —
//      about 47 MB each per first block, kept until the page closes.)
//   8. First-block routes ("Show the route" from 300 scrambles) contain no stretch
//      of two or more moves that only turns the whole cube over, and still build
//      the block. (Finding 8: `L r'`, `L r L2` and the like — wasted moves, counted,
//      and the trigger of findings 3 and 5.)
//   9. The move count (grading and the live meter): on outer turns it equals the
//      old HTM count, which only combines a run of one face in a row — so R U U' R'
//      counts 2, not 0 — and a slice counts once. (Finding 9: the new count
//      cancelled nested take-backs on every trainer, while its comment said it was
//      identical to the old one.)
//
// Usage: npx tsx scripts/roux-coach-check.ts

import {
  applyMove, applyMoves, faceletString, newSolved, solveFromState, solverTableCount,
  type Cube3x3, type Cube3x3Mask, type Move3x3, type RotationMove,
} from '../src/engine-api.ts';
import { routeInFrame } from '../src/human-solve.ts';
import { FRAMES, framedCandidates, homeFramed, homeFrames, isTargetSolved, movesFromFrame, solveInFrames, type Framed } from '../src/frame.ts';
import { ALL_FB, SLICE_PAIR_MS, bothBlocks, holdFor, isSlicePair, reholdAfterSlice, resolveSolver, walkTurn, type PrevTurn } from '../src/hold.ts';
import { activeFramed, anchorFramed, canonicalIndexIn } from '../src/placement.ts';
import { countTurns, followTurn, planRest, renameMove, restOf, startFollow, toReported, unrename, walkReported, type Follow, type Plan } from '../src/notation.ts';
import { rotatedFacelets, toDisplayMoves } from '../src/orient.ts';
import { TRAINERS, type StepDef } from '../src/steps.ts';

let mismatches = 0, checks = 0;
const check = (ok: boolean, msg: string) => { checks++; if (!ok && mismatches++ < 20) console.log('  MISMATCH', msg); };

let seed = 20261215;
const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const FACES = ['U', 'D', 'L', 'R', 'F', 'B'], SUF = ['', '2', "'"];
const TURNS = FACES.flatMap((f) => SUF.map((x) => f + x)) as Move3x3[];
const scramble = (n: number): Move3x3[] => {
  const o: string[] = []; let l = '';
  while (o.length < n) { const f = FACES[(rand() * 6) | 0]; if (f === l) continue; l = f; o.push(f + SUF[(rand() * 3) | 0]); }
  return o as Move3x3[];
};
const FB_CFG = { moveSet: TURNS, pruningDepth: 4, depthLimit: 16 };
const inv = (m: Move3x3) => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : `${m}'`) as Move3x3;

// --- the steps, as main.ts withRung derives them ---------------------------------
const SB_BASE = TRAINERS.find((t) => t.id === 'b123R')!.steps[0];
const sbSteps = new Map<Cube3x3Mask, StepDef>();
function sbStep(fb: Cube3x3Mask): StepDef {
  let d = sbSteps.get(fb);
  if (!d) {
    const both = bothBlocks(fb);
    d = { ...SB_BASE, candidateMasks: [both], canonicalMask: both, prereqMask: fb };
    sbSteps.set(fb, d);
  }
  return d;
}

const FB_STEP = TRAINERS.find((t) => t.id === 'b123L')!.steps[0];
/** main.ts withRung on the default rung: the first block, white-bottom / blue-left. */
const FB_BLUE: StepDef = { ...FB_STEP, candidateMasks: [ALL_FB[0]], canonicalMask: ALL_FB[0] };

// --- main.ts's coaching glue, replayed -------------------------------------------
/** The live state main.ts keeps for a solve, as far as coaching reads it. */
interface Live { s: StepDef; start: Cube3x3; cube: Cube3x3; hand: number; placementIdx: number | null; plan?: Plan | null }
/** main.ts coachPick. */
function coachPick(l: Live): Framed {
  const list = framedCandidates(l.s.candidateMasks);
  const home = l.s.prereqMask ? homeFramed(l.cube, list, l.s.prereqMask) : -1;
  if (home >= 0) return list[home];
  const pref = canonicalIndexIn(l.s.candidateMasks, l.s.canonicalMask);
  return list[l.placementIdx ?? anchorFramed(l.start, list, pref)] ?? list[0];
}
/** main.ts afterChange: the placement re-pick after every turn. */
function rePick(l: Live) {
  const list = framedCandidates(l.s.candidateMasks);
  if (list.length > 1) l.placementIdx = activeFramed(l.cube, list, l.start, canonicalIndexIn(l.s.candidateMasks, l.s.canonicalMask));
}
/** main.ts continuation: the rest of the remembered plan while the cube is on it,
 *  else a fresh route (remembered). */
function continuation(l: Live): Move3x3[] {
  const rest = l.plan && planRest(l.plan, l.cube);
  if (rest) return rest;
  const moves = hintRoute(l);
  l.plan = moves.length ? { key: '', base: l.cube, moves, turns: toReported(moves, l.hand).turns, done: 0 } : null;
  return moves;
}
/** main.ts idealRoute → coachRoute: a fresh route from the live cube, named for the model. */
function hintRoute(l: Live): Move3x3[] {
  const p = coachPick(l);
  const cfg = resolveSolver(l.s.solver, l.s.prereqMask ?? p.mask, l.hand);
  return movesFromFrame(routeInFrame(l.cube, p.mask, cfg, p.frame), p.frame);
}

// --- the cube in hand ----------------------------------------------------------------
const SOLVED = faceletString(newSolved());
const CENTRES = [4, 22, 25, 28, 31, 49];
/** The physical cube as the smart cube reports it: re-held with its centres home. */
function toModel(physical: Cube3x3): Cube3x3 {
  for (const r of FRAMES) {
    const c = applyMoves(physical, r);
    const f = faceletString(c);
    if (CENTRES.every((i) => f[i] === SOLVED[i])) return c;
  }
  throw new Error('no rotation brings the centres home');
}
/** The outer turns the smart cube reports for one physical turn (one, or an
 *  opposite-face pair for a slice), read off the two models — not the app's own
 *  translation. */
function reported(prev: Cube3x3, next: Cube3x3): Move3x3[] {
  const want = next.encode();
  for (const t of TURNS) if (applyMove(prev, t).encode() === want) return [t];
  for (const a of TURNS) for (const b of TURNS) {
    if (a[0] === b[0]) continue;
    if (applyMove(applyMove(prev, a), b).encode() === want) return [a, b];
  }
  throw new Error('no reported turns match');
}
/** A first block built from a random scramble (the second-block drill's start). */
function withFirstBlock(fb: Cube3x3Mask): Cube3x3 | null {
  const c = applyMoves(newSolved(), scramble(16));
  const sol = solveFromState(c, fb, FB_CFG);
  return sol ? applyMoves(c, sol) : null;
}
/** Model-named route moves as the hands turn them, held block bottom-left in hand frame `hand`. */
const inHands = (ms: Move3x3[], hand: number, fb: Cube3x3Mask) =>
  toDisplayMoves(ms, [...(FRAMES[hand] as RotationMove[]), ...holdFor(fb)]) as Move3x3[];
/** The picture main.ts draws (hand frame on top of the block's hold) is the cube in hand. */
const pictureOk = (model: Cube3x3, hand: number, fb: Cube3x3Mask, inHand: Cube3x3) =>
  rotatedFacelets(model, [...(FRAMES[hand] as RotationMove[]), ...holdFor(fb)]) === faceletString(inHand);

// --- 1. second block, hint by hint -------------------------------------------------
let sbSolves = 0, sbHints = 0, sbGaveUp = 0;
for (let t = 0; t < 40; t++) {
  const fb = ALL_FB[t % 4];
  const start = withFirstBlock(fb);
  if (!start) continue;
  const s = sbStep(fb);
  const target = s.canonicalMask;
  const l: Live = { s, start, cube: start, hand: 0, placementIdx: null };
  let inHand = applyMoves(start, holdFor(fb) as Move3x3[]);
  let done = false;
  for (let k = 0; k < 30 && !done; k++) {
    const route = continuation(l);
    if (!route.length) {
      sbGaveUp++;
      check(false, `second block (${t}): "Nothing to suggest" after ${k} hinted moves, frame ${coachPick(l).frame}, hand ${l.hand}`);
      break;
    }
    sbHints++;
    // Make the hinted move as shown in the hands' names, on the physical cube.
    const rep = toReported([route[0]], l.hand);
    inHand = applyMoves(inHand, inHands([route[0]], l.hand, fb));
    for (const ev of rep.turns[0]) l.cube = applyMove(l.cube, ev);
    l.hand = rep.hands[0]; // the hint is followed (main.ts followRoute)
    check(pictureOk(l.cube, l.hand, fb, inHand), `second block (${t}): after ${route[0]} the picture is not the cube in hand`);
    rePick(l);
    done = isTargetSolved(l.cube, target);
  }
  if (done) sbSolves++;
  else if (sbGaveUp === 0) check(false, `second block (${t}): not finished after 30 hinted moves`);
}
console.log(`1. second block hint by hint: ${sbSolves} finished, ${sbGaveUp} gave up, ${sbHints} hints`);

// --- 2. walking a route forward ----------------------------------------------------
// (a) The walk itself: model-named routes with the troublesome shapes forced in,
// fed one reported turn at a time (half turns sometimes as two quarters, either way
// round). After each whole route move the walk must be exactly there; part-way, at
// the move before.
const ROUTE_MOVES = ['U', 'D', 'F', 'B', 'R', 'L', 'M', 'r'].flatMap((f) => SUF.map((x) => f + x)) as Move3x3[];
const SHAPES = [['L', "r'"], ['L2', 'r2'], ['L2', 'r'], ['L', 'r', 'L2'], ["L'", 'r'], ['R', "l'"]] as Move3x3[][];
let walkRoutes = 0, walkSteps = 0;
for (let t = 0; t < 400; t++) {
  const route: Move3x3[] = [];
  while (route.length < 10) route.push(ROUTE_MOVES[(rand() * ROUTE_MOVES.length) | 0]);
  route.splice((rand() * 8) | 0, 0, ...SHAPES[t % SHAPES.length]);
  const hand = t % 3 ? 0 : (rand() * 24) | 0;
  const base = applyMoves(newSolved(), scramble(12));
  const rep = toReported(route, hand);
  let cube = base, done = 0, ok = true;
  rep.turns.forEach((turns, i) => {
    // The reports of one route move, in the cube's own order: a half turn may come as two quarters.
    const evs: Move3x3[] = turns.flatMap((m) => (m.endsWith('2') && rand() < 0.5 ? (rand() < 0.5 ? [m[0], m[0]] : [`${m[0]}'`, `${m[0]}'`]) : [m]) as Move3x3[]);
    evs.forEach((ev, j) => {
      cube = applyMove(cube, ev);
      const w = walkReported(base, rep.turns, cube, done);
      const last = j === evs.length - 1;
      walkSteps++;
      if (ok && (w.deviated || w.done !== (last ? i + 1 : i))) {
        ok = false;
        check(false, `walk ${route.join(' ')}: after ${ev} (move ${i + 1}, ${route[i]}) the walk says ${w.deviated ? 'off the route' : `${w.done} done`}`);
      }
      if (!w.deviated) done = w.done;
    });
  });
  walkRoutes++;
}
// (b) First-block walkthroughs, the pane followed exactly (main.ts afterLearnMove).
/** main.ts state.learn. */
interface Learn { base: Cube3x3; moves: Move3x3[]; hand: number; turns: Move3x3[][]; hands: number[]; done: number; prev?: PrevTurn | null }
/** main.ts makeLearnState: the route from the live cube, in the hand held now. */
function makeLearn(l: Live): Learn | null {
  const moves = hintRoute(l);
  if (!moves.length) return null;
  const rep = toReported(moves, l.hand);
  return { base: l.cube, moves, hand: l.hand, turns: rep.turns, hands: rep.hands, done: 0 };
}
/** main.ts afterLearnMove, after reported turn `turn` landed at time `at` on the
 *  cube that was `before` (status/annotations left out). */
function afterLearnTurn(l: Live, learn: Learn, fb: Cube3x3Mask, turn: Move3x3, at: number, before: Cube3x3): Learn {
  const prev = learn.prev ?? null;
  const w = walkTurn(learn, l.cube, { fb, turn, at, prev });
  learn.prev = { turn, at, hand: l.hand, before, off: !w.on };
  if (w.on) { learn.done = w.done; l.hand = w.hand; return learn; }
  if (w.wait) return learn;
  if (w.hand != null) l.hand = w.hand;
  const again = makeLearn(l);
  if (!again) return learn;
  again.prev = learn.prev;
  return again;
}
let fbWalks = 0, fbWalksDone = 0, fbRebases = 0;
for (let t = 0; t < 100; t++) {
  const fb = ALL_FB[0];
  const start = applyMoves(newSolved(), scramble(16));
  const l: Live = { s: FB_BLUE, start, cube: start, hand: 0, placementIdx: null };
  let learn = makeLearn(l);
  if (!learn) { check(false, `first-block walk ${t}: no route`); continue; }
  fbWalks++;
  const shown = learn.moves.join(' ');
  let inHand = applyMoves(start, holdFor(fb) as Move3x3[]);
  let finished = false, clock = 0;
  for (let k = 0; k < 40 && !finished; k++) {
    const d = inHands([learn.moves[learn.done]], learn.hand, fb)[0];
    const next = applyMove(inHand, d);
    const evs = reported(l.cube, toModel(next));
    inHand = next;
    clock += 600;
    for (const [j, ev] of evs.entries()) {
      const was: Learn = learn, before = l.cube;
      l.cube = applyMove(l.cube, ev);
      learn = afterLearnTurn(l, learn, fb, ev, clock + j * (t % 2 ? 20 : 300), before);
      if (learn !== was) fbRebases++;
    }
    finished = isTargetSolved(l.cube, FB_BLUE.canonicalMask);
  }
  if (finished) fbWalksDone++;
  else check(false, `first-block walk ${t}: following ${shown} exactly never finishes`);
}
console.log(`2. walking routes: ${walkRoutes} routes (${walkSteps} reported turns); first-block walkthroughs ${fbWalksDone} of ${fbWalks} finished, ${fbRebases} re-plans`);

// --- 3. walk it through, one slice or wide turn made the wrong way -------------------
const HOW = ['wrong way slow', 'wrong way quick', 'own quick M'];
let walks = 0, walksDone = 0, walkTurns = 0, wrongWay = 0, ownSlices = 0;
for (let t = 0; t < 96; t++) {
  const second = t % 2 === 1;
  const fb = second ? ALL_FB[(t >> 1) % 4] : ALL_FB[0];
  const s = second ? sbStep(fb) : FB_BLUE;
  const start = second ? withFirstBlock(fb) : applyMoves(newSolved(), scramble(16));
  if (!start) continue;
  // Three ways to go wrong: a slice / wide turn of the route the wrong way round,
  // slowly (only the route can tell) or quickly; or a quick M of your own where
  // the route wanted an outer turn.
  const kind = (t >> 1) % 3;
  const l: Live = { s, start, cube: start, hand: 0, placementIdx: null };
  let learn = makeLearn(l);
  if (!learn) { check(false, `walk ${t}: no route`); continue; }
  const at = kind === 2
    ? learn.moves.findIndex((m) => 'UDLRFB'.includes(m[0]))
    : learn.moves.findIndex((m) => !'UDLRFB'.includes(m[0]) && !m.endsWith('2'));
  if (at < 0) continue;
  walks++;
  const what = `walk ${t} (${second ? 'second' : 'first'} block, ${HOW[kind]})`;
  let inHand = applyMoves(start, holdFor(fb) as Move3x3[]);
  let clock = 0, erred = false, finished = false;
  for (let k = 0; k < 40 && !finished; k++) {
    // The pane's next move, named in the hold the route was planned in.
    let d = inHands([learn.moves[learn.done]], learn.hand, fb)[0];
    if (!erred && learn.done === at) {
      erred = true;
      if (kind === 2) { d = 'M' as Move3x3; ownSlices++; } else { d = inv(d); wrongWay++; }
    }
    const next = applyMove(inHand, d);
    const evs = reported(l.cube, toModel(next));
    inHand = next;
    clock += 600;
    const gap = d[0] === 'M' && kind !== 0 ? 20 : 300;
    for (const [j, ev] of evs.entries()) {
      const before = l.cube;
      l.cube = applyMove(l.cube, ev);
      learn = afterLearnTurn(l, learn, fb, ev, clock + j * gap, before);
    }
    walkTurns++;
    finished = isTargetSolved(l.cube, s.canonicalMask);
    const ok = pictureOk(l.cube, l.hand, fb, inHand);
    check(ok, `${what}: after ${d} the picture is not the cube in hand`);
    if (!ok) break; // one mismatch per walk is enough
  }
  if (finished) walksDone++;
  else check(false, `${what}: not finished after 40 turns`);
}
console.log(`3. walk it through, gone wrong: ${walksDone} of ${walks} finished (${wrongWay} slices/wide turns the wrong way, ${ownSlices} own quick M), ${walkTurns} turns`);

// --- 4. first block, hint by hint ----------------------------------------------------
// (a) restOf: the rest of a route from part-way reports exactly as its tail.
let rests = 0;
for (let t = 0; t < 300; t++) {
  const route: Move3x3[] = [];
  while (route.length < 10) route.push(ROUTE_MOVES[(rand() * ROUTE_MOVES.length) | 0]);
  const hand = (rand() * 24) | 0;
  const full = toReported(route, hand);
  for (let k = 1; k < route.length; k++) {
    const tail = toReported(restOf(route, k), full.hands[k - 1]);
    rests++;
    check(JSON.stringify(tail.turns) === JSON.stringify(full.turns.slice(k)) && tail.hands.join() === full.hands.slice(k).join(),
      `restOf(${route.join(' ')}, ${k}) = ${restOf(route, k).join(' ')} does not report as the route's tail`);
  }
}
// (b) "Next move" each turn, made as shown (main.ts assist → continuation; the
// hint's move is followed, so its r and slow M are read as it names them).
let fbSolves = 0, fbFinished = 0, fbHintMoves = 0;
for (let t = 0; t < 80; t++) {
  const fb = ALL_FB[0];
  const start = applyMoves(newSolved(), scramble(16));
  const l: Live = { s: FB_BLUE, start, cube: start, hand: 0, placementIdx: null };
  let inHand = applyMoves(start, holdFor(fb) as Move3x3[]);
  const hints: string[] = [];
  let done = false;
  fbSolves++;
  for (let k = 0; k < 40 && !done; k++) {
    const route = continuation(l);
    if (!route.length) { check(false, `first block hint ${t}: "Nothing to suggest" after ${hints.join(' ')}`); break; }
    const d = inHands([route[0]], l.hand, fb)[0];
    hints.push(d);
    const rep = toReported([route[0]], l.hand);
    inHand = applyMove(inHand, d);
    for (const ev of rep.turns[0]) l.cube = applyMove(l.cube, ev);
    l.hand = rep.hands[0];
    fbHintMoves++;
    check(pictureOk(l.cube, l.hand, fb, inHand), `first block hint ${t}: after ${d} the picture is not the cube in hand`);
    rePick(l);
    done = isTargetSolved(l.cube, FB_BLUE.canonicalMask);
  }
  if (done) fbFinished++;
  else check(false, `first block hint ${t}: not finished after 40 hinted moves (${hints.slice(-12).join(' ')})`);
}
console.log(`4. first block hint by hint: ${fbFinished} of ${fbSolves} finished, ${fbHintMoves} hinted moves; restOf ${rests} tails`);

// --- 5. following Show the route ----------------------------------------------------
/** main.ts step() in a solve, for a Roux step: the move list (movesShown), the record
 *  grading counts (movesHeld), route following (followRoute) and the timed slice
 *  pair (updateHandFrame). */
class Track {
  hand = 0; paired = -1; follow: Follow | null = null;
  moves: Move3x3[] = []; ts: number[] = []; shown: string[] = []; held: Move3x3[] = [];
  constructor(readonly fb: Cube3x3Mask) {}
  name(ms: Move3x3[], hand: number) { return inHands(ms, hand, this.fb); }
  /** assist(): a route on screen from the live cube, followed. */
  show(cube: Cube3x3, route: Move3x3[], kind: 'move' | 'ideal' = 'ideal') {
    this.follow = startFollow(cube, kind === 'move' ? route.slice(0, 1) : route, this.hand, this.shown.length);
  }
  turn(cube: Cube3x3, m: Move3x3, at: number) {
    this.shown.push(this.name([m], this.hand)[0]);
    this.held.push(renameMove(m, FRAMES[this.hand]));
    this.moves.push(m); this.ts.push(at);
    this.followRoute(cube);
    this.updateHandFrame(cube);
  }
  followRoute(cube: Cube3x3) {
    const f = this.follow;
    if (!f) return;
    const before = f.done, hand = this.hand;
    const r = followTurn(f, cube);
    const ms = this.moves, ts = this.ts, n = ms.length;
    const c = f.claim;
    const quick = !!c && c.at === n - 2 && ts[n - 1] - ts[n - 2] <= SLICE_PAIR_MS && isSlicePair(ms[n - 2], ms[n - 1], this.fb);
    if (!r || (quick && f.done === before)) {
      this.follow = null;
      if (quick) { this.hand = c!.hand; this.paired = c!.paired; }
      return;
    }
    this.hand = r.hand;
    if (f.done === before) return;
    const turns = this.shown.length - f.since;
    f.claim = turns === 1 ? { at: n - 1, hand, paired: this.paired } : null;
    if (r.finished) {
      this.shown.splice(f.since, turns, this.name([r.finished], f.hand)[0]);
      this.held.splice(f.since, turns, renameMove(r.finished, FRAMES[f.hand]));
    }
    this.paired = n - 1;
    f.since = this.shown.length;
  }
  updateHandFrame(cube: Cube3x3) {
    const ms = this.moves, ts = this.ts, n = ms.length;
    if (n < 2 || n - 2 <= this.paired || ts[n - 1] - ts[n - 2] > SLICE_PAIR_MS) return;
    if (!isSlicePair(ms[n - 2], ms[n - 1], this.fb)) return;
    const before = applyMoves(cube, [inv(ms[n - 1]), inv(ms[n - 2])]);
    const r = reholdAfterSlice(before, cube, this.fb, this.hand);
    this.hand = r.frame;
    this.paired = n - 1;
    if (r.slice) {
      this.shown.splice(-2, 2, r.slice);
      this.held.splice(-2, 2, unrename([r.slice], holdFor(this.fb))[0]);
    }
  }
}
/** The reports of one physical turn in a turning style: a slice's halves either
 *  way round, a half turn whole or as two quarters (either direction). */
function styled(evs: Move3x3[], leftFirst: boolean, quarters: boolean): Move3x3[] {
  const o = evs.length === 2 && leftFirst ? [evs[1], evs[0]] : evs;
  return quarters ? o.flatMap((m) => (m.endsWith('2') ? (rand() < 0.5 ? [m[0], m[0]] : [`${m[0]}'`, `${m[0]}'`]) : [m]) as Move3x3[]) : o;
}
const STYLE = ['quick, right half first', 'slow, left half first, quarters', 'quick, left half first, quarters', 'slow, right half first'];
let follows = 0, followsOk = 0, followMoves = 0;
for (let t = 0; t < 60; t++) {
  const fb = ALL_FB[0];
  const start = applyMoves(newSolved(), scramble(16));
  const l: Live = { s: FB_BLUE, start, cube: start, hand: 0, placementIdx: null };
  const route = hintRoute(l);
  if (!route.length) { check(false, `follow ${t}: no route`); continue; }
  const want = inHands(route, 0, fb);
  for (let style = 0; style < 4; style++) {
    const quick = style % 2 === 0, leftFirst = style === 1 || style === 2, quarters = style === 1 || style === 2;
    let cube = start, inHand = applyMoves(start, holdFor(fb) as Move3x3[]), clock = 0, ok = true;
    const tr = new Track(fb);
    tr.show(cube, route);
    for (const d of want) {
      const next = applyMove(inHand, d);
      const evs = styled(reported(cube, toModel(next)), leftFirst, quarters);
      inHand = next;
      clock += 600;
      for (const [j, ev] of evs.entries()) { cube = applyMove(cube, ev); tr.turn(cube, ev, clock + j * (quick ? 20 : 300)); }
      followMoves++;
      if (ok && !pictureOk(cube, tr.hand, fb, inHand)) {
        ok = false;
        check(false, `follow ${t} (${STYLE[style]}): following ${want.join(' ')}, the picture is not the cube in hand after ${d}`);
      }
    }
    follows++;
    const shownOk = tr.shown.join(' ') === want.join(' '), heldOk = tr.held.join(' ') === route.join(' ');
    if (ok && !shownOk) check(false, `follow ${t} (${STYLE[style]}): route ${want.join(' ')} listed as ${tr.shown.join(' ')}`);
    if (ok && shownOk && !heldOk) check(false, `follow ${t} (${STYLE[style]}): route ${route.join(' ')} recorded as ${tr.held.join(' ')} (${tr.held.length} moves for ${route.length})`);
    if (ok && shownOk && heldOk) followsOk++;
  }
}
console.log(`5. following Show the route: ${followsOk} of ${follows} runs right throughout, ${followMoves} moves`);

// --- 6. your own turn after a route on screen -------------------------------------------
const OUTER_ON = (m: Move3x3) => 'UDLRFB'.includes(m[0]) && m.length <= 2;
let ownA = 0, ownB = 0, ownC = 0, ownOk = 0;
for (let t = 0; t < 600 && (ownA < 12 || ownB < 30 || ownC < 40); t++) {
  const kind = t % 3; // 0: (a) first block hint, 1: (b) second block hint, 2: (c) Show the route
  if ((kind === 0 && ownA >= 12) || (kind === 1 && ownB >= 30) || (kind === 2 && ownC >= 40)) continue;
  const second = kind === 1;
  const fb = second ? ALL_FB[t % 4] : ALL_FB[0];
  const s = second ? sbStep(fb) : FB_BLUE;
  const start = second ? withFirstBlock(fb) : applyMoves(newSolved(), scramble(16));
  if (!start) continue;
  const l: Live = { s, start, cube: start, hand: 0, placementIdx: null };
  const route = hintRoute(l);
  if (route.length < 3) continue;
  const H = holdFor(fb);
  // The turns you make: the route's moves in your hands, up to the point of the test.
  let at: number, own: Move3x3;
  const rep0 = toReported(route, 0);
  if (kind === 0) {
    // (a) The hidden next move is a wide turn: make the hint, then a plain turn of
    // the face the wide turn reports on.
    if (!'udlrfb'.includes(route[1][0])) continue;
    at = 1;
    own = inHands(rep0.turns[1], rep0.hands[0], fb)[0];
  } else if (kind === 1) {
    // (b) The hidden next move is an outer turn on the block's axis (R): a quick M instead.
    if (!OUTER_ON(route[1]) || !'RL'.includes(inHands([route[1]], rep0.hands[0], fb)[0][0])) continue;
    at = 1; own = 'M' as Move3x3;
  } else {
    // (c) Show the route; at its first outer turn on the block's axis, a quick M instead.
    at = route.findIndex((m, i) => i > 0 && OUTER_ON(m) && 'RL'.includes(inHands([m], rep0.hands[i - 1], fb)[0][0]));
    if (at < 0) continue;
    own = 'M' as Move3x3;
  }
  const what = `${['(a) first-block hint, own turn', '(b) second-block hint, own quick M', '(c) Show the route, own quick M'][kind]} ${t}: route ${inHands(route, 0, fb).join(' ')}`;
  if (kind === 0) ownA++; else if (kind === 1) ownB++; else ownC++;
  let cube = start, inHand = applyMoves(start, H as Move3x3[]), clock = 0;
  const tr = new Track(fb);
  tr.show(cube, route, kind === 2 ? 'ideal' : 'move');
  const want = inHands(route, 0, fb);
  const made = [...want.slice(0, at), own];
  for (const d of made) {
    const next = applyMove(inHand, d);
    const evs = reported(cube, toModel(next));
    inHand = next;
    clock += 600;
    for (const [j, ev] of evs.entries()) { cube = applyMove(cube, ev); tr.turn(cube, ev, clock + j * 20); }
  }
  const pic = pictureOk(cube, tr.hand, fb, inHand);
  const replay = rotatedFacelets(applyMoves(start, tr.held), H) === faceletString(inHand);
  const named = tr.shown.join(' ') === made.join(' ');
  check(pic, `${what}: after ${made.join(' ')} the picture is not the cube in hand`);
  check(replay, `${what}: the record ${tr.held.join(' ')} is not what you turned (${made.join(' ')})`);
  check(named, `${what}: you turned ${made.join(' ')}, the move list says ${tr.shown.join(' ')}`);
  if (pic && replay && named) ownOk++;
}
console.log(`6. your own turn after a route: ${ownOk} of ${ownA + ownB + ownC} right ((a) ${ownA}, (b) ${ownB}, (c) ${ownC})`);

// --- 7. second-block solver tables -----------------------------------------------------
/** main.ts searchFrames: the frames a step's whole-solve searches look in. */
const searchFrames = (s: StepDef, start: Cube3x3, mask: Cube3x3Mask): readonly number[] | undefined =>
  s.prereqMask ? homeFrames(start, mask, s.prereqMask) : undefined;
let tablesPerBlock = 0, sbIdeals = 0;
const compare: { start: Cube3x3; s: StepDef; fb: Cube3x3Mask; len: number | undefined }[] = [];
const t0 = Date.now();
for (const fb of ALL_FB.slice(4, 8)) { // blocks no earlier section has built tables for
  const before = solverTableCount();
  const s = sbStep(fb);
  for (let rep = 0; rep < 3; rep++) {
    const start = withFirstBlock(fb);
    if (!start) continue;
    const mask = s.canonicalMask;
    const cfg = resolveSolver(s.solver, fb, 0);
    const got = solveInFrames(start, mask, cfg, Infinity, searchFrames(s, start, mask));
    sbIdeals++;
    if (rep === 0) compare.push({ start, s, fb, len: got?.moves.length });
    // A few hints, as section 1 makes them.
    const l: Live = { s, start, cube: start, hand: 0, placementIdx: null };
    for (let k = 0; k < 4; k++) {
      const route = continuation(l);
      if (!route.length) break;
      const r = toReported([route[0]], l.hand);
      for (const ev of r.turns[0]) l.cube = applyMove(l.cube, ev);
      l.hand = r.hands[0];
      rePick(l);
    }
  }
  const n = solverTableCount() - before;
  tablesPerBlock = Math.max(tablesPerBlock, n);
  check(n <= 2, `second block: ${n} solver tables built for one first block`);
}
// The same shortest solve as a search over every frame (run after counting: it
// builds the tables the fix avoids).
for (const c of compare) {
  const all = solveInFrames(c.start, c.s.canonicalMask, resolveSolver(c.s.solver, c.fb, 0));
  check(c.len !== undefined && all?.moves.length === c.len, `second block: ideal ${c.len} vs ${all?.moves.length} over every frame`);
}
console.log(`7. second-block tables: at most ${tablesPerBlock} per first block over ${sbIdeals} ideals and their hints (${Date.now() - t0} ms)`);

// --- 8. no whole-cube turns inside a route ----------------------------------------------
/** Oracle: a move sequence only turns the whole cube over when a solved cube after
 *  it is the solved cube turned by one of the 24 rotations (engine-applied). */
const TURNED = new Set(FRAMES.map((r) => faceletString(applyMoves(newSolved(), r))));
const onlyTurnsCube = (ms: Move3x3[]) => TURNED.has(faceletString(applyMoves(newSolved(), ms)));
let fbRoutes = 0, wasteful = 0;
for (let t = 0; t < 300; t++) {
  const start = applyMoves(newSolved(), scramble(16));
  const l: Live = { s: FB_BLUE, start, cube: start, hand: 0, placementIdx: null };
  const route = hintRoute(l);
  fbRoutes++;
  check(route.length > 0 && isTargetSolved(applyMoves(start, route), FB_BLUE.canonicalMask), `first-block route ${route.join(' ')} does not build the block`);
  let bad = '';
  for (let i = 0; i < route.length && !bad; i++) for (let j = i + 2; j <= route.length && !bad; j++) {
    if (onlyTurnsCube(route.slice(i, j))) bad = route.slice(i, j).join(' ');
  }
  if (bad) { wasteful++; check(false, `first-block route ${inHands(route, 0, ALL_FB[0]).join(' ')}: \`${bad}\` (model names) only turns the cube over`); }
}
console.log(`8. first-block routes: ${wasteful} of ${fbRoutes} with a whole-cube-turn stretch`);

// --- 9. the move count -------------------------------------------------------------------
/** Oracle: main.ts htmCount / simplifyMoves, the count before the branch — a run of
 *  one face in a row is one move (or none), nothing else combines. */
function htmCount(ms: readonly string[]): number {
  let n = 0;
  for (let i = 0; i < ms.length;) {
    const f = ms[i][0];
    let q = 0;
    while (i < ms.length && ms[i][0] === f) { q = (q + (ms[i].endsWith('2') ? 2 : ms[i].endsWith("'") ? 3 : 1)) % 4; i++; }
    if (q) n++;
  }
  return n;
}
const COUNT_CASES: [string, number][] = [["R U U' R'", 2], ["U D U' D'", 4], ['R R', 1], ["R R'", 0], ['M M', 1], ["R U2 U2 R'", 2], ["M r M'", 3]];
for (const [ms, want] of COUNT_CASES) check(countTurns(ms.split(' ')) === want, `count of ${ms}: ${countTurns(ms.split(' '))}, want ${want}`);
let counted = 0;
for (let t = 0; t < 2000; t++) {
  const ms: string[] = [];
  const n = 1 + ((rand() * 12) | 0);
  // Few faces, so runs and take-backs are common.
  while (ms.length < n) ms.push(['U', 'R', 'F'][(rand() * 3) | 0] + SUF[(rand() * 3) | 0]);
  counted++;
  check(countTurns(ms) === htmCount(ms), `count of ${ms.join(' ')}: ${countTurns(ms)}, the old count ${htmCount(ms)}`);
}
console.log(`9. move count: ${COUNT_CASES.length} cases, ${counted} random outer sequences against the old count`);

console.log(`roux coach check — ${checks} checks`);
console.log(`mismatches ${mismatches}`);
if (mismatches) process.exitCode = 1;
