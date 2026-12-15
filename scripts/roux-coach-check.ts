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
//
// Usage: npx tsx scripts/roux-coach-check.ts

import {
  applyMove, applyMoves, faceletString, newSolved, solveFromState,
  type Cube3x3, type Cube3x3Mask, type Move3x3, type RotationMove,
} from '../src/engine-api.ts';
import { routeInFrame } from '../src/human-solve.ts';
import { FRAMES, framedCandidates, homeFramed, isTargetSolved, movesFromFrame, type Framed } from '../src/frame.ts';
import { ALL_FB, bothBlocks, holdFor, resolveSolver } from '../src/hold.ts';
import { activeFramed, anchorFramed, canonicalIndexIn } from '../src/placement.ts';
import { toReported } from '../src/notation.ts';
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

// --- main.ts's coaching glue, replayed -------------------------------------------
/** The live state main.ts keeps for a solve, as far as coaching reads it. */
interface Live { s: StepDef; start: Cube3x3; cube: Cube3x3; hand: number; placementIdx: number | null }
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
/** main.ts continuation → idealRoute → coachRoute: the hint route, named for the model. */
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
    const route = hintRoute(l);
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

console.log(`roux coach check — ${checks} checks`);
console.log(`mismatches ${mismatches}`);
if (mismatches) process.exitCode = 1;
