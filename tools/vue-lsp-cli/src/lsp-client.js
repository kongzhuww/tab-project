import { spawn } from "node:child_process";
import { CliError } from "./paths.js";

export class LspClient {
  constructor(name, command, args, { cwd, env } = {}) {
    this.name = name;
    this.nextId = 1;
    this.pending = new Map();
    this.notifHandlers = new Map();
    this.serverRequestHandler = null;
    this.closing = false;
    this.closed = false;
    this.stdinBroken = false;
    this.closePromise = null;
    this.buffer = Buffer.alloc(0);
    this.stderrTail = [];

    this.proc = spawn(command, args, {
      cwd,
      stdio: ["pipe", "pipe", "pipe"],
      env: env || {
        PATH: process.env.PATH || "",
        LANG: process.env.LANG || "en_US.UTF-8",
      },
    });

    this.exitPromise = new Promise((resolve) => {
      this.proc.once("exit", (code, signal) => {
        this.closed = true;
        const err = this.#buildExitError(code, signal);
        this.#rejectAllPending(err);
        resolve({ code, signal });
      });
    });

    this.proc.on("error", (err) => {
      this.closed = true;
      this.stdinBroken = true;
      this.#rejectAllPending(
        new CliError("LSP_SPAWN_ERROR", `${this.name} failed to start: ${err.message}`)
      );
    });

    if (this.proc.stdin) {
      this.proc.stdin.on("error", (err) => {
        this.stdinBroken = true;
        const code = err?.code || "PIPE_ERROR";
        const rejectErr = this.closing
          ? new CliError("LSP_CLOSED", `${this.name} stdin closed during shutdown (${code}).`)
          : new CliError("LSP_PIPE_ERROR", `${this.name} stdin write error (${code}): ${err.message}`);
        this.#rejectAllPending(rejectErr);
      });
    }

    if (this.proc.stderr) {
      this.proc.stderr.on("data", (chunk) => {
        const text = chunk.toString("utf8");
        for (const line of text.split(/\r?\n/)) {
          if (line) {
            this.stderrTail.push(line);
            if (this.stderrTail.length > 30) this.stderrTail.shift();
          }
        }
      });
    }

    if (this.proc.stdout) {
      this.proc.stdout.on("data", (chunk) => this.#onData(chunk));
    }
  }

