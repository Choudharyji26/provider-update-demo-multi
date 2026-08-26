import { parse } from "dotenv";
import semver from "semver";

export interface LoadBeaconConfigInput {
  rawDotenv?: string;
  overrides?: Record<string, string | undefined>;
}

export interface BeaconMetricsConfig {
  appName: "Beacon Metrics";
  providerEnvironment: "live" | "sandbox";
  rateLedgerSchemaVersion: string;
}

const DEFAULT_RATE_LEDGER_SCHEMA_VERSION = "1.2.0";
const MINIMUM_RATE_LEDGER_SCHEMA_VERSION = "1.0.0";

function resolveRateLedgerSchemaVersion(candidate: string | undefined): string {
  if (typeof candidate !== "string") {
    return DEFAULT_RATE_LEDGER_SCHEMA_VERSION;
  }

  const parsedVersion = semver.valid(candidate);
  if (parsedVersion === null || !semver.gte(parsedVersion, MINIMUM_RATE_LEDGER_SCHEMA_VERSION)) {
    return DEFAULT_RATE_LEDGER_SCHEMA_VERSION;
  }

  return parsedVersion;
}

export function loadBeaconConfig(input: LoadBeaconConfigInput = {}): BeaconMetricsConfig {
  const merged: Record<string, string> =
    input.rawDotenv === undefined ? {} : parse(input.rawDotenv);

  for (const [key, value] of Object.entries(input.overrides ?? {})) {
    if (typeof value === "string") {
      merged[key] = value;
    }
  }

  const resolvedSchemaVersion = resolveRateLedgerSchemaVersion(
    merged.BEACON_RATE_LEDGER_SCHEMA_VERSION,
  );

  return Object.freeze({
    appName: "Beacon Metrics" as const,
    providerEnvironment:
      merged.BEACON_PROVIDER_ENVIRONMENT === "live" ? ("live" as const) : ("sandbox" as const),
    rateLedgerSchemaVersion: resolvedSchemaVersion,
  });
}
