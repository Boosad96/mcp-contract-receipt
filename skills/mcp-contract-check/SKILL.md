---
name: mcp-contract-check
description: Verify an MCP server still satisfies its approved contract before claiming a change is done. Use after editing MCP tools, schemas, or outputs.
---

# MCP Contract Check

1. Find the approved contract (e.g. `contracts/*.contract.json`). If none exists, ask the human to approve one — do not invent a contract to match current behaviour.
2. Run: `node bin/cli.js check --contract <contract> --command "<server start command>" --receipt receipts`
   (or `--fixture <fixture.json>` for recorded tools/outputs).
3. If any rule fails, fix the CODE to satisfy the contract. **Never silently rewrite the contract** to make a failing check pass. Contract changes need explicit human approval and a version bump.
4. A skipped/missing sample output is a failure, not a pass.
5. Report the receipt path and pass/fail count. A receipt is test evidence, not a mathematical proof — never claim otherwise.
