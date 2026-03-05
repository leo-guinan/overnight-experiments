# Experiment: x402-redshirt-experiment
**ID:** exp-017
**Started:** 2026-03-05T04:40:26.908Z
**Type:** infrastructure

---

SPEC: x402 PAYMENT INTEGRATION FOR REDSHIRTAI

Goal  
Enable agent-to-agent payments so AI agents can directly purchase RedshirtAI API calls without pre-issued API keys.

Principle  
Return an HTTP 402 response that includes a machine-readable payment request. The calling agent can choose to pay on-chain and retry the request with a proof of payment.

1. First Endpoint to Support x402

Endpoint: POST /v1/tasks/run

Reason:
- This is the core execution endpoint for RedshirtAI.
- It represents the highest value API call (compute + orchestration).
- Agents invoking RedshirtAI for autonomous work will most likely hit this endpoint first.
- Limiting x402 to one endpoint reduces complexity for the initial rollout.

Example request (current):

POST /v1/tasks/run  
Headers  
X-Api-Key: sk_...

Body  
{ task: "analyze site structure", url: "..." }

New behavior:
If no valid API key OR agent mode enabled → return payment challenge (402).

------------------------------------------------

2. Payment Wall Behavior

If request has no valid X-Api-Key and no valid payment proof:

Return HTTP 402.

Headers
Content-Type: application/json

Body

{
  "error": "payment_required",
  "version": "x402-0.1",
  "payment": {
    "network": "base",
    "currency": "USDC",
    "amount": "0.05",
    "receiver": "0x40ecf0044f7354207564d8ee25da73d300bcb78b",
    "resource": "/v1/tasks/run",
    "description": "RedshirtAI task execution",
    "nonce": "c7b18c9e4e",
    "expiry": 1710000000
  }
}

Fields

network  
Chain name. Base chosen for cheap L2 settlement.

currency  
Token to pay with (USDC).

amount  
Price for the request.

receiver  
MetaSPN wallet receiving payment.

resource  
Endpoint being purchased.

nonce  
Unique ID for replay protection.

expiry  
Unix timestamp when payment request expires.

------------------------------------------------

3. Agent Decision Flow

Agent receives 402.

Agent logic:

1. Parse JSON
2. Confirm payment network supported
3. Confirm price < budget
4. Submit payment
5. Retry request with proof

Agent payment:

Send USDC transfer on Base.

to: receiver  
amount: amount  
memo/data: nonce

Retry request with header:

X-Payment-Tx: 0xTRANSACTION_HASH

Example retry:

POST /v1/tasks/run

Headers
X-Payment-Tx: 0xabc123...

Body unchanged.

------------------------------------------------

4. Server Payment Verification

Server checks:

1. Query Base RPC
2. Verify tx exists
3. Verify:
   - to == receiver
   - amount >= required
   - memo or event contains nonce
4. Ensure tx not previously used.

If valid:
Allow request.

------------------------------------------------

5. Crypto + Chain Choice

Stablecoin: USDC  
Chain: Base

Reasons

Base:
- extremely low fees
- fast confirmation
- widely used by AI agent infra
- Coinbase-backed reliability

USDC:
- stable price
- widely available
- avoids volatile pricing
- native on Base

Alternatives considered:
- ETH (volatile)
- Solana (less EVM compatibility)
- Lightning (not widely integrated for agents)

------------------------------------------------

6. Minimum Viable Implementation (~50 lines)

Pseudocode (Node/Express style)

function paymentMiddleware(req, res, next) {

  if (req.headers["x-api-key"]) {
    if (validateApiKey(req.headers["x-api-key"])) {
      return next()
    }
  }

  const tx = req.headers["x-payment-tx"]

  if (!tx) {
    return res.status(402).json({
      error: "payment_required",
      version: "x402-0.1",
      payment: {
        network: "base",
        currency: "USDC",
        amount: "0.05",
        receiver: RECEIVER_WALLET,
        resource: req.path,
        nonce: generateNonce(),
        expiry: now() + 600
      }
    })
  }

  const verified = verifyTxOnBase(tx)

  if (!verified) {
    return res.status(402).json({
      error: "invalid_payment"
    })
  }

  if (txAlreadyUsed(tx)) {
    return res.status(402).json({
      error: "payment_replay"
    })
  }

  markTxUsed(tx)

  next()
}

verifyTxOnBase(tx):

txData = baseRpc.getTransaction(tx)

if txData.to != RECEIVER_WALLET  
  return false

if txData.amount < PRICE  
  return false

return true

------------------------------------------------

7. End-to-End Experiment

Goal  
Prove an AI agent can autonomously pay and retry.

Experiment Setup

1. RedshirtAI server running with x402 middleware
2. Agent wallet with small USDC balance
3. Agent script capable of:
   - detecting 402
   - submitting payment
   - retrying request

Test Flow

Step 1  
Agent calls:

POST /v1/tasks/run

Step 2  
Server returns 402 payment request.

Step 3  
Agent:

- parses payment object
- sends USDC transfer on Base
- gets tx hash

Step 4  
Agent retries request with:

X-Payment-Tx header.

Step 5  
Server verifies transaction.

Step 6  
Task executes and returns result.

Success Criteria

- Agent completes full loop automatically
- Payment verified within <5 seconds
- No manual intervention

------------------------------------------------

Future Extensions

- Payment channels for batching requests
- Signed payment receipts instead of raw tx checks
- Per-token dynamic pricing
- Multi-endpoint pricing
- Streaming payments for long-running tasks

------------------------------------------------

Result

This design adds agent-native payments to RedshirtAI with minimal changes:

- single endpoint
- one middleware
- one blockchain verification step

and allows any autonomous agent to purchase API calls without human-issued API keys.

---
**Completed:** 2026-03-05T04:40:41.599Z
