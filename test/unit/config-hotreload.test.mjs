import { test } from "node:test";
import assert from "node:assert/strict";
import { handleConfigRequest, setRuntimeConfig } from "../../src/proxy/handlers/models.js";

test("handleConfigRequest applies POST body when hybrid passes buffered body", async () => {
  // Reset configuration
  setRuntimeConfig({
    defaultModel: "",
    BYOK1_MODEL: "",
    BYOK2_MODEL: ""
  });

  let status = 0;
  let responseBody = "";

  const req = {
    method: "POST",
    headers: {},
    socket: { remoteAddress: "127.0.0.1" }
  };

  const res = {
    writeHead(code) {
      status = code;
    },
    end(payload) {
      responseBody = payload;
    }
  };

  // Simulate pre-buffered request body passed by hybrid-server
  const bufferedBody = JSON.stringify({
    defaultModel: "claude-sonnet-4-6",
    BYOK1_MODEL: "claude-sonnet-4-6",
    BYOK2_MODEL: "claude-opus-4-8-thinking"
  });

  await handleConfigRequest(req, res, bufferedBody);

  assert.equal(status, 200, "Should return 200 status code");

  const parsed = JSON.parse(responseBody);
  assert.equal(parsed.defaultModel, "claude-sonnet-4-6", "defaultModel should be updated");
  assert.equal(parsed.byok1.model, "claude-sonnet-4-6", "BYOK1 model should be updated");
  assert.equal(parsed.byok2.model, "claude-opus-4-8-thinking", "BYOK2 model should be updated");
});

test("handleConfigRequest handles streaming body when no buffered body provided", async () => {
  setRuntimeConfig({
    defaultModel: "",
    BYOK1_MODEL: ""
  });

  let status = 0;
  let responseBody = "";

  // Simulate streaming request
  const chunks = [
    '{"defaultModel":',
    '"gpt-4o",',
    '"BYOK1_MODEL":"gpt-4o"}'
  ];

  let dataHandler = null;
  let endHandler = null;

  const req = {
    method: "POST",
    headers: {},
    socket: { remoteAddress: "127.0.0.1" },
    setEncoding: () => {},
    on: (event, handler) => {
      if (event === "data") dataHandler = handler;
      if (event === "end") endHandler = handler;
    }
  };

  const res = {
    writeHead(code) { status = code; },
    end(payload) { responseBody = payload; }
  };

  // Do not pass bufferedBody, trigger streaming processing
  await handleConfigRequest(req, res);

  // Simulate data stream
  chunks.forEach(chunk => dataHandler(chunk));
  endHandler();

  // Give asynchronous processing some time
  await new Promise(resolve => setTimeout(resolve, 100));

  assert.equal(status, 200, "Should return 200 status code");

  const parsed = JSON.parse(responseBody);
  assert.equal(parsed.defaultModel, "gpt-4o", "defaultModel should be updated via streaming read");
});

test("handleConfigRequest rejects oversized POST body", async () => {
  let status = 0;
  let responseBody = "";

  const req = {
    method: "POST",
    headers: {},
    socket: { remoteAddress: "127.0.0.1" }
  };

  const res = {
    writeHead(code) { status = code; },
    end(payload) { responseBody = payload; }
  };

  // Request body exceeding 16384 bytes
  const oversizedBody = "x".repeat(20000);

  await handleConfigRequest(req, res, oversizedBody);

  assert.equal(status, 413, "Should return 413 Payload Too Large");

  const parsed = JSON.parse(responseBody);
  assert.match(parsed.error, /too large/i, "Error message should indicate request body is too large");
});
