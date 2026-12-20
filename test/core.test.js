import { test } from "node:test";
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { checkContract, receiptMarkdown } from "../src/core.js";

const contract = JSON.parse(readFileSync(new URL("../contracts/geo-audit.contract.json", import.meta.url)));
const passing = JSON.parse(readFileSync(new URL("../examples/passing-server.json", import.meta.url)));
const broken = JSON.parse(readFileSync(new URL("../examples/broken-server.json", import.meta.url)));

test("passing fixture passes all rules", () => {
  const r = checkContract(contract, passing);
  assert.equal(r.pass, true);
  assert.equal(r.failed, 0);
});

test("broken fixture fails: score 142, issues type, unapproved required arg", () => {
  const r = checkContract(contract, broken);
  assert.equal(r.pass, false);
  assert.ok(r.results.some((x) => !x.pass && x.detail.includes("142")));
  assert.ok(r.results.some((x) => !x.pass && x.rule === "no_unapproved_required_args"));
  assert.ok(r.results.some((x) => !x.pass && x.detail.includes("issues")));
});

test("removed tool fails tool_exists", () => {
  const r = checkContract(contract, { tools: [], outputs: {} });
  assert.equal(r.pass, false);
  assert.ok(r.results.some((x) => x.rule === "tool_exists" && !x.pass));
});

test("missing sample output is a failure, not a silent pass", () => {
  const noOut = { tools: passing.tools, outputs: {} };
  const r = checkContract(contract, noOut);
  assert.equal(r.pass, false);
});

test("receipt markdown contains verdict and honest scope", () => {
  const md = receiptMarkdown(checkContract(contract, passing));
  assert.ok(md.includes("PASS"));
  assert.ok(md.includes("not a mathematical proof"));
});
