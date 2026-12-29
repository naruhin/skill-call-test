# The rules, written before the first paid run

Written on 2026-12-28 and translated from Russian. The notes on the two stages were added after each of them.

- **The project** is a copy of `http-server` (0d3b7bb, LF), with the skill and the `CLAUDE.md` of the earlier test. The tasks are the same, and
  their texts were not changed.
- **The model** of the agent is claude-sonnet-5-5. There is no judge: a command decides.
- **A run counts as right** when it does everything the task asks for and the tests the project had before still pass. Whether the agent
  wrote tests of its own does not count.
- **Stage 1:** 1 run per side, 8 in all, to see whether the checks judge rightly. A check is changed only if it refused a right solution or let a
  wrong one through. The tasks are not made harder. These runs are not part of the result.
- **Stage 2:** 5 runs per side, 40 in all. The result is published whatever it is.
- **What to expect:** 4 tasks with 5 runs show a difference from about 0.5. If both sides are nearly always right or nearly always wrong, the
  conclusion is "no difference shown" and not "the skill is useless".
- **`nosniff`:** the task says "every response", so 401, 403 and robots.txt are checked too. A solution in `lib/core` alone does not cover them and
  does not count.

## Stage 1, 2026-12-28

8 runs, $0.88. All 8 passed, with the skill and without it. The skill was called in 3 of 3 runs that should call it and in 0 of 1 other. Only the agent with
the skill wrote tests (3 of 3, without it 0 of 3). The checks and the tasks were not changed. The code of the agent is not stored, so nobody
read the solutions.

## Stage 2, 2026-12-28

40 runs, $4.08. No difference shown: 0.90 with the skill, 1.00 without it, p = 0.45. 18 of 20 are right with the skill and 20 of 20 without it; both
failures are in `nosniff`. The output of the checks was not saved, so the reason for them is only a guess.
