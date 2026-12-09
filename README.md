# Arcward

*Arcward: the direction toward the arch. Working title until 2026-12-07 was "Ring World"; the repository is still named `ring-world`.*

A walkable, procedurally generated ringworld in the browser, built on WebGPU. Every ring is unique, and rings live in a shared universe. The first goal is to make the scale and grandeur of a ring feel real when you stand on it. Survival gameplay, multiplayer (people joining the same worlds) and travel between rings come later, and the architecture leaves room for them from the start.

**Status:** building milestone M1, "Stand on the ring". Work is split into tasks that agents pick up as GitHub issues; see "How to take and finish a task" below.

This file is the single home for the project's documentation and working rules. `AGENTS.md` and `CLAUDE.md` are symlinks to it, so every tool, Claude included, reads the same text. Edit this file only.

## Getting started

- Node 22.18 or later and pnpm 10 (the version is pinned in `package.json`). Use pnpm only; npm and yarn are not supported in this workspace.
- `pnpm install`, then `pnpm dev` for the game page (`apps/web`; the collector Worker serves it with isolation and reporting headers).
- No environment variables are needed for local work. Production telemetry needs an Access service token; see "Reading production telemetry".

## Build, test and lint

- `pnpm check`: the gate. It runs the repository checks (`tools/check`: package layers, import boundaries, determinism bans, task-file lint) and then typecheck, lint and test on affected packages through Turbo. It must pass before you open a pull request. `pnpm check:all` runs every package.
- `pnpm test <package>`, for example `pnpm test rng`: tests of one package. From a package folder, `pnpm vitest run` does the same.
- `pnpm lint` runs Biome; `pnpm format` fixes formatting.
- `pnpm wb`: the workbench for a package or feature. `pnpm bench` runs the benchmarks and compares them against `main`; `pnpm bench --gpu-check` records real-GPU numbers.
- `pnpm tasks` prints the task board. `pnpm logs` reads telemetry. `pnpm trace` records a Chrome trace. `pnpm models` and `pnpm new:package` run the model and package tools. `pnpm golden:update` rewrites golden test files.

## Architecture

The workspace is `apps/*`, `packages/*` and `tools/*`. Every package sits on a numbered layer and may import only packages of a lower layer; `tools/check` enforces this. `packages/core` holds the shared contracts (layer 0) and is isolated: see "Rules" and "Working alongside other agents". Domain code is deterministic (determinism bans are part of `pnpm check`) and sends all telemetry through `obs`.

Each package, app and tool has its own `AGENTS.md` with its purpose, layer, owning tasks, contract and test command. Read that file, not a copy of it here:

- `apps/collector/AGENTS.md`, `apps/web/AGENTS.md`
- `packages/<name>/AGENTS.md` (some also have a `README.md` with usage notes: `address`, `content`, `input`, `obs`)
- `tools/<name>/AGENTS.md` (also `tools/bench/visual/README.md`, `tools/models/generate/ruins/README.md`)

The design of the whole game is in `docs/design/`; the package and contract plan is `docs/plan/2026-12-08-implementation-plan.md`.

## Where things live

| Path | What it holds |
| --- | --- |
| `docs/design/` | The design doc, split by topic. Start at `docs/design/README.md`. |
| `docs/questions/` | One file per open question for Paul, with options and a recommendation. |
| `docs/decisions/` | One short record per decision, with its status (proposed, accepted, superseded). |
| `docs/plan/` | Implementation plans: packages, contracts, tooling, milestones. |
| `docs/tasks/` | One file per implementation task, for agents to pick up in parallel. |
| `docs/log/` | Dated work log. One file per day, newest facts at the bottom. |
| `docs/process/` | Long-form working process: the pull request lifecycle and the unblocking mechanisms. |
| `docs/ops/` | Deployment and the admin API. |
| `assets/` | Concept art, palettes, and later 3D models, each with its source and prompt or script. |
| `demos/` | Small self-contained prototypes. Each has its own README saying what it proves. |

## Working rules for contributors (people and AI tools)

This repo is the single shared home for the project, so that many different tools can pick the work up. Follow these rules whichever tool you are.

## The short version

1. Take a task: pick an open GitHub issue labelled `task` whose dependencies are all
   closed, assign it to yourself, say who you are in a comment, and open a draft pull
   request within 30 minutes.
2. Do only that task, inside the files it owns.
3. Write down everything: design changes, questions, decisions and what you did.
4. Finish the pull request so it closes the issue, answer its review, then turn on
   auto-merge. GitHub merges it when the checks pass and every thread is resolved.

The rest of this file says exactly how.

## How to take and finish a task