  #buildExitError(code, signal) {
    if (this.closing) {
      return new CliError(
        "LSP_CLOSED",
        `${this.name} closed during shutdown (code=${code}, signal=${signal}).`
      );
    }
    const tail = this.stderrTail.length > 0 ? ` stderr: ${this.stderrTail.slice(-3).join(" | ")}` : "";
    return new CliError(
      "LSP_EXITED",
      `${this.name} exited unexpectedly (code=${code}, signal=${signal}).${tail}`
    );
  }

  #rejectAllPending(err, { keepShutdown = false } = {}) {
    for (const [id, entry] of this.pending.entries()) {
      if (keepShutdown && entry.isShutdown) continue;
      this.pending.delete(id);
      clearTimeout(entry.timer);
      entry.reject(err);
    }
  }

  #onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (true) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n");
      if (headerEnd === -1) break;
      const header = this.buffer.subarray(0, headerEnd).toString("utf8");
      const m = /Content-Length:\s*(\d+)/i.exec(header);
      if (!m) {
        this.buffer = this.buffer.subarray(headerEnd + 4);
        continue;
      }
      const len = Number(m[1]);
      const total = headerEnd + 4 + len;
      if (this.buffer.length < total) break;
      const body = this.buffer.subarray(headerEnd + 4, total).toString("utf8");
      this.buffer = this.buffer.subarray(total);
      let msg;
      try {
        msg = JSON.parse(body);
      } catch {
        continue;
      }
      this.#dispatch(msg);
    }
  }

  #dispatch(msg) {
    if ("id" in msg && !("method" in msg)) {
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) {
        entry.reject(
          new CliError("LSP_ERROR", `${this.name} error ${msg.error.code}: ${msg.error.message}`)
        );
      } else {
        entry.resolve(msg.result);
      }
      return;
    }

    if ("id" in msg && "method" in msg) {
      if (this.closing || this.closed) return;
      Promise.resolve(
        this.serverRequestHandler ? this.serverRequestHandler(msg.method, msg.params) : null
      )
        .then((result) => {
          if (!this.closing && !this.closed) {
            this.#sendRaw({ jsonrpc: "2.0", id: msg.id, result: result ?? null });
          }
        })
        .catch((err) => {
          if (!this.closing && !this.closed) {
            this.#sendRaw({
              jsonrpc: "2.0",
              id: msg.id,
              error: { code: -32603, message: err?.message || "Server request handler failed" },
            });
          }
        });
      return;
    }

    if ("method" in msg) {
      if (this.closing || this.closed) return;
      const handlers = this.notifHandlers.get(msg.method) || [];
      for (const h of handlers) {
        try {
          h(msg.params);
        } catch {
          // Keep notification dispatch isolated per listener.
        }
      }
    }
  }

  #sendRaw(obj, { allowDuringClose = false } = {}) {
    if (
      this.closed ||
      this.stdinBroken ||
      (this.closing && !allowDuringClose) ||
      !this.proc.stdin ||
      this.proc.stdin.destroyed ||
      !this.proc.stdin.writable
    ) {
      return false;
    }
    try {
      const json = JSON.stringify(obj);
      const bytes = Buffer.byteLength(json, "utf8");
      this.proc.stdin.write(`Content-Length: ${bytes}\r\n\r\n${json}`);
      return true;
    } catch {
      this.stdinBroken = true;
      return false;
    }
  }

  request(method, params, timeoutMs = 45000, { allowDuringClose = false } = {}) {
    if (this.closed) {
      return Promise.reject(new CliError("LSP_CLOSED", `${this.name} is already closed.`));
    }
    if (this.closing && !allowDuringClose) {
      return Promise.reject(new CliError("LSP_CLOSED", `${this.name} is shutting down.`));
    }
    if (this.stdinBroken) {
      return Promise.reject(new CliError("LSP_PIPE_ERROR", `${this.name} stdin pipe is broken.`));
    }

    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        reject(new CliError("TIMEOUT", `${this.name} request '${method}' timed out after ${timeoutMs}ms.`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, isShutdown: method === "shutdown" });
      const sent = this.#sendRaw({ jsonrpc: "2.0", id, method, params }, { allowDuringClose });
      if (!sent) {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          clearTimeout(timer);
        }
        const err = this.stdinBroken
          ? new CliError("LSP_PIPE_ERROR", `${this.name} stdin pipe is broken.`)
          : new CliError("LSP_CLOSED", `${this.name} cannot accept '${method}' while closing.`);
        reject(err);
      }
    });
  }

  notify(method, params, { allowDuringClose = false } = {}) {
    return this.#sendRaw({ jsonrpc: "2.0", method, params }, { allowDuringClose });
  }

  onNotification(method, fn) {
    if (!this.notifHandlers.has(method)) this.notifHandlers.set(method, []);
    this.notifHandlers.get(method).push(fn);
  }

  onServerRequest(fn) {
    this.serverRequestHandler = fn;
  }

  async close() {
    if (this.closePromise) return this.closePromise;
    this.closePromise = this.#closeInternal();
    return this.closePromise;
  }

  async #closeInternal() {
    this.closing = true;
    // Reject any in-flight work requests immediately so callers do not stall waiting on shutdown.
    this.#rejectAllPending(
      new CliError("LSP_CLOSED", `${this.name} closed during shutdown.`),
      { keepShutdown: false }
    );

    if (!this.closed && !this.stdinBroken) {
      try {
        await this.request("shutdown", null, 500, { allowDuringClose: true });
        this.notify("exit", null, { allowDuringClose: true });
      } catch {
        // Proceed to process teardown below.
      }
    }

    try {
      this.proc.stdin?.destroy();
    } catch {
      // Ignore stream destroy errors.
    }

    if (!this.closed) {
      await Promise.race([
        this.exitPromise,
        new Promise((r) => setTimeout(r, 200).unref()),
      ]);
    }

    if (!this.closed) {
      try {
        this.proc.kill("SIGTERM");
      } catch {
        // Ignore already exited process.
      }
      await Promise.race([
        this.exitPromise,
        new Promise((r) => setTimeout(r, 250).unref()),
      ]);
    }

    if (!this.closed) {
      try {
        this.proc.kill("SIGKILL");
      } catch {
        // Ignore already exited process.
      }
      await Promise.race([
        this.exitPromise,
        new Promise((r) => setTimeout(r, 200).unref()),
      ]);
    }

    try {
      this.proc.stdout?.destroy();
      this.proc.stderr?.destroy();
    } catch {
      // Ignore stream destroy errors.
    }
  }
}
