// Shell-facing API over the (vendored, MPL) crystalcube engine.
// This file is part of the GPL-3.0 application code.
//
// Provides: live state tracking, mask-based step detection, optimal solving to a
// mask (with a cached pruning table), nearest-block selection, and progress —
// the primitives the UI/coaching shell needs.

import {
  Cube3x3,
  MOVESETS,
  SOLVED_FACELET_CUBE,
  invertMoves,
  type Cube3x3Mask,
  type Facelet3x3,
  type Move3x3,
  type RotationMove,
} from './engine/puzzles/cube3x3/index.ts';
import { genPruningTable, solve, type PruningTable } from './engine/search/index.ts';
import { NET_COORDS } from './blocks.ts';

export type { Move3x3, RotationMove, Cube3x3Mask };
export { Cube3x3, MOVESETS, SOLVED_FACELET_CUBE };

export interface StepSolverConfig {
  moveSet: readonly Move3x3[];
  pruningDepth: number;
  depthLimit: number;
  /** Roux steps: the moves as the hands name them with the block held bottom-left
   *  (M, r — notation.ts). `moveSet` stays outer turns until hold.ts resolveSolver
   *  renames these for the model against a particular block. */
  heldMoves?: readonly Move3x3[];
  /** Set by resolveSolver: the rotation that names this config's moves as the hands
   *  see them (model → held), so human-solve can judge comfort in the hands. */
  view?: readonly Move3x3[];
}

// --- state helpers ---

export function newSolved(): Cube3x3 {
  return new Cube3x3();
}

/**
 * Build a Cube3x3 from plain facelet string-arrays. The engine types facelets as
 * a `Facelet` string-union; this is the single spot that asserts our strings are
 * valid facelets, replacing the scattered `as never` casts at the constructor.
 */
function cubeFromFaceletArray(
  moveSet: Readonly<Move3x3[]>,
  facelets: string[],
  solvedFacelets: string[] = facelets,
): Cube3x3 {
  return new Cube3x3(moveSet, facelets as Facelet3x3, solvedFacelets as Facelet3x3);
}

/** Build a tracked cube directly from a net-order facelet string (for resync). */
export function cubeFromFacelets(netFacelets: string): Cube3x3 {
  return cubeFromFaceletArray(MOVESETS.Full, netFacelets.split(''));
}

/**
 * Find a short move sequence (<= maxDepth outer turns) that takes `from` to `to`,
 * for reconciling small BLE drift (a missed move or two) without losing the move
 * history. Returns the moves, or null if not reachable within the cap.
 */
export function findBridge(from: Cube3x3, to: Cube3x3, maxDepth = 4): Move3x3[] | null {
  const target = to.encode();
  if (from.encode() === target) return [];
  const moves = MOVESETS.RUFLDB;
  const dfs = (cube: Cube3x3, depth: number, last: string, path: Move3x3[]): Move3x3[] | null => {
    if (cube.encode() === target) return [...path];
    if (depth === 0) return null;
    for (const m of moves) {
      if (m[0] === last) continue;
      const r = dfs(cube.clone().applyMove(m), depth - 1, m[0], [...path, m]);
      if (r) return r;
    }
    return null;
  };
  for (let d = 1; d <= maxDepth; d++) {
    const r = dfs(from, d, '', []);
    if (r) return r;
  }
  return null;
}

/**
 * State-based "is this step solved?" — works from ANY cube state (no move history
 * needed), so it stays correct after a resync. A mask is solved when its
 * solved-facelets match the solved cube and (for EO masks) all edges are oriented.
 */
export function isMaskSolvedState(cube: Cube3x3, mask: Cube3x3Mask): boolean {
  const f = cube.stateData;
  for (const i of mask.solvedFaceletIndices) if (f[i] !== SOLVED_FACELET_CUBE[i]) return false;
  if (mask.eoFaceletIndices && !cube.EO.every((good) => good)) return false;
  return true;
}

export function parseMoves(s: string): Move3x3[] {
  return Cube3x3.parseNotation(s) ?? [];
}

