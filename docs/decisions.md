# Decisions

One line per call. Proposed by: me (candidate), claude (this session), parent chat (planning chat).

| Date | Decision | Proposed by | Why | Evidence |
|---|---|---|---|---|
| 2026-12-12 | Read the hiring MCP over raw JSON-RPC (curl), call only read-only `get_assignment` before starting | me | Nothing may start the clock until we are ready | `docs/mcp/tools.json`: `readOnlyHint: true` on get_assignment, `destructiveHint: true` on start_assignment |
| 2026-12-12 | Headless Chromium via Playwright for screenshots | claude | No Chrome installed, Chrome extension not connected | Smoke test: 1280x900 PNG of generalmachines.ai |
| 2026-12-12 | Host the live tool on GitHub Pages from the public repo | claude | gh already logged in, no new account, also satisfies public repo_url | `gh auth status`; Vercel token invalid |
| 2026-12-12 | Submission doc as a page on the same GitHub Pages site | claude | Opens without sign-in, verifiable with logged-out curl before submit | submit_application rejects links that need a sign-in |
| 2026-12-12 | 3 subagents: researcher (sonnet), verifier (opus), reviewer (fable); Claude writes all code | me | Independent verification, single integration owner | `.claude/agents/` |
| 2026-12-12 | Trace via SubagentStop hook plus git post-commit hook into trace/buildtrace.jsonl | claude | SubagentStop gives agent_type, agent_id, transcript path, last message; prompt and model read from the subagent transcript; git hook catches every commit, not only Claude's | code.claude.com/docs/en/hooks (SubagentStop input), /docs/en/sub-agents (frontmatter, model aliases incl. fable) |
| 2026-12-12 | Writer agents fenced by a PreToolUse guard: researcher to docs/research, verifier to tests | claude | "Read-only on src" enforced, not just asked | `.claude/hooks/guard.mjs` |
| 2026-12-12 | Caught by claude: trace hook logged empty outcome on first live run. Fix: fall back to the SubagentHandback tool call, then last assistant text, from the subagent transcript | claude | Subagent reports arrive via a SubagentHandback tool call, so SubagentStop's last_assistant_message is empty | trace line 1 `"outcome":""` (agent aca05c5b), line 2 after fix `"outcome":"ok 399"` |
| 2026-12-12 | Clock started 08:44:45 UTC (14:14:45 IST); key stored outside the repo, brief saved with the PDF link and key removed | me | Setup finished and committed first, so none of it was on the clock | `docs/brief.md`, `time_left` output |
| 2026-12-12 | Ambiguity calls A1 to A13, riskiest dependency (zoning numbers) and cut order | claude | Written before any research or code | `docs/intake.md` |
| 2026-12-12 | A10 overridden: submission doc is a Google Doc, typed by me. Claude never edits it | me | Brief names Google Doc; version history shows the write-up is mine (R23) | `docs/brief.md` §5, §6 |
| 2026-12-12 | A11: two transcripts. This session (start through research and planning) and my parent planning chat. Coding goes in new sessions | me | R18 asks for first sessions through research and planning, not coding | `docs/brief.md` Part 4 |
| 2026-12-12 | prayushkale/general-machines-assignment (public attempt at the same brief): docs/research used as leads only, src never opened, every number re-verified at the primary source, each lead credited here | me | Leads save search time; unverified numbers and borrowed code would fail "Thinking" | this file, rows marked "lead:" |