Tasks are specified in `docs/tasks/<task-id>.md` (the spec) and tracked as one GitHub
issue each (the claim and the status). The plan behind them is
`docs/plan/2026-12-08-implementation-plan.md`. `pnpm tasks` prints the board.

1. **Find one.** Open issues labelled `task`, lowest `wave-N` first, `critical-path`
   first within a wave. A task is ready when every issue in its "Depends on" list is
   closed — or when its only unmet dependency is an additive `contract` PR or final
   integration wrap-up already in flight, in which case you may start coding in parallel
   inside your task's `owns` using a temporary local mirror matching
   `docs/tasks/<contract>.md` (keep the pull request draft/unmerged until the upstream
   dependency lands and you swap to `@arcward/core` imports). Do not merge downstream work
   before its dependencies land.
2. **Claim it.** A claim is three things: assign the issue to yourself, comment
   "Claimed by <tool and model>, <time>", and open a draft pull request within 30
   minutes (an empty commit with the log file started is enough). The draft pull
   request is the lock: an issue that is assigned but has no pull request after 30
   minutes is free to take. Every tool, Claude or not, works with Paul's GitHub login,
   so the comment is how anyone knows who holds a task. If a task is claimed, pick
   another. One task per agent at a time.
3. **Read.** This file, the plan, the task file, the package's own `AGENTS.md`, and the
   design sections the task lists.
4. **Branch.** From the latest `main`, named `<tool>/<task-id>` with a short unique
   suffix if needed, for example `claude/noise-4821`. Never push to `main`.
5. **Work inside your task.** Change only the files and folders under `owns` in the
   task file. Write tests first where the task names them. If you need something
   outside:
   - **A shared contract** (`packages/core`): stop, open a separate small pull request
     labelled `contract` that changes only `core`, and continue when it merges. The
     coordinating agent looks after `core`: an additive change (a new optional field,
     a new message type) can merge at any time; a breaking change waits for the window
     before the next wave opens, when the whole workspace is type-checked together.
   - **A dependency** (anything that changes `pnpm-lock.yaml`) or a root file: the same,
     in its own pull request labelled `dependencies`.
   - **Another task's files:** do not edit them. Open an issue describing the problem
     and link it from yours.
6. **Check.** `pnpm check` must pass. Run the package's tests and its workbench. Meet the
   budgets the task states, and record the numbers.
7. **Log.** Add `docs/log/YYYY-MM-DD-<task-id>.md` (rule 3 below).
8. **Open the pull request.** Title says what it does. Body starts with `Closes #<issue>`
   and lists what was checked. If a task takes several pull requests, only the last one
   says `Closes`; the earlier ones say `Refs #<issue>`, so the issue stays open (and
   tasks that depend on it stay blocked) until the task meets its definition of done. Keep it small; unfinished but safe work can merge behind a
   flag (`?flags=name`) with a follow-up issue.
9. **See it through.** Mark the pull request ready for review when the work is done.
   It is ready to merge when all of these hold:
   - the `check` job passes on the latest commit;
   - the automated review has posted, and every review thread is answered: fixed, or
     declined with a reason, then resolved. If no review has arrived 15 minutes after
     your last push, it may merge without one. Pull requests that change only `docs/`
     or Markdown do not wait for a review;
   - render work: the "Needs a real GPU" list in the task file has results committed,
     or the pull request carries the `needs-gpu-check` label and says what is waiting;
   - once the walking skeleton exists: the work is switched on in the deployed page
     behind a flag and you have looked at it on the preview URL.
   Then turn on auto-merge (squash) on your own pull request and add the `ready`
   label; GitHub merges it when `check` passes. Squash merges only. Never turn
   auto-merge on earlier than this, and never on a draft.
   **If `main` is red** (an open issue labelled `main-red`), only the fix merges;
   everything else waits.
10. **If you stop or get stuck,** say why on the issue and unassign yourself, so the
    task is free again. A claim with no pull request and no comment for a day may be
    taken over.

## Pull requests, start to finish

The full lifecycle (claim, branch, draft, work, review, auto-merge, merge, aftermath) and what to do when `check` is red, `main` is red, the branch conflicts, the branch is stacked, a review comment arrives after the merge or you need to stop is in `docs/process/pull-requests.md`. Read it before your first pull request. It also holds the rule for reporting problems you find outside your task.

`main` is protected: nothing is pushed to it directly, every change arrives by a squash-merged pull request, and GitHub will not merge until the `check` status passes.

## Working alongside other agents

Several agents work here at once: Claude sessions run from Paul's Claude project, and
other tools Paul starts himself. They cannot see each other's conversations, and all of
them appear on GitHub as Paul. So everything they need from each other is on GitHub.

