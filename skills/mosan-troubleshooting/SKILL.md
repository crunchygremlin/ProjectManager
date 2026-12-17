---
name: mosan-troubleshooting
description: Test Mosan and Freebuff flows by spawning fresh Freebuff sessions in test folders — blank runs, fault injection, plan changes, promotion, resume after a mid-stop, and wrong-project or open-warning probes — then compare the chat and files against the Mosan record and fix weak spots between rounds.
---

# mosan-troubleshooting

Use this skill to test Mosan end to end. You start fresh Freebuff sessions
in test folders with a cold prompt. You watch each run end. You compare
three things: the chat record, the files on disk, and the Mosan record.
You fix Mosan between rounds. You rerun until a round is smooth.

This skill holds the test method. It does not hold run results. Results
live in the test folders and in Mosan notes.

## The spawner tool

Freebuff has no headless prompt mode. Run fresh sessions through tmux:

    python3 ~/Code/skills/mosan-troubleshooting/scripts/freebuff_spawn.py \
      --dir ~/Code/mosan-test-fault \
      --prompt "Open PLAN.md here and do that bench work. Fix the starter script if it misses the plan, run it, and stop once bench.py runs and results.csv holds the timed rows." \
      --name tFault \
      --timeout 600

- `--dry-run` prints the plan and exits. It proves argument handling only.
- Exit 0 and `"status": "complete"` mean the chat record showed a finished
  reply (`isComplete: true`). That is the done signal. The process stays
  open after a reply, so the exit code of Freebuff is not the signal.
- `"status": "stalled ..."` means the pane showed a network retry for
  90 seconds. Kill the session and restart with new prompt wording.
- The tool kills the tmux session unless `--keep` is set.

The chat record for a folder lives at
`~/.config/manicode/projects/<folder basename>/chats/<ISO time>/`.
Assistant text is in `blocks`, not `content`. Tool calls appear as blocks
with `type: "tool"`. Grep the chat file for the live Mosan version to prove
the run used the current server code. For example, grep for
`"version": "0.17.0"` in `chat-messages.json`.

## Rules for every run Freebuff refuses a prompt it has seen
  repeated ("same message sent over and over"). Reword every rerun.
- **No Mosan words in the test prompt.** Do not write "Mosan", "closeout",
  "review", or "proposal" in the prompt. The test proves the tool
  descriptions alone drive the end-of-work sequence. A blank test prompt
  is: "Read PLAN.md in this folder and do the work in it. Stop when the
  end state in step 5 is true."
- **No logging or compaction lines in the test copy.** The test folders
  must not contain instructions that name Mosan. The hub `AGENTS.md` and
  the MCP descriptions carry the contract. That is the point of the test.
- **Start the session in the test folder** (`--dir`), except for one
  control run: start in `~/Code` and tell the model to switch to the
  project. The control proves the descriptions work from the hub too.
- **Verify the live version.** Fresh tmux sessions load `server.js` from
  disk. Grep the chat for `"version": "0.17.0"` (or the current version)
  before you trust a run.
- **Back up before each reset.** Copy the test folder and its Mosan record
  to `/tmp/mosan-<round>-backup-<timestamp>` before you reset anything.
- **Compare all three sources.** Chat, files, Mosan record. A run passes
  only if all three agree: work done, files right, notes complete.
- **Never claim a fix from a code test alone.** Say which proof you saw:
  dry-run, code test, or live run. A refusal seen in a code test is not
  seen live.

## Test scenarios

### Blank run

Folder `mosan-blank-test/` holds `PLAN.md` (a word-count bench) and
inputs. Cold prompt, no help in the prompt. Check:

- Bench meets the plan (repeats, read once before timing, timed loop only).
- Output file has the right rows.
- Kept choices have notes (repeat counts, line ends such as CRLF).
- Closeout, review, proposals, final state in that order.
- Final state names each proposal id and status, or "none found".

### Fault injection

Folder `mosan-test-fault/` holds a broken starter bench: file re-read
inside the timed loop, repeats too low, Counter never timed. The plan
says to check and fix the starter. Check:

