// How the cube is held while solving.
//
// The model and the scramble stay white-top / green-front (the cube reports
// turns by centre colour, whatever way up you hold it). What changes is only the
// frame the solve is DISPLAYED in: the picture, the highlights and the names of
// hint moves (orient.ts does the translating). Two sources decide that frame:
//
//   - Roux 1×2×3 trainers: the BLOCK decides. A Roux solver holds the first block
//     bottom-left, so the hold is the rotation that puts the block being coached
//     there — white-bottom / blue-left for Ian's fixed block, and whichever block
//     the scramble favoured once colour neutrality is switched on. main.ts adds
//     the slice offset on top (the hand frame, below), so after an M the hint
//     names still match the hands.
//   - Every other trainer: a fixed hold chosen in Settings (HOLDS below).
//
// Colour neutrality for the 1×2×3 trainers is a ladder (Ian, 2026-10-29): white
// bottom with blue left → blue or green left → any side colour left → yellow
// bottom as well. Each rung adds to the one before; the final "any" rung is the
// old accept-every-block behaviour. Guarded by scripts/hold-check.ts.

import { applyMove, applyMoves, faceletString, newSolved, type Cube3x3, type Cube3x3Mask, type Move3x3, type RotationMove, type StepSolverConfig } from './engine-api.ts';
import { MASK_123_LEFT, MASK_123_RIGHT, blockMaskFromRanges, side123Masks } from './blocks.ts';
import { FRAMES, framesFor } from './frame.ts';
import { FACE_COLOUR, rotateHighlight, rotatedFacelets, unrotateHighlight } from './orient.ts';
import { heldMoveSet, isSlice, isWide, partialReports, toReported, walkReported } from './notation.ts';

// Centre facelets in faceletString's layout (U, then the L F R B rows, then D).
const L_C = 22, D_C = 49;

// --- the fixed holds (non-1×2×3 trainers) ---------------------------------------
export type Hold = 'wg' | 'wr' | 'wb' | 'wo' | 'yb' | 'yr' | 'yg' | 'yo';
export const HOLDS: readonly Hold[] = ['wg', 'wr', 'wb', 'wo', 'yb', 'yr', 'yg', 'yo'];
/** Model → held rotation for each hold (top colour, front colour). */
export const HOLD_ROTATION: Readonly<Record<Hold, RotationMove[]>> = {
  wg: [], wr: ['y'], wb: ['y2'], wo: ["y'"],
  yb: ['x2'], yr: ['x2', 'y'], yg: ['x2', 'y2'], yo: ['x2', "y'"],
};

const SOLVED = newSolved();

// --- the colour-neutrality ladder (1×2×3 trainers) ------------------------------
export type CnRung = 'blue' | 'bluegreen' | 'white' | 'dual' | 'any';
export const CN_RUNGS: readonly CnRung[] = ['blue', 'bluegreen', 'white', 'dual', 'any'];
export const CN_LABEL: Readonly<Record<CnRung, string>> = {
  blue: 'Blue left', bluegreen: 'Blue or green', white: 'Any left', dual: '+ Yellow bottom', any: 'Any block',
};

// A side 1×2×3 on face `left`, lying on the white (model U) or yellow (D) layers.
const FULL = [0, 1, 2];
const ON_WHITE = [1, 2], ON_YELLOW = [0, 1];
function sideBlock(ys: number[], left: 'B' | 'F' | 'L' | 'R'): Cube3x3Mask {
  if (left === 'B') return blockMaskFromRanges(FULL, ys, [0]);
  if (left === 'F') return blockMaskFromRanges(FULL, ys, [2]);
  if (left === 'L') return blockMaskFromRanges([0], ys, FULL);
  return blockMaskFromRanges([2], ys, FULL);
}
const LEFTS = ['B', 'F', 'L', 'R'] as const; // blue, green, orange, red
const sameSet = (a: Cube3x3Mask, b: Cube3x3Mask) =>
  a.solvedFaceletIndices.length === b.solvedFaceletIndices.length &&
  a.solvedFaceletIndices.every((i) => b.solvedFaceletIndices.includes(i));

