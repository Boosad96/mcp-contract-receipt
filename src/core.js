// mcp-contract-receipt core: contract checking for MCP servers.
// Honest scope: deterministic tests + receipts. NOT a mathematical proof.
import { spawn } from "node:child_process";

export function getPath(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

function typeOf(v) {
  if (Array.isArray(v)) return "array";
  if (v === null) return "null";
  return typeof v;
}

export function checkContract(contract, current) {
  const results = [];
  const tools = new Map((current.tools || []).map((t) => [t.name, t]));
  const push = (rule, tool, pass, detail) => results.push({ rule, tool, pass, detail });

  for (const spec of contract.tools || []) {
    const tool = tools.get(spec.name);
    push("tool_exists", spec.name, !!tool, tool ? "tool present" : "tool MISSING (removed or renamed)");
    if (!tool) continue;

    const props = tool.inputSchema?.properties || {};
    const required = new Set(tool.inputSchema?.required || []);

    for (const [arg, argSpec] of Object.entries(spec.input || {})) {
      const present = arg in props;
      push("input_arg_exists", spec.name, present, present ? `arg "${arg}" present` : `arg "${arg}" MISSING`);
      if (!present) continue;
      if (argSpec.type) {
        const actual = props[arg].type;
        push("input_arg_type", spec.name, actual === argSpec.type,
          `arg "${arg}" type ${actual} (contract: ${argSpec.type})`);
      }
      if (argSpec.required === false) {
        push("input_arg_not_newly_required", spec.name, !required.has(arg),
          required.has(arg) ? `arg "${arg}" became REQUIRED (breaking)` : `arg "${arg}" still optional`);
      }
    }
    // Any newly required arg not in the contract is a breaking change.
    for (const arg of required) {
      if (!(arg in (spec.input || {}))) {
        push("no_unapproved_required_args", spec.name, false,
          `arg "${arg}" is required but not in approved contract (breaking)`);
      }
    }

    const output = current.outputs?.[spec.name];
    for (const a of spec.outputAssertions || []) {
      if (output === undefined) {
        push("output_assertion", spec.name, false, `no sample output provided to check "${a.path}" (skipped != passed)`);
        continue;
      }
      const v = getPath(output, a.path);
      let pass = true, why = `${a.path}=${JSON.stringify(v)}`;
      if (a.type && typeOf(v) !== a.type) { pass = false; why += ` type ${typeOf(v)} != ${a.type}`; }
      if (a.min !== undefined && !(typeof v === "number" && v >= a.min)) { pass = false; why += ` below min ${a.min}`; }
      if (a.max !== undefined && !(typeof v === "number" && v <= a.max)) { pass = false; why += ` above max ${a.max}`; }
      if (a.enum && !a.enum.includes(v)) { pass = false; why += ` not in [${a.enum.join(", ")}]`; }
      push("output_assertion", spec.name, pass, why);
    }
  }
  return {
    contract: contract.name || "unnamed",
    contractVersion: contract.version ?? 1,
    timestamp: new Date().toISOString(),
    pass: results.every((r) => r.pass),
    total: results.length,
    failed: results.filter((r) => !r.pass).length,
    results,
  };
}

export function receiptMarkdown(r) {
  const lines = [
    `# MCP Contract Receipt — ${r.pass ? "✅ PASS" : "❌ FAIL"}`,
    ``,
    `- Contract: **${r.contract}** (version ${r.contractVersion})`,
    `- Checked: ${r.timestamp}`,
    `- Rules: ${r.total - r.failed}/${r.total} passed`,
    ``,
    `| Rule | Tool | Result | Detail |`,
    `|---|---|---|---|`,
    ...r.results.map((x) => `| ${x.rule} | ${x.tool} | ${x.pass ? "✅" : "❌"} | ${x.detail} |`),
    ``,
    `> A receipt is evidence of specified test results from this runner — not a mathematical proof or tamper-proof certificate.`,
  ];
  return lines.join("\n") + "\n";
}

// Talk to a local MCP server over stdio (JSON-RPC): initialize, tools/list,
// and optionally tools/call for contract sample calls.
export function fetchFromCommand(command, sampleCalls = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, { shell: true, stdio: ["pipe", "pipe", "pipe"] });
    let buf = "", id = 0;
    const pending = new Map();
    const timer = setTimeout(() => { child.kill(); reject(new Error("MCP server timed out after 15s")); }, 15000);
    child.stdout.on("data", (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue;
        try {
          const msg = JSON.parse(line);
          if (msg.id !== undefined && pending.has(msg.id)) {
            pending.get(msg.id)(msg); pending.delete(msg.id);
          }
        } catch { /* ignore non-JSON lines */ }
      }
    });
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    const send = (method, params) => new Promise((res) => {
      const myId = ++id; pending.set(myId, res);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: myId, method, params }) + "\n");
    });
    (async () => {
      try {
        await send("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "mcp-contract-receipt", version: "0.1.0" } });
        child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
        const list = await send("tools/list", {});
        const tools = list.result?.tools || [];
        const outputs = {};
        for (const call of sampleCalls) {
          const r = await send("tools/call", { name: call.tool, arguments: call.arguments || {} });
          const text = r.result?.content?.find((c) => c.type === "text")?.text;
          try { outputs[call.tool] = JSON.parse(text); } catch { outputs[call.tool] = text; }
        }
        clearTimeout(timer); child.kill();
        resolve({ tools, outputs });
      } catch (e) { clearTimeout(timer); child.kill(); reject(e); }
    })();
  });
}
