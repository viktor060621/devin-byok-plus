import { test } from "node:test";
import assert from "node:assert/strict";
import { requiresConfiguredDefaultModel } from "../../src/proxy/handlers/chat.js";
import { setRuntimeConfig } from "../../src/proxy/handlers/models.js";

test("requiresConfiguredDefaultModel blocks __DEFAULT__ models when not configured", () => {
  setRuntimeConfig({
    defaultModel: "",
    DEFAULT_MODEL: "",
    BYOK1_MODEL: ""
  });

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_GOOGLE_GEMINI_2_5_FLASH"),
    true,
    "Should block unconfigured Gemini __DEFAULT__ model"
  );

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_CHAT"),
    true,
    "Should block unconfigured MODEL_CHAT"
  );

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_CLAUDE_4_OPUS"),
    true,
    "Should block unconfigured Claude __DEFAULT__ model"
  );
});

test("requiresConfiguredDefaultModel allows __DEFAULT__ when configured", () => {
  setRuntimeConfig({
    defaultModel: "gpt-5.5",
    BYOK1_MODEL: "gpt-5.5"
  });

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_GOOGLE_GEMINI_2_5_FLASH"),
    false,
    "Should allow Gemini __DEFAULT__ model after configuration"
  );

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_CHAT"),
    false,
    "Should allow MODEL_CHAT after configuration"
  );
});

test("requiresConfiguredDefaultModel checks BYOK slots independently", () => {
  setRuntimeConfig({
    defaultModel: "gpt-5.5",
    BYOK1_MODEL: "gpt-5.5",
    BYOK2_MODEL: ""  // BYOK #2 not configured
  });

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_CLAUDE_4_OPUS_BYOK"),
    false,
    "Should allow when BYOK #1 is configured"
  );

  assert.equal(
    requiresConfiguredDefaultModel("MODEL_CLAUDE_4_OPUS_THINKING_BYOK"),
    true,
    "Should block when BYOK #2 is not configured"
  );
});

test("requiresConfiguredDefaultModel allows explicit model names", () => {
  setRuntimeConfig({
    defaultModel: "",
    BYOK1_MODEL: ""
  });

  assert.equal(
    requiresConfiguredDefaultModel("claude-opus-4-8"),
    false,
    "Explicit model names do not require default configuration"
  );

  assert.equal(
    requiresConfiguredDefaultModel("gpt-5.4"),
    false,
    "Explicit GPT model names do not require default configuration"
  );
});