/** Every side 1×2×3, ladder order: white-bottom blue, green, orange, red; then the
 *  same on yellow; then the rest. A rung is a prefix of this list, so the first
 *  entry (white-bottom / blue-left) is always the canonical block. */
export const ALL_FB: readonly Cube3x3Mask[] = (() => {
  const ladder = [...LEFTS.map((l) => sideBlock(ON_WHITE, l)), ...LEFTS.map((l) => sideBlock(ON_YELLOW, l))];
  return [...ladder, ...side123Masks().filter((m) => !ladder.some((x) => sameSet(x, m)))];
})();
const RUNG_SIZE: Readonly<Record<CnRung, number>> = { blue: 1, bluegreen: 2, white: 4, dual: 8, any: ALL_FB.length };
const RUNG_LIST = new Map<CnRung, readonly Cube3x3Mask[]>(CN_RUNGS.map((r) => [r, ALL_FB.slice(0, RUNG_SIZE[r])]));
/** The first blocks a rung accepts (stable arrays — callers cache by identity). */
export function rungBlocks(r: CnRung): readonly Cube3x3Mask[] {
  return RUNG_LIST.get(r)!;
}

// --- block → hold ---------------------------------------------------------------
const LEFT_HOME = new Set(MASK_123_LEFT.solvedFaceletIndices); // the display's bottom-left 1×2×3
const holdCache = new WeakMap<Cube3x3Mask, RotationMove[]>();
/** The rotation that shows this side 1×2×3 at the bottom-left. */
export function holdFor(fb: Cube3x3Mask): RotationMove[] {
  let r = holdCache.get(fb);
  if (!r) {
    const src = new Set(fb.solvedFaceletIndices);
    const found = FRAMES.find((f) => {
      const d = rotateHighlight(src, f as RotationMove[]);
      return d.size === LEFT_HOME.size && [...d].every((i) => LEFT_HOME.has(i));
    });
    if (!found) throw new Error('holdFor: not a side 1×2×3');
    r = found as RotationMove[];
    holdCache.set(fb, r);
  }
  return r;
}
/** "white-bottom / blue-left": the block's own colours, wherever the centres are. */
export function blockHoldLabel(fb: Cube3x3Mask): string {
  const f = rotatedFacelets(SOLVED, holdFor(fb));
  return `${FACE_COLOUR[f[D_C]]}-bottom / ${FACE_COLOUR[f[L_C]]}-left`;
}

// --- the moves a Roux solver makes, for the model ----------------------------------
const solverCache = new WeakMap<StepSolverConfig, WeakMap<Cube3x3Mask, Map<number, StepSolverConfig>>>();
/** A step's solver config resolved against the first block it is held by: its held
 *  moves (M, r — notation.ts) renamed for the model, so the solver searches them
 *  against the model's masks directly. Configs without held moves pass through.
 *
 *  `hand` is the hand frame (main.ts handFrame): after an M the hands' U is a
 *  different model face, so a set that isn't symmetric about the block's axis —
 *  the second block's R r U M — names different model moves. (The first block's
 *  full set is the same in every hand frame.) Searches from the step's start use
 *  0; anything planned from the live cube uses the hand you're holding now. */
export function resolveSolver(cfg: StepSolverConfig, fb: Cube3x3Mask, hand = 0): StepSolverConfig {
  if (!cfg.heldMoves) return cfg;
  let byFb = solverCache.get(cfg);
  if (!byFb) solverCache.set(cfg, (byFb = new WeakMap()));
  let byHand = byFb.get(fb);
  if (!byHand) byFb.set(fb, (byHand = new Map()));
  let r = byHand.get(hand);
  if (!r) {
    const view = [...FRAMES[hand], ...holdFor(fb)] as Move3x3[];
    r = { ...cfg, moveSet: heldMoveSet(cfg.heldMoves, view), view };
    byHand.set(hand, r);
  }
  return r;
}

