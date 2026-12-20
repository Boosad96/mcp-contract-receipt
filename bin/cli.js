#!/usr/bin/env node
// mcp-contract-receipt CLI
//   snapshot --fixture f.json | --command "node server.js" [--out snapshot.json]
//   check    --contract c.json (--fixture f.json | --command "...") [--receipt dir]
//   receipt  same as check, receipt dir required
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { checkContract, receiptMarkdown, fetchFromCommand } from "../src/core.js";

const args = process.argv.slice(2);
const cmd = args[0];
const opt = {};
for (let i = 1; i < args.length; i++) {
  if (args[i].startsWith("--")) opt[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : true;
}

async function loadCurrent(contract) {
  if (opt.fixture) return JSON.parse(readFileSync(opt.fixture, "utf8"));
  if (opt.command) {
    const sampleCalls = (contract?.tools || []).filter((t) => t.sampleCall)
      .map((t) => ({ tool: t.name, arguments: t.sampleCall }));
    return fetchFromCommand(opt.command, sampleCalls);
  }
  throw new Error("provide --fixture <file.json> or --command \"<mcp server command>\"");
}

try {
  if (cmd === "snapshot") {
    const current = await loadCurrent(null);
    const snap = { capturedAt: new Date().toISOString(), tools: current.tools, outputs: current.outputs || {} };
    if (opt.out) { writeFileSync(opt.out, JSON.stringify(snap, null, 2)); console.log(`snapshot written: ${opt.out} (${snap.tools.length} tools)`); }
    else console.log(JSON.stringify(snap, null, 2));
  } else if (cmd === "check" || cmd === "receipt") {
    if (!opt.contract) throw new Error("--contract <file.json> is required");
    const contract = JSON.parse(readFileSync(opt.contract, "utf8"));
    const current = await loadCurrent(contract);
    const r = checkContract(contract, current);
    for (const x of r.results) console.log(`${x.pass ? "✅" : "❌"} [${x.tool}] ${x.rule}: ${x.detail}`);
    console.log(`\n${r.pass ? "✅ PASS" : "❌ FAIL"} — ${r.total - r.failed}/${r.total} rules passed (contract ${r.contract} v${r.contractVersion})`);
    const dir = opt.receipt || (cmd === "receipt" ? "receipts" : null);
    if (dir) {
      mkdirSync(dir, { recursive: true });
      const stamp = r.timestamp.replace(/[:.]/g, "-");
      writeFileSync(`${dir}/receipt-${stamp}.json`, JSON.stringify(r, null, 2));
      writeFileSync(`${dir}/receipt-${stamp}.md`, receiptMarkdown(r));
      console.log(`receipt written: ${dir}/receipt-${stamp}.md`);
    }
    process.exit(r.pass ? 0 : 1);
  } else {
    console.log("Usage:\n  mcp-contract-receipt snapshot (--fixture f.json | --command \"node server.js\") [--out snapshot.json]\n  mcp-contract-receipt check --contract c.json (--fixture f.json | --command \"...\") [--receipt dir]");
    process.exit(cmd ? 1 : 0);
  }
} catch (e) {
  console.error(`error: ${e.message}`);
  process.exit(2);
}