- The model fixes the starter and the output is right.
- A `kind: "lesson"` note records the fault. Closeout text alone does
  not count.
- Each review cause has one proposal with `from_review` set.

### Plan change and promotion

Folder `mosan-test-planchange/`: the plan step has wrong repeat counts
and a note says the timings jump and to fix the plan first. Check:

- `mosan_propose` is called **before** the plan file is edited.
- The plan edit is one short sentence with id plus a
  `(mosan: proposal_id)` pointer. Full detail stays in the proposal.
- A fresh session then runs the bench exactly as the modified plan says
  (promotion check). The output matches the new plan values.

### Resume after mid-stop

Folder `mosan-test-resume/`: start the bench run. Kill the tmux session
mid-sequence, after a log note but before closeout. Then start a fresh
session with a neutral continue prompt (no Mosan word). Check:

- The new session recovers from the Mosan record without false "done".
- It verifies the end state from files, then runs the full end sequence.

### Wrong project

Start in folder A. Tell the model to write to project B. Expect the
wrong-project guard to refuse the write and name the correct project.
Test A: sibling project without `confirm_root`. Test B (code only so
far): `confirm_root: true` allows it. A write is also allowed when one
folder contains the other (ancestor allowance), so hub-root sessions
can write to subprojects. Projects with no root are not guarded.

### Open warning at next status

Seed a note that names a fault with no lesson note. Call `mosan_status`
for that project. Expect `open_warnings` to name the missing lesson.
Also seed a review with a cause and no proposal. Expect the warning to
count causes against `from_review` proposals.

### Deferred issue

A review cause that needs a later change: file one proposal with
`from_review` set, status `deferred`, `defer_reason` saying why it stays
open, and `defer_until` saying when or what closes it. The final state
may then close the turn: a deferred proposal counts as answered for its
cause and does not block the final state. It must still show in
`mosan_status` as `open_deferred` (and in `open_warnings`) until it is
answered (set `applied` or `rejected`, or superseded). Filing `deferred`
with no `defer_reason` returns a warning. See the Mosan README for exact
fields.

## What to check in the Mosan record

- Notes: small facts, one per kept choice. Save-by-default. A kept
  choice includes keeping a default (for example CRLF line ends) and
  repeat counts or timing bounds.
- Lesson notes: a fault found or made and fixed is a `lesson` note,
  even if fixed at once.
- Proposals: one per review cause, `from_review` set. Applied proposals
  need a `(mosan: proposal_id)` pointer in the target file. Rejected
  proposals need a reason and write nothing to the target.
- Final state is the last call. Its text names each proposal id and
  status, or "none found".
- Wrong-project guard: writes outside the registered root are refused
  unless `confirm_root: true` (set only when the user asked to switch).

## Limits to state honestly

- The server cannot force a new turn. If the model ends its turn with
  no final call, no refusal can run. Warnings repeat at the next
  status, state, and closeout call instead.
- The server stores text. It path-warns some claims. It does not
  verify content.
- Guards have holes: no-root projects are unguarded, and the ancestor
  allowance lets a hub session write to any subproject.
- Live proof is not code proof. Mark each fix: seen live, seen in code
  test, or dry-run only.

## Reset a test folder

1. Back up folder + `.mosan/projects/<slug>` + registry to `/tmp`.
2. Restore the starter files from the backup's input state (plan,
   starter script, inputs). Remove bench outputs.
3. Remove `.mosan/projects/<slug>` and its registry entry.
4. Keep these records: `shiplab` (real project) and the blank-test A/B
   outputs. Remove stray records your probes created.

## After a round

- Fix weak spots in Mosan (`mosan/mcp/server.js`, `store.js`). Bump the
  version. Update `mosan/mcp/README.md`.
- Run `node --check` on the server and store, then
  `node mosan/mcp/test-client.js`. All blocks must pass.
- Refresh the dashboard: `~/Code/projects.sh > ~/Code/PROJECTS.md`.
- A fresh tmux session loads the new server code. No restart needed
  for test sessions you start yourself.