// --- the hand frame ---------------------------------------------------------------
// After an M the cube in your hands is the model re-held by a quarter turn about
// the block's axis, but the cube reports only outer faces: M arrives as R L', the
// same two events as an outer R and L'. Reading it off the pieces doesn't work
// either: the app's own routes are outer-turn only (they imitate M with the
// block's face, L), so a hint-follower's L looks exactly like an r. Measured: a
// piece-count rule re-held 37 of 60 hint-following first-block builds and 20 of 25
// second blocks wrongly. What does tell a slice apart is TIMING — the two halves
// of a physical M land milliseconds apart, while someone turning R then L' takes
// far longer (cubedex pairs on the same signal, at 100 ms). So the hold changes
// only on a timed pair through the block's axis, and the new frame is then read
// exactly: the one in which the cube is the previous view turned by M, M' or M2.
// A wide turn (r arrives as a lone L) is not detected yet; that needs routes that
// use r, so the app knows when an L it sees is the r it suggested (HANDOFF,
// prerequisite 3).
const SOLVED_STR = faceletString(SOLVED);
/** The model face the block's own centre sits on (B for white-bottom / blue-left). */
export function blockFace(fb: Cube3x3Mask): string {
  const c = [4, 22, 25, 28, 31, 49].find((i) => fb.solvedFaceletIndices.includes(i));
  if (c === undefined) throw new Error('blockFace: block has no centre');
  return SOLVED_STR[c];
}
/** The two halves of one physical slice must land within this many ms. */
export const SLICE_PAIR_MS = 150;
const OPPOSITE: Readonly<Record<string, string>> = { U: 'D', D: 'U', L: 'R', R: 'L', F: 'B', B: 'F' };
const quarter = (m: string) => (m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1);
/** Could reported turns a, b be one slice through the block's axis? Opposite faces
 *  on that axis, turned in opposite senses (M = R L', M' = R' L, M2 = R2 L2). */
export function isSlicePair(a: Move3x3, b: Move3x3, fb: Cube3x3Mask): boolean {
  const own = blockFace(fb);
  const faces = a[0] + b[0];
  return (faces === own + OPPOSITE[own] || faces === OPPOSITE[own] + own) && (quarter(a) + quarter(b)) % 4 === 0;
}
const SLICES = ['M', "M'", 'M2'] as Move3x3[];
/** The hand frame after a slice pair, and the slice you turned: `before` is the
 *  cube ahead of the pair, `after` the cube now. Held with the block bottom-left,
 *  a slice through its axis is an M in the hand's own names. Unchanged (and no
 *  slice) if no frame fits. */
export function reholdAfterSlice(
  before: Cube3x3, after: Cube3x3, fb: Cube3x3Mask, prev: number,
): { frame: number; slice: Move3x3 | null } {
  const H = holdFor(fb);
  const shown = applyMoves(before, [...FRAMES[prev], ...H] as Move3x3[]);
  const turned = SLICES.map((s) => faceletString(applyMove(shown, s)));
  for (const g of framesFor(fb)) {
    const k = turned.indexOf(rotatedFacelets(after, [...(FRAMES[g] as RotationMove[]), ...H]));
    if (k >= 0) return { frame: g, slice: SLICES[k] };
  }
  return { frame: prev, slice: null };
}

// --- the Roux second block --------------------------------------------------------
const sbCache = new WeakMap<Cube3x3Mask, Cube3x3Mask>();
/** First block + the second block opposite it, on the same layers. */
export function bothBlocks(fb: Cube3x3Mask): Cube3x3Mask {
  let m = sbCache.get(fb);
  if (!m) {
    const sb = unrotateHighlight(new Set(MASK_123_RIGHT.solvedFaceletIndices), holdFor(fb));
    m = { solvedFaceletIndices: [...fb.solvedFaceletIndices, ...sb] };
    sbCache.set(fb, m);
  }
  return m;
}

// --- walking a route (main.ts "Walk it through") -------------------------------------
/** A route being walked turn by turn (main.ts state.learn): its moves, named for the
 *  model at `base`, how the cube reports them from hand frame `hand` (toReported),
 *  and how many are done. */
