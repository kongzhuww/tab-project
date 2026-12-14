import test from "node:test";
import assert from "node:assert/strict";
import { LspClient } from "../src/lsp-client.js";
import { CliError } from "../src/paths.js";

test("LspClient handles stdin EPIPE/exit cleanly and distinguishes LSP_EXITED vs TIMEOUT vs LSP_CLOSED", async () => {
  // 1. Unexpected early exit rejects pending requests with LSP_EXITED and avoids uncaught EPIPE.
  const crashClient = new LspClient(
    "crash-ls",
    process.execPath,
    ["-e", "process.stdin.resume(); setTimeout(() => { console.error('boom'); process.exit(2); }, 40);"]
  );
  const pendingReq = crashClient.request("textDocument/definition", {}, 5000);
  await assert.rejects(
    pendingReq,
    (err) => err instanceof CliError && err.code === "LSP_EXITED" && err.message.includes("boom")
  );
  // Subsequent write/notify after exit returns false and does not throw EPIPE.
  assert.equal(crashClient.notify("tsserver/response", [[1, null]]), false);
  await assert.rejects(
    crashClient.request("textDocument/hover", {}, 500),
    (err) => err instanceof CliError && err.code === "LSP_CLOSED"
  );
  await crashClient.close();

  // 2. Slow non-responsive child triggers TIMEOUT and close() terminates it cleanly.
  const hangClient = new LspClient(
    "hang-ls",
    process.execPath,
    ["-e", "process.stdin.resume(); setInterval(() => {}, 1000);"]
  );
  await assert.rejects(
    hangClient.request("initialize", {}, 80),
    (err) => err instanceof CliError && err.code === "TIMEOUT"
  );

  // 3. In-flight request during close() rejects immediately with LSP_CLOSED and does not throw EPIPE.
  const inflight = hangClient.request("textDocument/references", {}, 5000);
  const closePromise = hangClient.close();
  await assert.rejects(
    inflight,
    (err) => err instanceof CliError && err.code === "LSP_CLOSED"
  );
  await closePromise;
  assert.equal(hangClient.notify("tsserver/response", [[2, undefined]]), false);
});

test("LspClient surfaces JSON-RPC errors as LSP_ERROR instead of swallowing them", async () => {
  const script = [
    "let buf = Buffer.alloc(0);",
    "process.stdin.on('data', c => {",
    "  buf = Buffer.concat([buf, c]);",
    "  const e = buf.indexOf('\\r\\n\\r\\n');",
    "  if (e === -1) return;",
    "  const body = JSON.parse(buf.slice(e + 4).toString());",
    "  const res = JSON.stringify({ jsonrpc: '2.0', id: body.id, error: { code: -32601, message: 'Method not found' } });",
    "  process.stdout.write(`Content-Length: ${Buffer.byteLength(res)}\\r\\n\\r\\n${res}`);",
    "});",
  ].join("\n");

  const errClient = new LspClient("err-ls", process.execPath, ["-e", script]);
  try {
    await assert.rejects(
      errClient.request("bad/method", {}, 2000),
      (err) => err instanceof CliError && err.code === "LSP_ERROR" && err.message.includes("-32601")
    );
  } finally {
    await errClient.close();
  }
});
