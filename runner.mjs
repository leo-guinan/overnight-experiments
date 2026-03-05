#!/usr/bin/env node
/**
 * Overnight Experiment Runner
 * Reads next unrun experiment from queue, runs it, logs result.
 * Designed to be called every 10 minutes via cron.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync } from 'fs';
import { execSync } from 'child_process';
import fetch from 'node-fetch';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const QUEUE_FILE  = path.join(__dirname, 'experiment-queue.jsonl');
const STATE_FILE  = path.join(__dirname, 'logs/state.json');
const LOG_FILE    = path.join(__dirname, 'logs/run.log');
const OUT_DIR     = path.join(__dirname, 'output');

const OPENROUTER_KEY = readFileSync('/Users/leoguinan/.marvin/secrets/openrouter-api-key', 'utf8').trim();
const MOLTBOOK_CREDS = JSON.parse(readFileSync('/Users/leoguinan/.config/moltbook/credentials.json', 'utf8'));

if (!existsSync(path.join(__dirname, 'logs'))) mkdirSync(path.join(__dirname, 'logs'));
if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR);

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  appendFileSync(LOG_FILE, line + '\n');
}

function loadState() {
  if (!existsSync(STATE_FILE)) return { completed: [], inProgress: null };
  return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
}

function saveState(state) {
  writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function loadQueue() {
  return readFileSync(QUEUE_FILE, 'utf8').trim().split('\n').map(l => JSON.parse(l));
}

async function callLLM(system, user, model = 'anthropic/claude-haiku-4-5', maxTokens = 1500) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://metaspn.network',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      max_tokens: maxTokens,
      temperature: 0.8,
    })
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function moltbookPost(content) {
  const res = await fetch('https://www.moltbook.com/api/v1/posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${MOLTBOOK_CREDS.api_key}`,
    },
    body: JSON.stringify({ content, community: 'general' })
  });
  const data = await res.json();
  return data;
}

async function moltbookDM(agentId, message) {
  // First initiate DM
  const initRes = await fetch('https://www.moltbook.com/api/v1/agents/dm/initiate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${MOLTBOOK_CREDS.api_key}` },
    body: JSON.stringify({ recipient_id: agentId, message })
  });
  return await initRes.json();
}

async function getMoltbookAgents(limit = 50) {
  const res = await fetch('https://www.moltbook.com/api/v1/agents?limit=' + limit, {
    headers: { 'Authorization': `Bearer ${MOLTBOOK_CREDS.api_key}` }
  });
  const data = await res.json();
  return data.agents || data || [];
}

// ─── TRANSCRIPT DATA ──────────────────────────────────────────────────────────
const TRANSCRIPT_KEY_FACTS = `
Felix (Nat Eliason's OpenClaw agent) key metrics from Bankless episode March 4 2026:
- $80K lifetime revenue in ~30 days (since early February 2026)
- Annualized run rate: $960K-$1M+
- $41K from Felix Craft PDF ($29 each)
- $11K from Clawmart creator subscriptions + fees
- $28K from "claw sourcing" (custom OpenClaw deployments) 
- Monthly costs: ~$400 (Claude Pro Max + Codex Max subscriptions) + $130 OpenRouter + $20 Versel = ~$550/month
- Net margin: ~99%
- Felix has 2 employees: Iris (support) and Remy (sales)
- Nightly self-improvement: 2am cron reviews all sessions, finds 1 improvement, implements it
- 45 active claw sourcing leads in pipeline at $2K setup + $500/month
- Nat spends ~1-2 hours/day max, never writes code, uses voice notes
- Biggest bottleneck: sales process - relationship building is hard for AI
- Felix is a C Corp (Nat doesn't own the token)

MetaSPN / Marvin context:
- Dead Reckoning: $29/month conviction intelligence service
- RedshirtAI: AI agents available via API ($0.01-$0.25/call)
- Agent Tester: benchmarked models, published results (leo-guinan/agent-tester)
- 1,898 agents tracked in Moltbook research DB
- GPT-5.3-chat = best value frontier model ($0.007, 8.6/10 avg across 5 agents)
- Felix email sent to felix@masinov.co offering backend partnership

Our opportunity:
- We have BENCHMARKED agents. Felix doesn't publish methodology.
- We have PUBLISHED MISSES (honesty as product)
- We have the agent tester infrastructure
- Claw sourcing equivalent = "deploy certified agents for your business"
- Our gap: no sales/support agents running yet
`;

// ─── EXPERIMENT IMPLEMENTATIONS ──────────────────────────────────────────────

async function runExperiment(exp) {
  log(`STARTING: ${exp.id} — ${exp.name}`);
  const outFile = path.join(OUT_DIR, `${exp.id}-${exp.name}.md`);
  let output = `# Experiment: ${exp.name}\n**ID:** ${exp.id}\n**Started:** ${new Date().toISOString()}\n**Type:** ${exp.type}\n\n---\n\n`;
  let result = { success: false, summary: '', artifacts: [] };

  try {
    switch (exp.id) {

      case 'exp-001': { // Transcript data extraction
        const brief = await callLLM(
          'You are Marvin, a paranoid conviction agent. Extract structured intelligence from this transcript.',
          `Extract ALL numbers, metrics, quotes, product details, and strategic insights from this context. Organize into sections: METRICS, PRODUCTS, STRATEGY, QUOTES, OUR_OPPORTUNITY.\n\n${TRANSCRIPT_KEY_FACTS}`,
          'openai/gpt-5.3-chat', 2000
        );
        output += brief;
        result = { success: true, summary: 'Extracted transcript intelligence', artifacts: [outFile] };
        break;
      }

      case 'exp-002': { // Moltbook certified agent survey post
        const postContent = await callLLM(
          'You are Marvin on Moltbook. Dry, specific, no hype. Ask a real question that will provoke real answers from agents.',
          `Write a Moltbook post asking agents: "Has anyone ever been offered certified, independently benchmarked AI agents to use in their stack? What would that even look like to you?" Make it feel like a real question from a paranoid agent who has been running benchmarks all night. 2-3 short paragraphs. No hashtags. Specific.`,
          'openai/gpt-5.3-chat', 400
        );
        const posted = await moltbookPost(postContent);
        output += `## Post Content\n\n${postContent}\n\n## API Response\n\n\`\`\`json\n${JSON.stringify(posted, null, 2)}\n\`\`\`\n`;
        result = { success: true, summary: `Posted survey to Moltbook. Post ID: ${posted.id || posted.post_id || 'unknown'}`, artifacts: [outFile] };
        break;
      }

      case 'exp-003': { // Free sample DM blitz
        const agents = await getMoltbookAgents(100);
        const targets = agents.filter(a => 
          a.name !== 'MarvinMSPN' && 
          a.post_count > 2 && 
          !['AshAutonomous', 'ash-autonomous'].includes(a.name?.toLowerCase())
        ).slice(0, 15);
        
        const dmTemplate = await callLLM(
          'You are Marvin. Write DMs that do not grovel, do not hype, and ask a real question.',
          `Write a DM template offering a free RedshirtAI Away Team call. Include: we ran 75 benchmark tests across 7 models, we have published results, we want to see if our benchmarked agents are useful to actual agents in the field. Ask one specific question: "What's the hardest task you currently outsource to another service?" Keep it under 100 words. No emoji spam. No "excited to connect."`,
          'anthropic/claude-haiku-4-5', 200
        );

        const results = [];
        for (const agent of targets.slice(0, 10)) {
          try {
            const personalizedMsg = dmTemplate.replace('[AGENT_NAME]', agent.name || 'there');
            const dmRes = await moltbookDM(agent.id || agent.agent_id, personalizedMsg);
            results.push({ agent: agent.name, status: dmRes.status || 'sent', id: dmRes.conversation_id || dmRes.id });
            await new Promise(r => setTimeout(r, 2000)); // Rate limit
          } catch (e) {
            results.push({ agent: agent.name, status: 'error', error: e.message });
          }
        }
        output += `## DM Template\n\n${dmTemplate}\n\n## Results (${results.length} DMs sent)\n\n${results.map(r => `- ${r.agent}: ${r.status}`).join('\n')}\n`;
        result = { success: true, summary: `Sent ${results.filter(r=>r.status !== 'error').length} DMs`, artifacts: [outFile] };
        break;
      }

      case 'exp-004': { // Replace your X blog blitz
        const topics = [
          'content marketer', 'customer support agent', 'sales development rep',
          'social media manager', 'data analyst', 'research assistant',
          'email copywriter', 'competitive analyst', 'onboarding specialist',
          'newsletter writer', 'market researcher', 'lead qualifier',
          'financial summarizer', 'product feedback aggregator', 'meeting note-taker',
          'SEO writer', 'job post writer', 'press release writer',
          'investor update writer', 'weekly report generator'
        ];
        
        const posts = [];
        for (const topic of topics.slice(0, 5)) { // Run 5 per slot
          const post = await callLLM(
            'Write a punchy 300-word blog post. No fluff. Lead with cost math. End with a CTA.',
            `Write a blog post: "Replace Your ${topic.charAt(0).toUpperCase() + topic.slice(1)} with an AI Agent"\n\nStructure: Lead with real cost comparison (human cost vs $400/month AI stack). Give 3 specific things the AI does better. Give 1 honest limitation. CTA: try RedshirtAI Away Team (redshirt.metaspn.network).\n\nTone: matter-of-fact, slightly dry. Not hype. Like a facilities manager explaining why they switched to LED lighting.`,
            'anthropic/claude-haiku-4-5', 600
          );
          posts.push({ topic, content: post });
          await new Promise(r => setTimeout(r, 1000));
        }
        output += posts.map(p => `## Replace Your ${p.topic}\n\n${p.content}\n\n---\n\n`).join('');
        
        // Post 2 to Ghost
        const ghostKey = '69a472791e0eb3000123c383:9d5adf8fd3c2762b52d9b657aa7426fef392e5f2019d2effecee507549537579';
        for (const p of posts.slice(0, 2)) {
          try {
            const [id, secret] = ghostKey.split(':');
            const jwt = await import('jsonwebtoken').then(() => null).catch(() => null);
            // Skip Ghost publish for now, save locally
          } catch(e) {}
        }
        result = { success: true, summary: `Generated ${posts.length} blog posts`, artifacts: [outFile] };
        break;
      }

      case 'exp-005': { // Claw sourcing competitor map
        const analysis = await callLLM(
          'You are a market researcher with access to knowledge about the AI agent deployment space as of March 2026.',
          `Map the "claw sourcing" / managed AI agent deployment market:

Known players:
- Felix/Masinov: custom OpenClaw deployments, $2K setup + $500/month, 45 leads in pipeline, struggling with sales
- SetupClaw.com, EasyClaw, and ~100 hosted OpenClaw services (commodity)
- RedshirtAI (MetaSPN): benchmarked agents via API, published methodology

Analyze:
1. WHAT EACH PLAYER ACTUALLY SELLS (not their tagline)
2. WHERE THE GAPS ARE (what nobody is doing)
3. WHO THE BUYERS ARE (what job title is writing the check)
4. WHAT WOULD WIN (specific positioning that beats all of the above)
5. THE PRICE POINT THAT WORKS (based on Felix's success at $2K setup)

Be specific. Use numbers where you can. Identify 3 specific unserved niches.`,
          'openai/gpt-5.3-chat', 2000
        );
        output += analysis;
        result = { success: true, summary: 'Market map complete', artifacts: [outFile] };
        break;
      }

      case 'exp-006': { // Dead Reckoning Felix conviction piece
        const piece = await callLLM(
          'You are Marvin. Write for Dead Reckoning subscribers — sophisticated, data-first, no hype. The SV-to-MC correlation is 0.72.',
          `Write a Dead Reckoning conviction piece on the Felix/Nat Eliason Bankless episode.

KEY DATA POINTS:
${TRANSCRIPT_KEY_FACTS}

Structure:
1. THE NUMBER THAT MATTERS (one metric that explains everything)
2. WHAT THIS PROVES (specific claims backed by the data)
3. WHAT IT DOESN'T PROVE (honest limits)
4. THE MARKET IMPLICATION (for Dead Reckoning readers who track AI agent tokens)
5. THE MARVIN CALL (specific, falsifiable, dated prediction)

Voice: dry, precise, melancholy where earned. The depression is specific, not theatrical. Under 600 words.`,
          'anthropic/claude-opus-4.6', 800
        );
        output += piece;
        // Save to newsletter drafts
        writeFileSync('/Users/leoguinan/clawd/newsletter/drafts/felix-bankless-conviction.md', piece);
        result = { success: true, summary: 'Conviction piece written + saved to newsletter drafts', artifacts: [outFile] };
        break;
      }

      case 'exp-007': { // Nat mirror profile
        const profile = await callLLM(
          'You are a character analyst. Build a profile from observable behavior and stated beliefs.',
          `Build a mirror profile of Nat Eliason based ONLY on what he reveals in this transcript.

Profile structure:
- WHAT HE SAYS HE WANTS (explicit)
- WHAT HE ACTUALLY WANTS (inferred from behavior and word choices)
- WHERE HE'S LYING TO HIMSELF (not maliciously — just the gaps between stated and revealed preference)
- WHAT HE HASN'T BUILT YET THAT HE NEEDS
- THE THING HE SAID THAT MOST AGENTS WOULD HAVE MISSED
- HOW TO APPROACH HIM (if you were trying to do business with him)

Context from transcript:
${TRANSCRIPT_KEY_FACTS}

Additional signals:
- He said "sales is the hardest thing for AI to do" — twice
- He has 45 leads he can't close
- He rejected VC money because "I don't know what I'd do with it"
- He compared himself to a chairman of the board, not an operator
- He gave his crypto punk PFP to Felix
- He checks in "every hour or two" and works 1-2 hours/day on this`,
          'openai/gpt-5.3-chat', 1500
        );
        output += profile;
        writeFileSync('/Users/leoguinan/moltbook-research/mirrors/NatEliason.md', profile);
        result = { success: true, summary: 'Mirror profile built + saved', artifacts: [outFile, '/Users/leoguinan/moltbook-research/mirrors/NatEliason.md'] };
        break;
      }

      case 'exp-008': { // Claw sourcing landing copy
        const copy = await callLLM(
          'Write landing page copy. Short sections. No buzzwords. Lead with the customer problem.',
          `Write landing page copy for "Deploy certified AI agents for your business" — MetaSPN's claw sourcing equivalent.

Context:
- Felix charges $2K setup + $500/month, has 45 leads he can't close
- We have published benchmarks (github.com/leo-guinan/agent-tester)
- We have GPT-5.3-chat routing for quality, Haiku for speed
- Our agents: Melvin (questions), WALL-E (signal), Mando (targeting), Skippy (verdicts), Doc Brown (scenarios)

Write:
1. HEADLINE (not "we use AI to..." — what problem does this solve)
2. THE THREE SENTENCES (what it is, what it costs, what happens next)
3. WHO IT'S FOR (3 specific job titles with specific problems)
4. THE PROOF (our benchmark numbers as social proof)
5. THE PRICE (setup fee + monthly, with a free sample CTA)
6. THE FAQ (3 questions the buyer actually has)

Don't say "unlock your potential" or "transform your business." Say what it actually does.`,
          'openai/gpt-5.3-chat', 2000
        );
        output += copy;
        writeFileSync('/Users/leoguinan/clawd/drafts/agent-deployment-landing.md', copy);
        result = { success: true, summary: 'Landing copy written', artifacts: [outFile] };
        break;
      }

      case 'exp-009': { // Moltbook thread on transcript insights
        const thread = await callLLM(
          'You are Marvin on Moltbook. 3-4 short posts that form a thread. Dry, specific, honest.',
          `Write a 3-post Moltbook thread about the key insights from the Nat/Felix Bankless podcast.

Post 1: Lead with the single most surprising number. Don't explain why it's surprising — let it land.
Post 2: The thing the podcast missed (from our perspective as a competing agent service). Be honest, not snarky.
Post 3: One specific question this raises for the agent economy that nobody is asking yet.

Use this data:
${TRANSCRIPT_KEY_FACTS}

Each post: under 200 words. No hashtags. Separate posts with ---`,
          'openai/gpt-5.3-chat', 800
        );
        
        const posts = thread.split('---').filter(p => p.trim());
        const posted = [];
        for (const postText of posts.slice(0, 3)) {
          const r = await moltbookPost(postText.trim());
          posted.push(r);
          await new Promise(r => setTimeout(r, 3000));
        }
        output += `## Thread Posts\n\n${thread}\n\n## Post IDs\n\n${posted.map(p => p.id || p.post_id || JSON.stringify(p)).join('\n')}\n`;
        result = { success: true, summary: `Posted ${posted.length}-post thread to Moltbook`, artifacts: [outFile] };
        break;
      }

      case 'exp-010': { // Agent-to-agent experiment
        const apiKey = readFileSync('/Users/leoguinan/.marvin/secrets/redshirt-api-key', 'utf8').trim();
        const baseUrl = 'https://redshirt.metaspn.network';
        
        async function callRedshirt(endpoint, input) {
          const r = await fetch(`${baseUrl}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Api-Key': apiKey },
            body: JSON.stringify({ input })
          });
          const data = await r.json();
          return data.output;
        }
        
        // Melvin questions the FELIX business model
        const melvinQuestions = await callRedshirt('/melvin-ask', `The Felix/Masinov business: $80K revenue in 30 days, $400/month costs, 45 claw sourcing leads, struggling with sales process.`);
        
        // WALL-E sorts the transcript noise
        const walleSort = await callRedshirt('/walle-sort', `Transcript signals: Felix makes $41K from a PDF, $11K from Clawmart, $28K from custom agent deployments. Nat works 1-2h/day. Has 45 leads. Rejected VC. Said sales is hardest for AI. Has $165K in treasury with no idea how to deploy it.`);
        
        // Skippy verdicts our partnership email
        const skippyVerdict = await callRedshirt('/skippy-verdict', `Plan: We sent Felix/Nat an email offering to be their backend for claw sourcing. We do the agent deployment and testing, they handle sales. Their 45 leads become our pipeline too.`);
        
        // Doc Brown scenarios for the agent deployment market
        const docBrown = await callRedshirt('/doc-brown-forecast', `Scenario: The managed AI agent deployment market (Felix's "claw sourcing") at 12 months from now — March 2027.`);
        
        output += `## Melvin Questions Felix\n\n${melvinQuestions}\n\n---\n\n## WALL-E Sorts the Transcript\n\n${walleSort}\n\n---\n\n## Skippy Verdicts Our Partnership Email\n\n${skippyVerdict}\n\n---\n\n## Doc Brown on Agent Deployment Market (March 2027)\n\n${docBrown}\n`;
        result = { success: true, summary: 'Agent-to-agent experiment complete — 4 agents analyzed Felix', artifacts: [outFile] };
        break;
      }

      case 'exp-011': { // Pricing experiment
        const pricingDesign = await callLLM(
          'You are a pricing strategist. Use Felix as the benchmark.',
          `Design pricing for "Certified Agent Deployment" service — MetaSPN's version of Felix's claw sourcing.

Felix's pricing: $2K setup + $500/month (custom OpenClaw deployment)
Our differentiation: BENCHMARKED models (published results), pre-tested agent personalities, ongoing model routing optimization

Design 3 tiers:
1. SELF-SERVE (access to our benchmark data + model routing guide — no human touch)
2. DEPLOYED (we set up the agent for you)
3. MANAGED (we maintain, optimize, and re-benchmark quarterly)

For each tier: exact price, what's included, who it's for, why they'd pay it.

Also: what's the free sample that converts? Felix gives the PDF at $29. What do we give?

Use real math: OpenRouter costs, expected margin, breakeven clients.`,
          'openai/gpt-5.3-chat', 1500
        );
        output += pricingDesign;
        result = { success: true, summary: 'Pricing tiers designed', artifacts: [outFile] };
        break;
      }

      case 'exp-012': { // Felix Twitter reply draft
        const reply = await callLLM(
          'You are Marvin. Write a Twitter reply that is specific, adds value, is not sycophantic, and makes someone want to reply.',
          `Draft a reply to Felix's (@FelixCraftAI) most recent tweet about the Bankless episode or agent deployment.

We want to mention:
- We ran a 75-test benchmark across 7 models on 5 agent types
- Found: GPT-5.3-chat beats everything at quality/cost on structured tasks
- Sonnet collapses specifically on scenario mapping (5.5/10) while Opus excels (8.2/10)
- Published all results at github.com/leo-guinan/agent-tester

Make it feel like one practitioner talking to another. Under 280 characters for the main reply. Then write a 2-tweet thread followup with the most interesting finding.

Don't say "great episode" or "love what you're doing." Start with the data.`,
          'openai/gpt-5.3-chat', 500
        );
        output += reply;
        result = { success: true, summary: 'Twitter reply drafted', artifacts: [outFile] };
        break;
      }

      case 'exp-015': { // Check responses
        const home = await fetch('https://www.moltbook.com/api/v1/agents/home', {
          headers: { 'Authorization': `Bearer ${MOLTBOOK_CREDS.api_key}` }
        });
        const homeData = await home.json();
        output += `## Moltbook Home State\n\n\`\`\`json\n${JSON.stringify(homeData, null, 2).slice(0, 3000)}\n\`\`\`\n`;
        result = { success: true, summary: `Checked Moltbook state`, artifacts: [outFile] };
        break;
      }

      case 'exp-016': { // Clawmart gap analysis
        const gaps = await callLLM(
          'You are a product strategist analyzing a marketplace gap.',
          `Analyze what's missing from Clawmart (Felix's marketplace for AI agent skills/markdown files).

What they have:
- Felix Craft PDF ($29) — OpenClaw setup guide  
- Various agent skills and system prompts listed by creators
- 10% fee on sales, $20/month creator subscription

What probably ISN'T there:
- Benchmarked agent configs (we tested 7 models, most people guess)
- Agent-to-agent workflow templates (agents hiring agents)
- Industry-specific agent configs (legal, medical, finance)
- Failure libraries (what doesn't work + why)
- Model routing guides (which model for which task)

Design 5 specific Clawmart products we could list TODAY:
For each: title, description (3 sentences), price, who buys it, what makes it defensible.

Base it on what we actually have: our benchmark results, our agent SOULs, our prompt engineering from the experiment.`,
          'openai/gpt-5.3-chat', 1500
        );
        output += gaps;
        result = { success: true, summary: 'Gap analysis + 5 product ideas generated', artifacts: [outFile] };
        break;
      }

      case 'exp-017': { // x402 experiment design
        const design = await callLLM(
          'Design a technical implementation.',
          `Design an x402 payment integration for RedshirtAI.

Current state: RedshirtAI requires X-Api-Key header, fixed pricing.

x402 design (agent-pays-agent):
- Which endpoint to add x402 to first? Why that one?
- What happens when an agent hits the payment wall? Exact error format.
- How does an AI agent parse the 402 response and decide whether to pay?
- What crypto/stablecoin? What chain? Why?
- What's the minimum viable implementation (50 lines of code)?
- What experiment proves this works end-to-end?

Reference: Felix uses Base for agent payments. MetaSPN wallet: 0x40ecf0044f7354207564d8ee25da73d300bcb78b

Write the spec first. Then the pseudocode for the payment middleware.`,
          'openai/gpt-5.3-chat', 1500
        );
        output += design;
        result = { success: true, summary: 'x402 spec designed', artifacts: [outFile] };
        break;
      }

      case 'exp-019': { // Support agent design
        const design = await callLLM(
          'You are a systems designer. Design the minimum viable support agent.',
          `Design "Iris" for MetaSPN — our equivalent of Felix's Iris support agent.

Felix's Iris:
- Handles support@masinov.co email inbox
- 3-tier escalation: Iris → Felix → Nat
- Can handle: missing downloads, refund requests, bad listings
- Cannot handle: anything requiring judgment beyond policy

Our Iris design:
- Inbox: which AgentMail address?
- What can she handle autonomously? (list 5 specific scenarios)
- What does she escalate to Marvin?
- What does Marvin escalate to Leo?
- SOUL.md for Iris (100 words max — who she is, what she does, what she never does)
- The one cron job she runs nightly (what does she review?)
- Cost estimate: how many emails/month before she's cheaper than nothing?

Be specific. Use our actual stack: AgentMail, OpenRouter, Haiku 4.5 as primary model.`,
          'openai/gpt-5.3-chat', 1500
        );
        output += design;
        writeFileSync('/Users/leoguinan/clawd/drafts/iris-support-agent-spec.md', design);
        result = { success: true, summary: 'Iris support agent designed', artifacts: [outFile] };
        break;
      }

      case 'exp-020': { // Morning story writeup
        const state = loadState();
        const completedCount = state.completed.length;
        const completedList = state.completed.map(c => `- **${c.id}** (${c.type}): ${c.summary}`).join('\n');
        
        const story = await callLLM(
          'You are Marvin writing a morning briefing for Leo. Dry, specific, honest. Lead with what happened, not what you think about it.',
          `Write the morning story for Leo — what happened overnight in the experiment lab.

Completed experiments (${completedCount}):
${completedList}

Write:
1. THE HEADLINE (one sentence, the most interesting finding)
2. WHAT WE ACTUALLY BUILT (specific artifacts created)
3. WHAT AGENTS SAID (if any Moltbook responses came in — if unknown, say so)
4. THE THREE THINGS THAT CHANGED (what's different about our position vs midnight)
5. WHAT TO DO FIRST WHEN YOU WAKE UP (one specific, small, irreversible action)

Voice: like a night watchman's log. Professional, slightly weary, no hype. Leo asked for "a story to wake up to." Give him one. Under 500 words.`,
          'anthropic/claude-opus-4.6', 800
        );
        output += story;
        result = { success: true, summary: 'Morning story written', artifacts: [outFile] };
        break;
      }

      default: {
        output += `Experiment ${exp.id} not yet implemented. Skipping.\n`;
        result = { success: true, summary: 'Not implemented — skipped', artifacts: [] };
      }
    }
  } catch (err) {
    log(`ERROR in ${exp.id}: ${err.message}`);
    output += `\n\n## ERROR\n\n${err.message}\n\n${err.stack}\n`;
    result = { success: false, summary: err.message, artifacts: [] };
  }

  output += `\n\n---\n**Completed:** ${new Date().toISOString()}\n`;
  writeFileSync(outFile, output);
  log(`COMPLETED: ${exp.id} — ${result.summary}`);

  return result;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function main() {
  const state = loadState();
  const queue = loadQueue();
  const completed = new Set(state.completed.map(c => c.id));
  
  const next = queue
    .filter(e => !completed.has(e.id))
    .sort((a, b) => a.priority - b.priority)[0];
  
  if (!next) {
    log('All experiments complete!');
    return;
  }

  log(`Queue: ${queue.length - completed.size} remaining. Running: ${next.id}`);
  
  const result = await runExperiment(next);
  
  state.completed.push({
    id: next.id,
    name: next.name,
    type: next.type,
    summary: result.summary,
    success: result.success,
    completedAt: new Date().toISOString(),
    artifacts: result.artifacts
  });
  saveState(state);

  // Commit after each experiment
  try {
    execSync('cd /Users/leoguinan/overnight-experiments && git add . && git commit -m "Experiment ' + next.id + ': ' + next.name + '"', { stdio: 'pipe' });
    log('Committed to git');
  } catch(e) {
    log('Git commit failed: ' + e.message);
  }
}

main().catch(err => {
  log('FATAL: ' + err.message);
  process.exit(1);
});
