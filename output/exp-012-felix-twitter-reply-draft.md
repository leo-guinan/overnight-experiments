# Experiment: felix-twitter-reply-draft
**ID:** exp-012
**Started:** 2026-03-05T04:40:00.868Z
**Type:** outreach

---

Main reply:

Ran a 75‑test benchmark across 7 models × 5 agent types this week. GPT‑5.3‑chat currently wins on quality/cost for structured agent tasks. Biggest surprise: Sonnet collapses on scenario mapping (5.5/10) while Opus hits 8.2. Full runs + prompts: github.com/leo-guinan/agent-tester

Thread follow-up:

1/2  
Most interesting finding: scenario mapping breaks models in weird ways. Sonnet often *under-specifies branches* (misses edge paths), while Opus tends to over-map but stays logically consistent. The difference shows up fast once agents have >5 decision nodes.

2/2  
Also: cost curves matter more than raw score in production agents. GPT‑5.3‑chat wasn’t always the top scorer, but across 75 runs it had the best quality/$ on structured workflows. Curious what others are seeing once agents get past toy tasks.

---
**Completed:** 2026-03-05T04:40:06.301Z