/** Apply one move to a tracked state, returning a new Cube3x3 (immutable-style). */
export function applyMove(state: Cube3x3, move: Move3x3): Cube3x3 {
  return state.clone().applyMove(move);
}

export function applyMoves(state: Cube3x3, moves: Move3x3[]): Cube3x3 {
  return state.clone().applyMoves(moves);
}

/** Facelet string (U R F D L B + masked markers) for rendering. */
export function faceletString(state: Cube3x3): string {
  return state.stateData.join('');
}

// --- detection + progress ---

/** Fraction (0..1) of a mask's solved-facelets currently matching the solved cube. */
export function maskProgress(state: Cube3x3, mask: Cube3x3Mask): number {
  const facelets = state.stateData;
  const idxs = mask.solvedFaceletIndices;
  if (idxs.length === 0) return 1;
  let ok = 0;
  for (const i of idxs) if (facelets[i] === SOLVED_FACELET_CUBE[i]) ok++;
  return ok / idxs.length;
}

// --- solving ---

const tableCache = new Map<string, PruningTable>();
function maskKey(mask: Cube3x3Mask, cfg: StepSolverConfig): string {
  // The move set by content, not length: Roux sets for different blocks are the
  // same size but different moves (notation.ts heldMoveSet), and sharing a table
  // between them would prune with the wrong distances.
  return `${mask.solvedFaceletIndices.join(',')}|${mask.eoFaceletIndices?.join(',') ?? ''}@${cfg.pruningDepth}#${[...cfg.moveSet].sort().join(' ')}`;
}

/** How many pruning tables have been built (and are kept) — for harnesses
 *  measuring what a drill costs in memory (scripts/roux-coach-check.ts). */
export function solverTableCount(): number {
  return tableCache.size;
}

function getTable(mask: Cube3x3Mask, cfg: StepSolverConfig): PruningTable {
  const key = maskKey(mask, cfg);
  let t = tableCache.get(key);
  if (!t) {
    const solvedMasked = new Cube3x3([...cfg.moveSet]).applyMask(mask);
    t = genPruningTable(solvedMasked, { name: key, pruningDepth: cfg.pruningDepth });
    tableCache.set(key, t);
  }
  return t;
}

/**
 * Optimal solution(s) bringing `scramble` (moves from solved) to the masked
 * step. `scramble` is typically the full move history so far, so this also
 * works mid-solve for hints.
 */
export function solveToMask(
  scramble: Move3x3[],
  mask: Cube3x3Mask,
  cfg: StepSolverConfig,
  preRotation: RotationMove[] = [],
  maxSolutionCount = 3,
): Move3x3[][] {
  const translated = [...invertMoves(preRotation), ...scramble, ...preRotation];
  const puzzle = new Cube3x3([...cfg.moveSet]).applyMask(mask).applyMoves(translated);
  const table = getTable(mask, cfg);
  try {
    return solve(puzzle, table, {
      pruningDepth: cfg.pruningDepth,
      depthLimit: cfg.depthLimit,
      maxSolutionCount,
    });
  } catch {
    // The vendored solver throws if no solution exists within depthLimit.
    // Treat that as "no suggestion" rather than crashing a hint/score.
    return [];
  }
}

/** Single optimal solution, or null. */
export function optimalToMask(
  scramble: Move3x3[],
  mask: Cube3x3Mask,
  cfg: StepSolverConfig,
  preRotation: RotationMove[] = [],
): Move3x3[] | null {
  const sols = solveToMask(scramble, mask, cfg, preRotation, 1);
  return sols[0] ?? null;
}

// --- state-based solving (no move history needed) ---
//
// solveToMask needs the move trail from solved to build its puzzle. After a BLE
// resync the trail is unknown, but the LIVE cube state still fully determines the
// solution. We reconstruct the exact same masked puzzle from the cube's facelets
// by mapping each sticker to its home (solved) position. Proven equivalent to
// solveToMask across thousands of random states (blocks, block+EO, and EO).

