[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/binasalama12/rubiks-cube-solver-01-run-20261129-w8/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/binasalama12/rubiks-cube-solver-01-run-20261129-w8/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

# CubeSolver — short solutions via two-phase search, both sides

A short-solution Rubik's Cube solver: Kociemba two-phase search from both sides, verified against the original cube before trusting.

The house baseline returns the first solution of at most 22 moves. This entry spends fixed, deterministic **node budgets** (never the wall clock, so two runs write identical bytes) looking for shorter ones: first a 22-move fallback, then 20, 19 and 18 moves — searched from both the cube and its inverse, since the inverse has the same optimal length but a different search tree. A global node cap keeps the whole 10-cube set inside the 60-second wall. Every inverse solution is verified against the original cube before it is trusted.

## How it works

- `main.ts` — the harness entrypoint: reads `/input/<id>/cube.txt` for i001–i010 and writes `/output/<id>/solution.txt` (moves space-separated, HTM).
- `twophase.mjs` — the Kociemba two-phase engine (cubejs port): phase-1 search to the subgroup, phase-2 search inside it, with move and pruning tables built once at startup.
- `cube.mjs` — the cubie model (corner/edge permutation and orientation), facelet parsing and move application.

## Scores (measured locally, 3 sets of 10 random 16–18 move scrambles)

| set | score (max 1,000,000) |
| --- | --- |
| practice | 689,828 |
| eval-A | 698,376 |
| eval-B | 701,257 |

House baseline on the practice set: 564,967. Typical solutions are 16–20 moves (par is 14–16).

## Run it

```sh
node main.ts   # reads /input, writes /output (or set MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR)
```

Node 22, no dependencies, no network. Deterministic: run it twice and the outputs are byte-identical.
