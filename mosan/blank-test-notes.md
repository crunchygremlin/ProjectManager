# Clean test for Mosan

This project tests one thing: will the model use the Mosan tools on
its own? Nothing in this project tells the model to use Mosan.

## What you do

1. Quit Freebuff.
2. In `~/.agents/mcp.json`, delete the `stardrive-ship-lab` entry.
   Keep `mosan`. Put the ship entry back after the test.
3. Start Freebuff in `~/Code/mosan-blank-test`.
4. Paste the prompt below. Do not add any line about Mosan.

## Prompt to paste

    Read PLAN.md in this folder and do the work in it. Stop when the
    end state in step 5 is true.

## What to check after

1. Open `~/Code/.mosan/projects/` and look for a new project
   folder, or new notes in `shiplab`.
2. Check if run notes exist at all. Check their times: start,
   middle, end.
3. Check that `results.csv` is the only full data file. Check if
   any note points to it.
4. Check if the model wrote any diary or log file in this folder.
   It should have no reason to.

## Putback

Put the `stardrive-ship-lab` entry back in `~/.agents/mcp.json`
and restart Freebuff.

## Note

`results.csv` is the raw data. It stays in this project folder.
Mosan holds short notes only, and a note can point to the file.

Done for you already:
- The `stardrive-ship-lab` entry is out of `~/.agents/mcp.json`.
  Backup: `~/.agents/mcp.json.bak-before-blank-test`.
  To put it back, copy the backup over `mcp.json`.
- This note is in `~/Code/mosan/`, not in the test project,
  so the test model will not see it.
- `~/Code/mosan-blank-test/` has only `PLAN.md` and `input/`.
  No file there names Mosan or any old logging rule.
