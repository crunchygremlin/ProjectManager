# Orchestrator (Buffy planner / DeepSeek-seat executor)

- 2026-12-10: built prototype in `~/Code/orchestrator/` (not git-initialised in this pass). Buffy=planner/reviewer/escalation+orchestrator; executor seat (DeepSeek role) proposes TOOL_CALLs only; `orchestrator.py` executes only TASK-allowlisted tools, else denies + escalates. Learning escalator is the mandatory final step: REVIEW then RETRO (worked/failed/root_causes/updates) before a run can close.
- Runtime check: `freebuff` v0.2.38 interactive only (`--help`: login/doctor/continue/cwd/trust-agents; settings mode=DEFAULT) - no headless orchestration/spawn mode found. No `deepseek` binary, no `DEEPSEEK_API_KEY`/`OPENROUTER_API_KEY` in env; Ollama installed but server not running.
- OpenRouter: public catalog reachable (474 models, 14 free candidates e.g. `openrouter/free`, `google/gemma-4-31b-it:free`, `nvidia/nemotron-3.5-lightning:free`). Adapter `adapters/openrouter_executor.py` live-catalog + dry-run verified; live chat needs an OpenRouter key in env (user action). Gravity registry: slug `openrouter` (env `OPENROUTER_API_KEY`).
- Demo verified: `python3 orchestrator.py` -> ledger with TASK, allowed grep, denied shell, ESCALATION, REVIEW, RETRO (7 events, closed=true). DeepSeek-direct adapter is stub/dry-run only.

- PARKED 2026-12-10 (Danny: back burner; likely its own project later). Do not continue building. Prototype in `~/Code/orchestrator/` frozen as-is; live OpenRouter use still needs `OPENROUTER_API_KEY`.
