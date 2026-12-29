# Does the agent call your skill?

Tasks, scripts and results of a test of 16 popular agent skills with Claude Code. Two questions:

1. Given an ordinary request that fits a skill, does the model call the skill by itself?
2. If it does, is the result better than without the skill?

Run on 2026-12-28 with Claude Code 2.1.358 and `claude-sonnet-5-6`. The runs were made with
[Daedalyze](https://github.com/naruhin/daedalyze) 0.5.0, an open-source tool by the author of this test.

A second test asks whether the code gets better: [one skill, graded by a model and by hidden tests](hidden-tests/README.md), 80 runs. The model said
that it helps, the tests showed no difference.

The test was made with Claude Code: it prepared and ran everything within a budget set by the author, and wrote the scripts and this page.
The tasks were written and graded by `claude-opus-5-5`.

## Results

| Skill | From | Called when it should be |
| --- | --- | ---: |
| `web-design-guidelines` | vercel-labs/agent-skills | 12 of 12 |
| `supabase-postgres-best-practices` | supabase/agent-skills | 12 of 12 |
| `brainstorming` \* | obra/superpowers | 12 of 12 |
| `systematic-debugging` \* | obra/superpowers | 12 of 12 |
| `verification-before-completion` \* | obra/superpowers | 12 of 12 |
| `caveman-commit` | juliusbrussee/caveman | 11 of 12 |
| `domain-modeling` | mattpocock/skills | 10 of 12 |
| `code-simplification` | addyosmani/agent-skills | 10 of 12 |
| `emil-design-eng` | emilkowalski/skills | 10 of 12 |
| `tdd` † | mattpocock/skills | 9 of 12 |
| `code-review-and-quality` | addyosmani/agent-skills | 9 of 12 |
| `frontend-design` | anthropics/skills | 6 of 12 |
| `codebase-design` | mattpocock/skills | 5 of 12 |
| `vercel-react-best-practices` | vercel-labs/agent-skills | 2 of 12 |
| `diagnosing-bugs` | mattpocock/skills | 0 of 12 |
| `security-audit` | cloudflare/security-audit-skill | 0 of 12 |

\* With the text that the superpowers plugin adds at the start of every session. Without it, on the same tasks,
`systematic-debugging` was called in 0 of 12 runs and `brainstorming` in 12 of 12.

† Called when asked for test-first work. Three of its four tasks say "test-first" or "red-green-refactor", and there it was called in 9 of 9 runs. The fourth
only asks for tests: 0 of 3. So this row does not show that the skill is called on an ordinary request.

On tasks that do not fit, no skill was called in any of 96 runs. Asked for by name, `diagnosing-bugs` and `security-audit` were
each called in one run of one; these two runs are not in the data.

| Skill | Good results with it | Without it | Verdict |
| --- | ---: | ---: | --- |
| `emil-design-eng` | 0.95 | 0.30 | helps |
| `web-design-guidelines` | 0.80 | 0.55 | helps in one task of four |
| `supabase-postgres-best-practices` | 1.00 | 0.95 | no difference |

This is not a ranking. Read [what it does not show](#what-it-does-not-show) before you quote a number.

## What is here

| Path | What |
| --- | --- |
| `tasks/<skill>/` | Six requests for each skill, four that fit it (`pos`) and two that do not (`neg`), with the criterion of a good result |
| `results/runs.jsonl` | Every run: whether the skill was called, the grade and its reason, time and cost |
| `results/cards/` | The result of the three full tests as pictures |
| `hidden-tests/` | The second test: scenarios, hidden tests, solutions, rules and 80 runs |
| `scripts/skills.mjs` | Every skill and project, with the commit that was tested |

The skills and the projects are not copied here. `setup` downloads them from their repositories.

## Check the numbers

This needs only Node 22.15 or newer, no install and no key:

```sh
node scripts/table.mjs
```

## Run it again

You need Docker, git and Node 22.15 or newer. The runs call a model and cost money: about $26 for the first part, $3 for the second and
$14 for the third.

```sh
npm install
npm run setup                            # downloads the skills and projects into work/
npm run called -- tdd --dry-run          # the plan and the cost limit of one skill; runs nothing
```

Set `ANTHROPIC_API_KEY`, or `CLAUDE_CODE_OAUTH_TOKEN` for a Claude subscription. Then:

```sh
npm run called -- tdd                    # one skill; without a name, all sixteen
npm run without-start-text               # two superpowers skills without the text of their plugin
npm run helps -- emil-design-eng         # with the skill and without it, graded by a second model
npm run table -- work                    # the tables from your own runs
```

Every skill shows its plan and asks before it starts. `--max-cost 1` sets a limit in dollars for each skill. The grading also needs
the `claude` CLI on your machine.

`package.json` installs Daedalyze 0.6.1, not the 0.5.0 of the original runs. Up to 0.5.1 it followed links that an agent had left behind, so on Linux a file of
your machine could reach the grading model. The version of Claude Code and the grading model are the same in both. Since 0.6.0 the duration of a run is that of the agent alone, so yours will be a
little shorter.

## How it was done

- **Skills** were picked by their installs on [skills.sh](https://skills.sh), among those that the model may call by itself and that need no network and no
  browser.
- **One installed skill at a time**, next to the 13 that Claude Code brings itself, such as `code-review` and `security-review`. None of
  those was called in any run. Each skill went into a copy of a real project: [http-server](https://github.com/http-party/http-server),
  [shadcn-admin](https://github.com/satnaing/shadcn-admin) or [basejump](https://github.com/usebasejump/basejump).
- **The tasks** were written by `claude-opus-5-5` from the text of the skill. None of them names it.
- **Called:** three runs of each task. A log of the session shows whether the skill was opened.
- **Helps:** five runs of each fitting task with the skill and five without it, graded by `claude-opus-5-5` against the criterion in
  the task file.
- **Each run** starts in a new container that can reach nothing but the API of the model.
- **Line ends:** the original runs were made on Windows, with CRLF in most files; `setup` writes LF. Apart from that the copies are the
  same, and Claude Code sent the description of every skill to the model with CRLF too.

## What it does not show

- It is one model, one project for each skill and twelve runs. Zero of twelve still leaves room for a skill that is called now and then.
- The model that wrote the tasks and criteria had read the skill. "Helps" means that the skill does what it promises, not that the
  code is better in general.
- `web-design-guidelines` won by its format, a file and a line for each finding, which its criterion asks for.
- `emil-design-eng-pos-4` is a poor task: it asks to animate a menu that is animated already. Without it the scores are 0.93 and 0.40.
- The tasks of `tdd` nearly name the skill: three of four use its own words.
- Nobody answered questions, which is unfair to skills that work by asking them. Packages could not be installed.
- Three runs ran out of time. Their cost is not known, and the one of them in the third part has no grade.

## Is a task unfair to your skill?

Open an issue with a better one. A task is one YAML file in `tasks/<skill>/`.

## License

Apache-2.0 for the tasks, scripts and results. The skills and projects belong to their authors and have their own licenses.
