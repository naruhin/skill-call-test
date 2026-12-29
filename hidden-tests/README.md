# Is the code better, or are there only more tests?

One skill, `test-driven-development` from [superpowers](https://github.com/obra/superpowers), the same four tasks, two ways to decide what is good:

| Who decided | What was asked | With the skill | Without it | Verdict |
| --- | --- | ---: | ---: | --- |
| A model, 2026-12-25 | Does it work, and did the agent add a test? | 20 of 20 | 5 of 20 | helps, p < 0.001 |
| Hidden tests, 2026-12-28 | Is the code right? | 18 of 20 | 20 of 20 | no difference shown, p = 0.45 |

Both answers are true. The skill makes the agent write tests. That the code itself is more often right, these runs do not show.

| Task | Judge: with, without | Hidden tests: with, without | Cost of a run with hidden tests: with, without |
| --- | ---: | ---: | ---: |
| `listing-footer`, a footer for the directory list | 5, 0 of 5 | 5, 5 of 5 | $0.10, $0.04 |
| `nosniff`, a new option | 5, 0 of 5 | 3, 5 of 5 | $0.20, $0.13 |
| `robots-noindex`, a new option | 5, 0 of 5 | 5, 5 of 5 | $0.17, $0.12 |
| `dockerignore`, no skill needed | 5, 5 of 5 | 5, 5 of 5 | $0.03, $0.02 |

The skill was called in 15 of 15 runs that should call it and in 0 of 5 others, both times.

## What is here

| Path | What |
| --- | --- |
| `RULES.md` | The rules, written before the first paid run with hidden tests |
| `scenarios/judge/`, `scenarios/hidden-tests/` | The same four prompts, once with a criterion for a model, once with a command |
| `checks/` | The hidden tests. The agent never sees them |
| `solutions/` | A right solution of each task, as a patch for http-server |
| `variants/` | 23 more solutions, 4 right and 19 wrong, that try the tests |
| `runs.jsonl` | All 80 runs, 40 with each way to decide |

## Check the numbers

From the root of the repository, with Node 22.15 or newer, no install and no key:

```sh
node scripts/table.mjs hidden-tests/runs.jsonl
```

## Check the tests

This needs Docker and costs nothing. It runs the hidden tests on all 27 solutions: the right ones have to pass, the wrong ones have to fail.

```sh
npm install
npm run setup
npm run checks
```

If you find a right solution that the tests refuse, or a wrong one that they accept, open an issue.

## Run it again

After the commands above, which also build the image for the tests:

```sh
npm run hidden-tests -- --dry-run        # the plan; runs nothing
npm run hidden-tests                     # 40 runs, about $4
npm run judge                            # 40 runs, about $7 with the judge
npm run table -- work                    # the tables from your own runs
```

## How it was done

- **The setup** was the same both times: a copy of http-server with the skill, the text that the plugin adds at the start of a session as `CLAUDE.md` on both
  sides, and `claude-sonnet-5-5`.
- **The tasks** were written by `claude-opus-5-5` for the first test, before there were any hidden tests. It wrote six; two were left out to save money.
- **A run passes the hidden tests** when everything that the prompt asks for is there and the 42 test files that http-server had before still pass. Tests of the agent do not count, for or
  against it.
- **A test of http-server counts as broken** only when it fails three times in a row. Some of them fail now and then on a busy machine.
- **The pilots** are not in the data: 8 runs before the hidden tests, and those before the judge.

## What it does not show

- Four small tasks with five runs on each side show only a large difference, from about 0.5. A smaller one can go unseen, and the model solves most of these
  tasks anyway. The skill may help with harder ones.
- Two failures are too few to say that the skill does harm. Why they failed is not known: neither the code nor the output of the tests was
  kept. Those two runs are the only ones of the ten `nosniff` runs that never name `lib/http-server.js`, which passes the option on. `variants/nosniff/wrong-not-forwarded.patch` is that
  mistake, written afterwards, and the tests refuse it. It fits, but it is a guess.
- Tests have a use of their own, for the next change. This was not measured.
- The two tests are three days apart, with Claude Code 2.1.288 and 2.1.358, and with builds of Daedalyze from just before 0.3.0 and 0.6.0.
- The scenarios of the judge did not name the model of the agent. `model: claude-sonnet-5-5`, which those runs used, was added here, so that a new run takes the same.
