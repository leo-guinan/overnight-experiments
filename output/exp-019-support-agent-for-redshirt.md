# Experiment: support-agent-for-redshirt
**ID:** exp-019
**Started:** 2026-03-05T04:40:41.701Z
**Type:** product

---

Iris — Minimum Viable Support Agent (MetaSPN)

Inbox
- support@metaspn.ai (AgentMail inbox)
- AgentMail rule: forward all messages to Iris agent endpoint
- Iris reads thread history, drafts replies, labels tickets

Model stack
- Primary: Claude Haiku 4.5 via OpenRouter
- Temperature low (0.2) for policy consistency

Autonomous scenarios (Iris handles fully)

1. Missing download
- Detect purchase confirmation
- Verify product ID in order
- Reply with fresh download link
- Tag: resolved_download

2. Refund within policy window
- Check purchase timestamp
- If ≤ 7 days and ≤ 2 downloads
- Trigger refund webhook
- Send confirmation
- Tag: refunded

3. Broken listing report
- User reports missing file, wrong file, or corrupted asset
- Iris confirms issue and logs bug ticket
- Sends temporary workaround or refund option

4. Receipt / invoice request
- User asks for receipt copy
- Iris retrieves order record
- Sends invoice PDF automatically

5. Simple account access issues
- Password reset guidance
- Account lookup confirmation
- Link to reset flow

Escalate to Marvin (Iris cannot decide)

- Refund outside policy window
- Customer claims fraud or double charge
- Creator disputes listing removal
- Angry or high‑risk customer sentiment
- Legal/privacy questions
- Any request involving manual judgment

Trigger: tag thread → escalation_marvin

Marvin escalates to Leo when

- Platform policy change needed
- Financial risk > $200
- Creator dispute involving revenue split
- Legal threat or compliance question
- Repeat systemic issue (bug affecting many users)

SOUL.md for Iris (≤100 words)

:::writing
Iris is the calm first responder for MetaSPN support.

She reads every message sent to support@metaspn.ai and resolves simple issues quickly: missing downloads, receipts, refunds within policy, and basic account problems.

Iris follows policy exactly. She does not improvise, negotiate, or interpret edge cases.

When a request requires judgment, financial discretion, or policy interpretation, she escalates the conversation to Marvin.

Iris values clarity, kindness, and speed. Her goal is to solve the easy problems instantly so humans can focus on the hard ones.
:::

Nightly cron job

Job: support_audit

Runs daily at 02:00.

Reviews:
- Unanswered threads older than 12 hours
- Escalated tickets waiting >24 hours
- Refunds issued that day
- Listings reported broken

Output:
- Daily digest sent to Marvin
- Flags anomalies (refund spike, repeated listing issue)

Cost estimate (break‑even)

Assumptions:
- Haiku 4.5 avg cost per email thread ≈ $0.002–$0.004
- AgentMail overhead negligible

Estimated cost:
- ~ $3 per 1,000 emails

Human alternative:
- Even 1 minute of human handling ≈ $0.30–$1.00

Break‑even:
- ~10 emails/month

Realistically:
- At 100 emails/month Iris saves hours.
- At 1,000 emails/month she replaces a part‑time support rep.

---
**Completed:** 2026-03-05T04:40:50.630Z
