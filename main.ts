// rubiks-cube-solver-01 — variant "both-sides": Kociemba two-phase search
// from both sides of the cube.
//
// The house baseline takes the FIRST solution of at most 22 moves. This
// entry spends a fixed, deterministic NODE budget (never the wall clock, so
// two runs write identical bytes) looking for shorter ones, searching each
// cube twice: forwards, and backwards from its inverse. The inverse cube
// has the same optimal length, but its search tree is a different tree, so
// a short solution the forward search misses can turn up there (on the
// practice set the inverse search finds an 18-move solution for a cube
// whose forward search stops at 20). A solution of the inverse cube is
// inverted move by move to solve the original.
//
//   stage A: forward, first solution of at most 22 moves (fallback)
//   stage B: forward, first solution of at most 20 moves
//   stage C: inverse,  first solution of at most 20 moves
//   stage D: forward, first solution of at most 19 moves
//   stage E: inverse,  first solution of at most 19 moves
//   stage F: forward, first solution of at most 18 moves
//   stage G: inverse,  first solution of at most 18 moves
// Each stage keeps the shortest solution found so far; a cube already
// solved in 15 moves or fewer is left alone. The search itself is make.fun's
// two-phase 1.0.0 engine (twophase.mjs / cube.mjs, MIT, see NOTICE):
// Herbert Kociemba's two-phase algorithm as cubejs 1.3.2 implements it.
// This file is the driver that budgets it and searches both sides.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fixed node budgets per stage (deterministic: the search counts nodes,
// never the clock). Worst case over a 10-cube set is about 40 s of this
// machine's search; the typical set finishes far sooner because first:true
// stops each stage at its first solution.
const STAGES = [
  { side: 'fwd', maxLength: 22, nodes: 5_000_000 },
  { side: 'fwd', maxLength: 20, nodes: 50_000_000 },
  { side: 'inv', maxLength: 20, nodes: 50_000_000 },
  { side: 'fwd', maxLength: 19, nodes: 20_000_000 },
  { side: 'inv', maxLength: 19, nodes: 20_000_000 },
  { side: 'fwd', maxLength: 18, nodes: 8_000_000 },
  { side: 'inv', maxLength: 18, nodes: 8_000_000 },
];
// A global node cap for the whole set: the sandbox gives one 60 s wall for
// all ten cubes, so the optional stages stop once the set has spent this
// much search, however slow the machine is. Stage A (the guaranteed
// fallback) always runs, so every cube is always answered.
const GLOBAL_NODE_CAP = 800_000_000;
const STOP_AT = 15;

// The inverse cube: C . C^-1 is solved. Corners invert by reversing the
// permutation and negating the twist; edges the same with flips unchanged
// (a flip is its own inverse mod 2).
function inverseCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[cube.cp[i]] = i; inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[cube.ep[i]] = i; inv.eo[cube.ep[i]] = cube.eo[i]; }
  return inv;
}
// Invert one move: quarter turns swap direction, half turns stay.
const invMove = (m) => (m % 3 === 1 ? m : m % 3 === 0 ? m + 2 : m - 2);
// Invert a whole solution: reverse the order, invert each move.
const invertSolution = (moves) => moves.slice().reverse().map(invMove);

initTables();
let spentTotal = 0;
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const inv = inverseCube(cube);
  let best = null;
  for (let si = 0; si < STAGES.length; si++) {
    const s = STAGES[si];
    if (best !== null && best.length <= STOP_AT) break;
    if (best !== null && best.length <= s.maxLength) continue;
    // Stage A always runs; later stages only while the set is under its
    // global node cap.
    if (si > 0 && spentTotal >= GLOBAL_NODE_CAP) break;
    const target = s.side === 'fwd' ? cube : inv;
    const r = solve(target, { maxLength: s.maxLength, nodes: s.nodes, first: true });
    spentTotal += r.nodes;
    if (r.moves === null) continue;
    const moves = s.side === 'fwd' ? r.moves : invertSolution(r.moves);
    // A solution from the inverse side must solve the original cube; check
    // it before trusting it (a wrong inverse would score 0 on this cube).
    if (s.side === 'inv' && !cube.clone().apply(moves).isSolved()) continue;
    if (best === null || moves.length < best.length) best = moves;
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
