# mcp-contract-receipt — MCP Server Contract Testing & Regression Receipts

**Know when an AI-generated update breaks your MCP server's promises.**
> Rattle-inspired verified AI code: contract-first coding for MCP, inspired by Anthropic Rattle. Unofficial; not Rattle itself, not affiliated with Anthropic.

Open-source **MCP server contract testing**: catch **breaking tool schema changes**, **schema drift**, and **incorrect tool outputs** before deployment — with a timestamped JSON + Markdown **receipt** for every check. Zero dependencies, Node ≥ 18.

Keywords this solves: *MCP server contract testing · MCP tool schema drift detection · MCP breaking changes checker · test MCP server output schema · MCP server regression testing · MCP server testing GitHub Action*.

## Why

Your MCP server can be "up" while its tools silently break: a tool gets renamed, an optional argument becomes required, a score that must be 0–100 starts returning 142. AI coding agents make these changes fast and report success. A human-approved **contract** + an independent checker catches them in CI.

Inspired by contract-first ideas (Anthropic's Rattle research preview made this discussion timely), built for today's mainstream stack. **Honest scope:** this is deterministic testing and evidence receipts — **not a mathematical proof**, not formal verification, not affiliated with Anthropic.

## Quick start

```bash
# check recorded tools/outputs against an approved contract
node bin/cli.js check --contract contracts/geo-audit.contract.json --fixture examples/passing-server.json --receipt receipts
# ✅ PASS

node bin/cli.js check --contract contracts/geo-audit.contract.json --fixture examples/broken-server.json
# ❌ FAIL — score=142 above max 100, issues type string != array, unapproved required arg "apiKey"

# or check a live local MCP server over stdio
node bin/cli.js snapshot --command "node ../geo-audit-mcp/bin/geo-audit-mcp.js" --out snapshot.json
node bin/cli.js check --contract contracts/geo-audit.contract.json --command "node ../geo-audit-mcp/bin/geo-audit-mcp.js" --receipt receipts
```

Exit code 0 = pass, 1 = contract broken (blocks CI), 2 = usage/runtime error.

## Contract format (JSON)

```json
{
  "name": "geo-audit-mcp",
  "version": 1,
  "tools": [{
    "name": "geo_audit",
    "input": { "url": { "type": "string", "required": true } },
    "sampleCall": { "url": "https://example.com" },
    "outputAssertions": [
      { "path": "score", "type": "number", "min": 0, "max": 100 },
      { "path": "issues", "type": "array" }
    ]
  }]
}
```

Rules checked: `tool_exists`, `input_arg_exists`, `input_arg_type`, `input_arg_not_newly_required`, `no_unapproved_required_args`, `output_assertion` (type/min/max/enum). Missing sample output = failure, never a silent pass. Schema: `contracts/contract.schema.json`.

**Golden rule:** fix code to satisfy the contract; never silently rewrite the contract. Contract changes need human approval + version bump.

## GitHub Action

```yaml
- uses: Boosad96/mcp-contract-receipt@v0.1.0
  with:
    contract: contracts/my-server.contract.json
    command: node src/server.js   # or fixture: path/to/fixture.json
```

Receipts are uploaded as a build artifact.

## Agent Skill

`skills/mcp-contract-check/SKILL.md` — drop into Claude Code / Codex so your agent verifies the contract before claiming done, and never rewrites it silently.

## Free vs hosted (planned)

- **Free forever:** CLI, GitHub Action, Agent Skill, local receipts.
- **Hosted (planned):** receipt history, alerts when a scheduled check goes missing/fails, multi-project dashboard — ₹499/mo (1 project), ₹1,499/mo (5 projects). Assisted setup available.
- Your code and credentials never leave your CI; hosted receives small receipt summaries only.

## Get help / buy

- 📦 **AI Code Verification Kit — $4** (templates, Agent Skills & CI workflow): https://rzp.io/rzp/uWPGtCX
- 🔍 **Written Readiness Review — $12** (we review your repo, report missing checks): https://rzp.io/rzp/JnvdSvQ
- 🛠️ **Verification Setup — $30** (done-for-you contract tests + GitHub Actions): https://rzp.io/rzp/8Qisq6GR
- 📲 **Telegram channel** (Rattle & verified AI code updates): https://t.me/rattle_ai

Text-only support, no calls. Unofficial — not affiliated with Anthropic.

> Building your own MCP server? Free submission checklist from my 4 live servers: https://boosadabhi.gumroad.com/l/rpbygn — full $39 Launch Kit (also mine): https://boosadabhi.gumroad.com/l/mbfjrb — Landing: https://mcp-launch-kit.pages.dev/

## License

MIT. Unofficial community tool — not affiliated with Anthropic or the MCP project.
