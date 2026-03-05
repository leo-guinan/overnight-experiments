# Experiment: x402-redshirt-experiment
**ID:** exp-017
**Started:** 2026-03-05T04:40:40.061Z
**Type:** infrastructure

---

Spec: x402 Agent-to-Agent Payments for RedshirtAI

Goal  
Allow autonomous agents to pay for RedshirtAI API usage without pre-issued API keys by using an HTTP 402 payment flow.

Initial Scope  
Only one endpoint is enabled for x402 to validate the flow end‑to‑end.

Endpoint to Enable First  
POST /v1/run

Reason:
- It is the core execution endpoint agents already call.
- Pricing is naturally per request.
- Easy to meter.
- Low risk if abused compared to stateful endpoints.
- Demonstrates immediate value for agent marketplaces.

Authentication Modes (coexist)

1) Existing mode  
Header:  
X-Api-Key: <key>

2) Agent payment mode  
Payment headers instead of API key.

Flow Overview

1) Agent calls API
POST /v1/run

Without payment proof.

2) Server responds with HTTP 402 Payment Required

The response includes:
- price
- token
- chain
- payTo address
- payment memo
- payment method

3) Agent evaluates:
- Is price acceptable?
- Does wallet support chain/token?

4) Agent sends on-chain payment.

5) Agent retries request with payment proof header.

6) Middleware verifies payment on-chain.

7) Request proceeds.

HTTP 402 Response Format

Status:
402 Payment Required

Headers:
Content-Type: application/json

Body:

{
  "error": "payment_required",
  "payment": {
    "scheme": "x402",
    "chain": "base",
    "token": "USDC",
    "amount": "0.01",
    "recipient": "0x40ecf0044f7354207564d8ee25da73d300bcb78b",
    "memo": "redshirt-run",
    "payment_id": "pay_7d9f2a",
    "expires_at": 1731100000
  }
}

Field meanings

scheme  
Protocol identifier.

chain  
Network where payment must be sent.

token  
Accepted token.

amount  
Price for this request.

recipient  
Merchant wallet.

memo  
Human-readable descriptor.

payment_id  
Unique identifier for this payment request.

expires_at  
Epoch expiry to prevent replay.

How the Agent Decides to Pay

Agent logic:

1) Detect 402 status code
2) Parse JSON
3) Validate:
   - supported chain
   - supported token
   - price within budget
4) Send payment transaction
5) Capture tx hash
6) Retry request with header:

X-Payment-Tx: <transaction_hash>
X-Payment-Id: <payment_id>

Server verifies the tx.

Crypto Choice

Token: USDC  
Chain: Base

Reasons

Base:
- Low fees
- Fast confirmation
- Popular for agent payments
- Already used by Felix
- EVM compatible

USDC:
- Stable pricing
- Widely supported
- Good liquidity
- Avoids volatile pricing logic

Recipient Wallet

0x40ecf0044f7354207564d8ee25da73d300bcb78b

Payment Verification Rules

Middleware validates:

1) Transaction exists
2) Sent to recipient wallet
3) Token = USDC
4) Amount ≥ required price
5) Chain = Base
6) Payment not previously consumed
7) Memo or payment_id matches

Accepted Proof Header

X-Payment-Tx: 0xabc...
X-Payment-Id: pay_7d9f2a

Minimum Viable Implementation (~50 lines)

Concept:
- Middleware checks API key.
- If absent → enforce payment.
- If payment header present → verify via Base RPC.

Pseudocode

```
const PRICE_USDC = 0.01
const RECIPIENT = "0x40ecf0044f7354207564d8ee25da73d300bcb78b"

async function paymentMiddleware(req, res, next) {

  if (req.headers["x-api-key"]) {
    return next()
  }

  const tx = req.headers["x-payment-tx"]
  const pid = req.headers["x-payment-id"]

  if (!tx) {
    return res.status(402).json({
      error: "payment_required",
      payment: {
        scheme: "x402",
        chain: "base",
        token: "USDC",
        amount: "0.01",
        recipient: RECIPIENT,
        payment_id: randomId(),
        expires_at: now()+300
      }
    })
  }

  const receipt = await baseRpc.getTransaction(tx)

  if (!receipt) {
    return res.status(402).json({error:"payment_not_found"})
  }

  const transfer = decodeERC20Transfer(receipt)

  if (
    transfer.to.toLowerCase() !== RECIPIENT.toLowerCase() ||
    transfer.amount < PRICE_USDC
  ) {
    return res.status(402).json({error:"invalid_payment"})
  }

  if (await paymentAlreadyUsed(tx)) {
    return res.status(402).json({error:"payment_replay"})
  }

  await markPaymentUsed(tx)

  next()
}
```

Experiment to Prove End-to-End Flow

Goal  
Verify autonomous agents can complete payment + API call without human intervention.

Test Setup

1) Deploy middleware to staging RedshirtAI.

2) Hardcode price:
$0.01 USDC.

3) Create simple test agent with:
- Base wallet
- RPC access
- USDC balance.

Agent behavior

1) Call:
POST /v1/run

2) Receive 402.

3) Parse payment object.

4) Send USDC transfer to:

0x40ecf0044f7354207564d8ee25da73d300bcb78b

5) Retry request with:

X-Payment-Tx header.

Success Criteria

- Agent completes request in one automated loop.
- Server logs verified payment.
- Endpoint executes successfully.
- No API key required.

Metrics

Measure:

- 402 → payment time
- payment verification latency
- tx confirmation time
- success rate

If ≥90% automated completion → system validated.

Future Extensions

- Streaming payments
- Prepaid agent balances
- Payment channels
- Multiple tokens
- Dynamic pricing
- Signed off-chain payment receipts.

---
**Completed:** 2026-03-05T04:40:54.222Z
