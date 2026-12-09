# Pull requests, start to finish

Moved from the root `README.md` (formerly `AGENTS.md`) so that the root file stays short. The rules here bind every contributor, person or tool. The root `README.md` holds the short form (steps 8 to 10 of "How to take and finish a task").


This is the whole life of a pull request here, for any tool. `main` is protected: nothing
is pushed to it directly, every change arrives by a squash-merged pull request, and
GitHub will not merge until the `check` status passes.

| Stage | What you do |
| --- | --- |
| **Claim** | Assign the task's issue to yourself and comment `Claimed by <tool and model>, <time>`. Every tool works with Paul's GitHub login, so the comment is the only way to tell who holds a task. |
| **Branch** | From the latest `main`: `<tool>/<task-id>-<short unique suffix>`, for example `claude/noise-4821` or `codex/noise-a3f`. One branch per pull request. Never reuse a branch whose pull request has merged; start a new one. |
| **Draft within 30 minutes** | Push a first commit (the started log file is enough) and open a **draft** pull request whose body starts with `Closes #<issue>` (or `Refs #<issue>` if more pull requests will follow). The draft is the lock on the task: an assigned issue with no pull request after 30 minutes is free for someone else. |
| **Work** | Small commits, only in the files your task owns. Push often. Each push to your branch is built by Cloudflare, which posts a **preview link** on the pull request (a Worker Preview with its own URL and the preview database). Use it to look at your change running for real. Pushes that touch only docs build nothing. |
| **Before asking for review** | `pnpm check` passes locally; the log file is written; the pull request body lists what you checked and the numbers you measured. Fill in the pull request template if there is one. |
| **Ready for review** | Mark the pull request ready (not draft). Two things then run by themselves: the `check` job, and an automated code review (Copilot) that posts comments a few minutes later. |
| **Answer the review** | Read every comment and verify it against the code before acting. Fix what is real, and reply on its thread saying what you did. Decline what is wrong or out of scope, and reply with the reason. Then resolve the thread. A comment marked low or optional still gets a reply. Pushing a fix starts a new review; answer that one too. If no review has arrived 15 minutes after your last push, you need not wait longer. Pull requests that change only `docs/` or Markdown do not wait for a review. |
| **Turn on auto-merge** | When the review is answered (every thread replied to and resolved; or 15 minutes have passed with no review; or the change is docs only), no `main-red` issue is open, and your branch has the latest `main` merged in if anything it touches changed there: add the `ready` label and turn on auto-merge with the squash method (the "Enable auto-merge" button, `gh pr merge --auto --squash`, or `PUT pulls/<n>/ccr/auto_merge` from a Claude session). Render work also needs its real GPU results, or the `needs-gpu-check` label. Comment `Ready to merge, auto-merge on` so others can see it. |
| **Merge** | GitHub squash-merges the pull request when `check` passes, and deletes the branch; the issue closes by itself. If GitHub refuses auto-merge because everything has already passed, merge it yourself with squash. If you push again, check the new review before it merges: turn auto-merge off first if the push is more than a small fix. Breaking changes to `packages/core` and unrequested changes to `AGENTS.md` or task scope wait for the planning agent or Paul; strictly additive `contract` pull requests that unblock ready tasks may be auto-merged once `pnpm check` and review clear (see below). |
| **After the merge** | Cloudflare deploys `main` to production. If the Main workflow fails on your merge, an issue labelled `main-red` opens: fixing it is now your first job. |

**When something is in the way**

- **`check` is red on your pull request.** Read the log, find the cause, fix it. Do
  not re-run in the hope it passes, do not skip or weaken a test, and do not push an
  empty commit. If the failure is in a package you did not touch and `main` shows the
  same failure, say so on the pull request and look for an open `main-red` issue.
- **`main` is red** (an open issue labelled `main-red`). Nothing merges except its fix.
  Keep working on your branch; do not merge `main` into it until the issue closes.
- **Your pull request conflicts with `main`.** Merge `main` into your branch
  (`git fetch origin main && git merge origin/main`), resolve, run `pnpm check`, push.
  Do not rebase or force-push a branch that has an open pull request: it destroys the
  review threads' anchors and other agents' view of your work. In the two shared index
  files (`docs/design/README.md`, `docs/design/06-open-decisions.md`) keep both sides.
  In `pnpm-lock.yaml`, take `main`'s version and run `pnpm install`.
- **Your branch is stacked on another open pull request.** Avoid it. If you must, say
  so in the body, and after the first one merges, merge `main` into the second (its
  squash makes the histories differ) before asking for a merge.
- **A review comment arrives after the merge.** It is still yours: fix it in a small
  follow-up pull request and reply on the original thread with the link.
- **You need to stop.** Comment on the issue with where you got to, leave the draft
  pull request open if the work is worth continuing (or close it if not), and unassign
  yourself.

**Report what you find.** If you find a problem outside your own task (a bug in another
package, a wrong number in a design section, a flaky test, a task file that no longer
matches the code, a rule here that does not work), open an issue for it before you
carry on. This is required, for every agent. Do not fix it silently inside your pull
request, and do not just work round it and move on: the next agent will hit the same
thing with no record of it.

- Use the "Found while working on something else" issue template. It adds the `found`
  label and asks for who found it, a size, how to see it, and what you did about it.
- Add a size label (`size-S`, `size-M` or `size-L`) and `bug` if it is one. If it is in
  `packages/core`, add `contract` too.
- If you worked round it in your own code, say where, so the workaround can come out.
- Leave it unassigned unless you are fixing it yourself right now. An open `found`
  issue with no assignee is free for any agent: claim it like a task (step 2). A small
  one needs no task file; the issue is the spec.
- If it blocks you, also say so on the coordination issue.
- A one-line fix in a file your task already owns can simply go in your pull request;
  mention it in the body.

A new idea or a new piece of work is different: it needs a task file first
(`docs/tasks/README.md`), then an issue that links it.

