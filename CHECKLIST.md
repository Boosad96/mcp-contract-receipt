# ✅ AI Code Verification Checklist (Free)

Your AI agent says "done". Prove it before you ship. 15 checks, 10 minutes.

## Before the AI writes code
- [ ] Acceptance criteria written down: what must always be true (inputs, outputs, ranges)?
- [ ] Contract/spec kept separate from implementation — the AI cannot quietly edit both?
- [ ] Edge cases listed: empty input, huge input, duplicate call, out-of-order events?

## While it works
- [ ] Tests written against the criteria, not against whatever the code happens to do?
- [ ] Negative tests exist (invalid signature, wrong amount, missing field)?
- [ ] No test deleted, skipped, or assertion weakened without your approval? (Check the diff!)
- [ ] Coverage threshold not lowered to make CI green?

## Before merge/deploy
- [ ] Full test suite run fresh — not "it passed earlier"?
- [ ] One intentionally broken input proves the checker actually fails when it should?
- [ ] Output ranges asserted (e.g. score 0–100, never 142)?
- [ ] API/tool schemas compared with the approved version — no renamed tools, no newly required args?
- [ ] Webhook/payment flows idempotent: duplicate notification ≠ duplicate fulfilment?
- [ ] No production credentials, secrets, or real customer data in tests/fixtures?
- [ ] Receipt/report saved: what was checked, when, pass/fail per rule?

## The golden rule
Fix the code to satisfy the contract. Never silently rewrite the contract to make a failing check pass.

---
Free checklist from the Rattle AI community channel (unofficial, not affiliated with Anthropic).
Want this automated for your MCP server? mcp-contract-receipt: free CLI + GitHub Action.