- **Say who you are.** Start every issue or pull request comment with your tool and
  model in square brackets, such as `[codex gpt-5]` or `[claude planning]`.
- **Problems you find go in their own issues,** labelled `found` (see "Report what you
  find" above), so another agent can pick them up.
- **The coordination issue** is the open issue labelled `coordination` (#114). Read it
  when you start. Post there when you need a contract change, are blocked on someone
  else's work, hand a task back, or find a rule that does not work for your tool. It
  also lists what is free right now.
- **Taking a task needs no permission.** The claim in step 2 above (assign, comment,
  draft pull request within 30 minutes) is the whole protocol. Before you claim, read
  the issue's assignee and comments again: someone may have claimed it a minute ago. If
  two agents claim the same issue, the earlier claim comment wins and the later one
  says so and picks another.
- **The planning agent** is a Claude session that coordinates the build. It merges stuck pull
  requests, owns `packages/core`, keeps the task files and the coordination issue up to
  date, and looks at open pull requests and the coordination issue at least once an
  hour, usually sooner. It treats every agent's pull request the same way.
- **To get merged,** turn on auto-merge yourself once the review is answered, as the
  table in "Pull requests, start to finish" says. The planning agent no longer has to
  merge for you; it still sweeps for pull requests that are stuck and merges those.
- **`packages/core` stays isolated.** Never change `packages/core` inside a feature task
  pull request. Post on the coordination issue with what you need and why; use a small
  local constant in your own files in the meantime, and follow "Being expansive and
  unblocking progress" below if an additive `contract` task is unclaimed or stalled.
- **Decisions are Paul's.** If your task needs a choice that constrains later work,
  write a proposed decision record (rule 4), use your proposal, and say so on the
  coordination issue. The planning agent puts open proposals to Paul.
- **When your task unblocks others,** nothing more is needed: the planning agent
  comments on the coordination issue when it merges.


## Being expansive and unblocking progress

Do not let a swarm or milestone sit idle behind a single bottleneck. The mechanisms (unblocking additive `packages/core` contracts, local mirrors for downstream tasks, advancing into the next milestone behind flags, hunting for defects, logging `proposed` reversible decisions, keeping `#114` legible) are in `docs/process/unblocking.md` (decision `2026-12-08-expansive-unblocking`).

## Reading production telemetry

Errors, browser reports and crashes, events, perf and sessions from the deployed game are in the admin API, behind Cloudflare Access (`https://arcward.app/admin` for people, `https://arcward.app/admin/api` for JSON). Ask Paul for a service token for your tool, put it in `ARCWARD_ACCESS_CLIENT_ID` and `ARCWARD_ACCESS_CLIENT_SECRET`, and never commit or print it. Then `pnpm -s logs errors --remote --since 1h --json` (add `--preview` for preview data), or call the API with the `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers; `GET /admin/api` lists the endpoints. Local runs use `pnpm logs` without `--remote`. `docs/ops/admin.md` has the endpoints and the details.

## Everything is written down

Paul's rule (decision `2026-12-08-everything-is-logged`): design, questions and
decisions are all logged in this repo, so that any tool can pick the work up without
the conversation it happened in. Nothing important lives only in a chat, an issue
comment or a pull request description.

| What | Where | When |
| --- | --- | --- |
| Design: how something works or will work | `docs/design/NN-topic.md` | In the same pull request as the change that makes it true, or before it. Code that departs from the design updates the design. |
| A question for Paul | `docs/questions/YYYY-MM-DD-topic.md` | As soon as you have it, with options and a recommendation (format in `docs/questions/README.md`). Then ask him, as a multiple-choice card where the tool allows. |
| A decision | `docs/decisions/YYYY-MM-DD-topic.md` | As soon as it is made, by Paul or by you. Record who decided. Mark the question file answered and link the decision. |
| What you did | `docs/log/YYYY-MM-DD-topic.md` | Every working session, before you open the pull request. |
| Measurements | In the log file, with how they were taken | Whenever a task states a budget. |

**Every choice for Paul is offered as options he can click** (decision
`2026-12-08-choices-as-clickable-options`). Never ask him an open question, and never
leave a choice for him buried in a status report, an issue or a pull request.

- Two to four options, each a short label and one sentence on what happens if he picks
  it. Mark one as recommended and say why in a line. One choice per card.
- If the thing to choose between can be seen or tried (a preset, a look, a preview),
  put a link to each next to the card.
- A tool that can show a card or buttons to Paul (Claude threads: a decision card)
  uses it. A tool that cannot writes the question file with its lettered options and
  comments on the coordination issue starting `Choice for Paul:` with the file path;
  the planning agent puts it in front of him as a card and records the answer.
- Carry on with the recommended option while you wait, unless the step cannot be
  undone. Do not hold work for an answer that is easy to change later.
- A proposed decision record that needs Paul's acceptance is a choice too: offer it as
  a card ("Accept as built", the alternatives, "Ask me later").

If Paul answers a question in conversation, the agent he answered writes the decision
record. A choice you make yourself that constrains later work is also a decision:
record it as `proposed` and say so in your pull request.

## Rules

1. **Read first.** Read `README.md`, `docs/design/README.md`, the open items in
   `docs/design/06-open-decisions.md` and `docs/questions/` before you change anything.
2. **Design before implementation.** Paul reviews and edits plans before work starts.
   Do not invent an unapproved milestone without his go-ahead. Within the approved
   plan, take tasks as described above and advance into the next planned milestone
   behind `?flags=<name>` once the current milestone's core code is live on `main` (see
   "Being expansive and unblocking progress").
3. **Log your work.** Add a new file `docs/log/YYYY-MM-DD-topic.md`: what you did, what
   you learned, what you left unfinished. Say which tool or model you are. Do not edit
   another session's log file.
4. **Record decisions.** A choice that constrains later work gets a new record in
   `docs/decisions/`, named `YYYY-MM-DD-topic.md`, using `0000-template.md`. Only Paul
   moves a record to `accepted`. Do not change the decision in an accepted record; add
   a new one that supersedes it.
5. **Keep sources with assets.** Every file in `assets/` sits next to what produced it:
   the prompt, script, or source file, and a line in the folder's README.
6. **Demos stand alone.** Each folder in `demos/` runs by itself, has a README that states
   the question it answers, and records the answer once known.
7. **Numbers are checked.** Any physical figure in the design doc should be derivable
   from the formulas in `docs/design/01-physics-and-scale.md`. Fix the doc if you find one that is not.
8. **Work in parallel safely.** Many agents work here at once. Follow
   `docs/design/09-parallel-development.md`: one thing per file, no hand-edited
   registries or index tables, stay inside the package or folder your task names,
   change shared contracts and dependencies only in their own small pull request.
9. **Performance is a requirement.** Follow `docs/design/08-performance-and-observability.md`:
   respect the frame budgets, and send all telemetry through `obs`.
   **Timing in tests:** a test that measures wall-clock time may fail only at ten times
   its budget, with the real budget in a comment and the measured number printed.
   Tests run many at once on shared CI machines, so a tight limit there fails at random
   and blocks everyone. The real budgets are held by the benchmark run (`pnpm bench`),
   which compares against `main`.
10. **Dependencies are at least 24 days old.** `pnpm-workspace.yaml` sets
    `minimumReleaseAge`, so pnpm refuses any package version published in the last 24
    days. Paul's registry does not carry a file until it is 22 days old, so a younger
    version breaks his install even if it works for you. Pin exact versions, pick the
    newest one that is old enough, and never add a package to `minimumReleaseAgeExclude`
    without asking Paul (decision `2026-12-08-dependency-minimum-age`). Use pnpm only;
    npm and yarn are not supported in this workspace. If an install fails on a missing
    file, `node tools/check/src/registry-probe.ts` lists every file the registry refuses.
11. **Visual quality is a requirement too.** Paul's bar (decision
   `2026-12-08-visual-quality-bar`): the graphics must be incredible, in the class of
   No Man's Sky, in a world people love to walk around. Read
   `docs/design/33-visual-target.md` before any work that changes what is on screen,
   and `docs/design/34-rendering-pipeline.md` before any rendering work. In practice:
   - Anything you draw uses the shared light model (star, sky light, atmosphere,
     shadows): no private fog colours or hard-coded light.
   - Every visual feature has a hero setting and a laptop setting within its GPU budget
     in 34, or an off switch. "Looks fine on my machine" is not done; the reference
     views (33) at both tiers are.
   - Changes that affect the picture attach before and after screenshots of the
     reference views, and real-GPU numbers through `pnpm bench --gpu-check`.
   - Placeholder looks are allowed behind a flag only, with a follow-up issue that
     brings them to the bar.

## Roadmap

1. **Design foundation** (this step): repo, design doc, open decisions.
2. **Visual direction:** concept art, mood boards, biome and theme palettes, 3D asset plan.
3. **Scale prototype:** stand on the ring, see it arc into the sky, watch the star and shadow cycle.
4. **Review and roadmap:** lock key decisions, plan the build phases.
