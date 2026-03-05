# Experiment: pricing-experiment
**ID:** exp-011
**Started:** 2026-03-05T04:39:45.697Z
**Type:** product

---

Assumptions (so the math is explicit):

- Typical agent usage: 1M tokens/month (combined input/output across models).
- Average OpenRouter blended cost using mid‑tier reasoning + cheap routing models: ~$4 per 1M tokens.
- Infra/logging/benchmark compute overhead: ~$6 per client/month.
- Total direct cost per active deployment ≈ $10/month.
- Human labor:
  - Initial deployment: ~4 hours
  - Quarterly optimization: ~3 hours
  - Internal labor cost assumption: $120/hr fully loaded.

Felix reference:
- $2K setup + $500/month
- Essentially custom OpenClaw install.

MetaSPN differentiation value:
- Published benchmark results
- Pre-tested agent personalities
- Model routing optimization
- Ongoing re-benchmarking

Pricing should signal “higher intelligence layer,” not cheaper commodity setup.

---------------------------------------------------------------------

TIER 1 — SELF‑SERVE

Price  
$149 one‑time  
Optional: $39/month for benchmark updates + routing database access.

What’s included
- Full MetaSPN benchmark dataset (model performance across tasks)
- Model routing playbook (when to use GPT‑4.1, Claude, DeepSeek, etc.)
- Agent personality templates (support, research, SDR, operations)
- OpenClaw deployment guide
- Example routing configs for OpenRouter
- Cost calculator spreadsheet

Who it’s for
- Technical founders
- AI engineers
- indie builders
- teams already running agents but guessing on model choice

Why they pay
- Avoid weeks of testing models themselves
- Reduce token spend with correct routing
- Immediate performance uplift from personality templates
- Benchmark credibility (published numbers)

Economics
- Cost to serve: near zero
- If 5% upgrade to DEPLOYED → strong funnel.

---------------------------------------------------------------------

TIER 2 — DEPLOYED

Price  
$3,000 setup  
$400/month

Positioning relative to Felix
- Higher setup because of benchmark tuning
- Slightly lower monthly to reduce friction.

What’s included
- Full agent deployment (OpenClaw compatible)
- Benchmark-selected model stack
- Pre-tested personality configuration
- Routing layer configured for OpenRouter
- Prompt system + guardrails
- Cost monitoring dashboard
- 1 optimization pass after first 30 days

Client pays their own model usage.

Who it’s for
- startups
- internal ops teams
- agencies deploying agents for clients
- companies that want agents but don’t want to engineer them.

Why they pay
- avoid 2–4 weeks of experimentation
- guaranteed benchmarked stack
- lower token cost from routing
- faster production launch

Unit economics

Setup labor:
4 hrs × $120 = $480 cost

Gross on setup:
$3,000 − $480 = $2,520

Monthly cost:
infra $10

Gross monthly:
$390 margin

Break-even clients (assuming one operator salary $12K/month):

12,000 / 390 ≈ 31 clients

---------------------------------------------------------------------

TIER 3 — MANAGED

Price  
$3,000 setup  
$1,200/month

This is the real profit tier.

What’s included
Everything in DEPLOYED plus:

- quarterly re‑benchmarking of model stack
- automatic routing optimization when new models release
- personality tuning
- prompt upgrades
- token cost optimization
- monthly performance report
- priority support
- new benchmark data access

Who it’s for
- companies running revenue or support agents
- teams where agent performance affects real money
- AI-first startups

Why they pay
- model landscape changes monthly
- routing optimization alone can cut token spend 30–60%
- better model selection = better outcomes
- avoids internal AI ops team.

Economics

Quarterly work:
3 hrs × $120 = $360 / quarter  
= $120/month labor

Infra:
$10/month

Total cost:
$130/month

Revenue:
$1,200/month

Gross margin:
~89%

Break-even clients:

12,000 / 1,070 ≈ 12 clients

---------------------------------------------------------------------

Expected Revenue Mix (realistic)

If you acquire 100 customers:

- 70 SELF‑SERVE
- 20 DEPLOYED
- 10 MANAGED

Revenue

Self‑serve  
70 × $149 ≈ $10,430

Deployed monthly  
20 × $400 = $8,000

Managed monthly  
10 × $1,200 = $12,000

Total monthly recurring ≈ $20K  
Plus setup fees.

---------------------------------------------------------------------

FREE SAMPLE (conversion engine)

Felix sells the PDF.

MetaSPN should give a **live benchmark artifact**, not static content.

Best option:

"Agent Model Leaderboard"

Free version includes:

- top 10 models ranked for agent tasks
- cost-per-success metric
- routing recommendation examples
- one downloadable agent personality (e.g. Support Agent v1)

Conversion trigger:

Full paid version unlocks:

- full benchmark dataset
- all agent personalities
- routing playbooks
- deployment templates.

Alternative high-conversion free asset:

"Agent Cost Optimizer"

User enters:
- tasks
- expected volume
- budget

Output:
- recommended model stack
- estimated token spend
- suggested routing config

Locked export → paid tier.

---------------------------------------------------------------------

Why this pricing beats Felix

Felix sells **deployment**.

MetaSPN sells **performance intelligence**.

Felix:
$2K + $500

MetaSPN perceived stack:

- benchmark authority
- better agents
- lower token cost
- continuous optimization

Which justifies:

$3K setup  
$400–$1,200 monthly

---------------------------------------------------------------------

If you'd like, I can also show the **$1M ARR path with only ~60 managed clients** and why this service can become MetaSPN’s highest-margin product.

---
**Completed:** 2026-03-05T04:40:00.793Z
