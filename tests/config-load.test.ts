import assert from "node:assert/strict";
import test from "node:test";

import { loadBeaconConfig } from "../src/config/load-config.ts";

test("beacon config falls back to deterministic defaults with no input", () => {
  assert.deepEqual(loadBeaconConfig(), {
    appName: "Beacon Metrics",
    providerEnvironment: "sandbox",
    rateLedgerSchemaVersion: "1.2.0",
  });
});

test("dotenv-shaped text populates supported fields without touching the environment", () => {
  const config = loadBeaconConfig({
    rawDotenv: [
      "BEACON_PROVIDER_ENVIRONMENT=live",
      "BEACON_RATE_LEDGER_SCHEMA_VERSION=1.3.2",
      "UNRELATED_FIELD=value-noise-0001",
    ].join("\n"),
  });

  assert.equal(config.appName, "Beacon Metrics");
  assert.equal(config.providerEnvironment, "live");
  assert.equal(config.rateLedgerSchemaVersion, "1.3.2");
});

test("schema versions that fail semver validation fall back to the default", () => {
  const config = loadBeaconConfig({
    overrides: { BEACON_RATE_LEDGER_SCHEMA_VERSION: "not-a-version" },
  });

  assert.equal(config.providerEnvironment, "sandbox");
  assert.equal(config.rateLedgerSchemaVersion, "1.2.0");
});

test("unsupported provider environments fail closed to sandbox and undefined overrides are ignored", () => {
  const config = loadBeaconConfig({
    overrides: {
      BEACON_PROVIDER_ENVIRONMENT: "staging",
      BEACON_RATE_LEDGER_SCHEMA_VERSION: undefined,
    },
    rawDotenv: "BEACON_RATE_LEDGER_SCHEMA_VERSION=2.0.0\n",
  });

  assert.equal(config.providerEnvironment, "sandbox");
  assert.equal(config.rateLedgerSchemaVersion, "2.0.0");
});