export interface Walk {
  base: Cube3x3;
  moves: readonly Move3x3[];
  hand: number;
  turns: readonly Move3x3[][];
  hands: readonly number[];
  done: number;
}
/** The turn before this one, for the timed slice pair: what it was, when it landed,
 *  the hand frame and cube just before it, and whether it left the route. */
export interface PrevTurn { turn: Move3x3; at: number; hand: number; before: Cube3x3; off: boolean }
/** What one reported turn does to a walk.
 *  - on: still on the route, `done` moves in; hold `hand` now.
 *  - off: left the route; re-plan from here holding `hand` (null: the hold is
 *    unchanged). `wait`: not yet — the turn is half of the route's own slice
 *    turned another way, so the rest is still to come. */
export type WalkStep = { on: true; done: number; hand: number } | { on: false; wait: boolean; hand: number | null };
const AMOUNTS = ['', '2', "'"] as const;
/** One reported turn has landed the cube on `cur` during a walk.
 *
 *  Off the route, the hold may still have changed, and a re-plan in the old hold
 *  names every move after it for the wrong hands (review 2026-12-10, finding 2):
 *   - the route's own slice or wide turn made another way (M' for M, r' for r): the
 *     cube shows the same layer turned by another amount. Only the route can say an
 *     L was an r, so this is read off the route, not the timing — slow slices too;
 *   - a quick slice of your own where the route wanted something else: the two
 *     halves land within SLICE_PAIR_MS, as in a normal solve (main.ts
 *     updateHandFrame). Needs the turn before (`prev`) and the block the hands hold
 *     (`fb`). When that turn had already left the route, the pair outranks the
 *     route: the re-plan made after the first half may start with a half turn of
 *     the second half's face, and the second half would read as a quarter of it. */
export function walkTurn(
  w: Walk, cur: Cube3x3, pair?: { fb: Cube3x3Mask; turn: Move3x3; at: number; prev: PrevTurn | null },
): WalkStep {
  const p = pair?.prev;
  const quick = !!pair && !!p && pair.at - p.at <= SLICE_PAIR_MS && isSlicePair(p.turn, pair.turn, pair.fb);
  const slice = () => {
    const h = reholdAfterSlice(p!.before, cur, pair!.fb, p!.hand);
    return h.slice ? h.frame : null;
  };
  const on = (r: { done: number }): WalkStep => ({ on: true, done: r.done, hand: r.done ? w.hands[r.done - 1] : w.hand });
  const r = walkReported(w.base, w.turns, cur, w.done, false);
  // Two halves 20 ms apart are a slice, unless they finish one of the route's own
  // moves (its M). Read along the route they could pass for its next move begun
  // (F then a quarter of f2) or its wide turn the wrong way (F then f' is F B').
  if (quick && (p!.off || r.deviated || r.part)) {
    const h = slice();
    if (h != null) return { on: false, wait: false, hand: h };
  }
  if (!r.deviated) return on(r);
  // The route's next move on its own layer, turned another way, before going back a
  // move: half of M' (R' L) or a wrong-way wide turn can undo the move before.
  const k = w.done, m = w.moves[k];
  if (m && (isSlice(m) || isWide(m))) {
    let at = w.base;
    for (let i = 0; i < k; i++) at = applyMoves(at, w.turns[i] as Move3x3[]);
    const want = cur.encode();
    const others = AMOUNTS.map((x) => (m[0] + x) as Move3x3).filter((v) => v !== m)
      .map((v) => toReported([...w.moves.slice(0, k), v], w.hand))
      .map((rep) => ({ t: rep.turns[k], hand: rep.hands[k] }));
    // All of another amount first: M' is also the first half of M2 (R' L read R' then L).
    for (const o of others) if (applyMoves(at, o.t).encode() === want) return { on: false, wait: false, hand: o.hand };
    for (const o of others) {
      if (partialReports(o.t).some((q) => applyMoves(at, q).encode() === want)) return { on: false, wait: true, hand: null };
    }
  }
  const b = walkReported(w.base, w.turns, cur, w.done);
  if (!b.deviated) return on(b);
  return { on: false, wait: false, hand: null };
}