// Cubies = facelets sharing a 3D coordinate; within a cubie colours are distinct,
// so colour -> solved-facelet-index is unambiguous.
const CUBIE_GROUPS: number[][] = (() => {
  const by = new Map<string, number[]>();
  NET_COORDS.forEach((c, i) => {
    const k = c.join(',');
    (by.get(k) ?? by.set(k, []).get(k)!).push(i);
  });
  return [...by.values()];
})();
const HOME_BY_COLORSET = new Map<string, Map<string, number>>();
for (const g of CUBIE_GROUPS) {
  const cs = g.map((i) => SOLVED_FACELET_CUBE[i]).sort().join('');
  const m = new Map<string, number>();
  g.forEach((i) => m.set(SOLVED_FACELET_CUBE[i] as string, i));
  HOME_BY_COLORSET.set(cs, m);
}

/** For each facelet position, the solved index of the sticker currently there.
 * Colour-identified, so it "sees through" whole-cube rotations — the basis for
 * axis-agnostic EO (evaluate EO against whichever axis is rotated to front). */
export function homePermutation(state: readonly string[]): number[] {
  const home = new Array<number>(54);
  for (const g of CUBIE_GROUPS) {
    const cs = g.map((i) => state[i]).sort().join('');
    const map = HOME_BY_COLORSET.get(cs);
    if (!map) return []; // unrecognisable state — fail safe (no suggestion)
    for (const j of g) {
      const h = map.get(state[j]);
      if (h === undefined) return [];
      home[j] = h;
    }
  }
  return home;
}

function maskedSolvedFacelets(mask: Cube3x3Mask): string[] {
  const solved = new Set<number>(mask.solvedFaceletIndices as readonly number[]);
  const eo = new Set<number>((mask.eoFaceletIndices ?? []) as readonly number[]);
  return [...Array(54).keys()].map((i) =>
    solved.has(i) ? (SOLVED_FACELET_CUBE[i] as string) : eo.has(i) ? 'O' : 'X',
  );
}

/**
 * Optimal solution(s) bringing the LIVE cube to the masked step, computed from
 * its current state alone (no move history) — so it stays correct after a resync.
 */
export function solveFromStateMulti(
  cube: Cube3x3,
  mask: Cube3x3Mask,
  cfg: StepSolverConfig,
  maxSolutionCount = 3,
): Move3x3[][] {
  const ms = maskedSolvedFacelets(mask);
  const home = homePermutation(cube.stateData);
  if (home.length === 0) return [];
  const masked = [...Array(54).keys()].map((j) => ms[home[j]]);
  const puzzle = cubeFromFaceletArray([...cfg.moveSet], masked, ms);
  const table = getTable(mask, cfg);
  try {
    return solve(puzzle, table, {
      pruningDepth: cfg.pruningDepth,
      depthLimit: cfg.depthLimit,
      maxSolutionCount,
    });
  } catch {
    return [];
  }
}

/**
 * Cheap, search-free "is EO solved?" from the live state, for an EO-edges mask
 * (solvedFaceletIndices may be empty; eoFaceletIndices flags the oriented orbit).
 * Equivalent to solveFromState(...).length === 0 but O(54) — the masked current
 * facelets equal the masked solved facelets. Colour-identified, so it is correct
 * on a cube that has been whole-rotated to choose a side axis (where cube.EO,
 * which reads centres dynamically, is NOT a valid measure).
 */
export function isEoSolvedFromState(cube: Cube3x3, mask: Cube3x3Mask): boolean {
  const ms = maskedSolvedFacelets(mask);
  const home = homePermutation(cube.stateData);
  if (home.length === 0) return false;
  for (let j = 0; j < 54; j++) if (ms[home[j]] !== ms[j]) return false;
  return true;
}

/** Single optimal solution from the live cube state, or null. */
export function solveFromState(
  cube: Cube3x3,
  mask: Cube3x3Mask,
  cfg: StepSolverConfig,
): Move3x3[] | null {
  return solveFromStateMulti(cube, mask, cfg, 1)[0] ?? null;
}
