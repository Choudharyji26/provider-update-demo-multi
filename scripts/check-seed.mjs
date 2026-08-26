import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";

const manifest = JSON.parse(await readFile("seed-manifest.json", "utf8"));
const packageManifest = JSON.parse(await readFile("package.json", "utf8"));

assert.deepEqual(Object.keys(manifest).sort(), [
  "baseline",
  "expectedUpdate",
  "hero",
  "identityResolution",
  "outdatedInventory",
  "repository",
  "schema",
]);
assert.equal(manifest.schema, "pramaan/provider-update-demo-seed/v1");
assert.deepEqual(manifest.repository, {
  owner: "Pramaan-Dev",
  name: "provider-update-demo-multi",
  remote: "https://github.com/Pramaan-Dev/provider-update-demo-multi.git",
  baseRef: "main",
  headPattern: "product-loop/live-demo-*",
});
assert.equal("referenceCommits" in manifest, false);
assert.equal(manifest.hero.provider, "stripe");
assert.equal(manifest.hero.change, "stripe-node.decimal-string-v21");
assert.equal(manifest.hero.capability, "provider.update");
assert.equal(manifest.hero.environment, "sandbox");
assert.deepEqual(Object.keys(manifest.hero).sort(), [
  "capability",
  "change",
  "environment",
  "provider",
  "verificationProfile",
]);
assert.equal(manifest.hero.verificationProfile, "provider-update-alpha-stripe-v1");

const outdatedDependencies = ["better-auth", "dotenv", "resend", "semver"];
assert.deepEqual(
  Object.keys(packageManifest.dependencies).sort(),
  [
    ...outdatedDependencies,
    "@biomejs/biome",
    "@types/node",
    "@types/semver",
    "stripe",
    "typescript",
  ].sort(),
);

assert.deepEqual(manifest.baseline, {
  dependencies: {
    "@biomejs/biome": "2.5.4",
    "@types/node": "24.13.3",
    "@types/semver": "7.8.0",
    "better-auth": "1.6.18",
    dotenv: "16.4.5",
    resend: "6.8.0",
    semver: "7.6.3",
    stripe: "^20.3.0",
    typescript: "6.0.3",
  },
  lockedStripeVersion: "20.4.1",
  node: "24.18.0",
  packageManager: "pnpm@11.15.1",
  testPaths: [
    "tests/analytics-rate.test.ts",
    "tests/billing-rate.test.ts",
    "tests/config-load.test.ts",
    "tests/dashboard-auth.test.ts",
    "tests/invoice-email.test.ts",
  ],
  verificationCommand: "pnpm test",
});
// The live manifest may legitimately carry either the recorded baseline pins or the
// hero-update target pins (after the deterministic stripe migration applied), so only
// the non-hero dependencies must match the baseline map exactly; stripe membership in
// {baseline, target} is asserted separately below.
assert.deepEqual(
  Object.keys(packageManifest.dependencies).sort(),
  Object.keys(manifest.baseline.dependencies).sort(),
);
for (const [dependency, requirement] of Object.entries(packageManifest.dependencies)) {
  if (dependency === "stripe") continue;
  assert.equal(requirement, manifest.baseline.dependencies[dependency]);
}
assert.equal(await readFile(".node-version", "utf8"), `${manifest.baseline.node}\n`);
assert.equal(await readFile(".nvmrc", "utf8"), `${manifest.baseline.node}\n`);
assert.equal(
  await readFile(".tool-versions", "utf8"),
  `nodejs ${manifest.baseline.node}\npnpm 11.15.1\n`,
);

for (const file of manifest.baseline.testPaths) {
  assert.ok((await lstat(file)).isFile());
}

assert.ok(
  [manifest.baseline.dependencies.stripe, manifest.expectedUpdate.stripeRequirement].includes(
    packageManifest.dependencies.stripe,
  ),
);
assert.equal(manifest.expectedUpdate.stripeRequirement, ">=21.0.1 <22.0.0");
assert.deepEqual(manifest.expectedUpdate.affectedPaths, [
  "src/analytics/checkout-conversion-rate.ts",
  "src/billing/checkout-settlement-rate.ts",
]);
assert.deepEqual(manifest.expectedUpdate.automaticPatchPaths, ["package.json"]);
assert.deepEqual(manifest.expectedUpdate.manualVerificationPaths, [
  "pnpm-lock.yaml",
  "tests/analytics-rate.test.ts",
  "tests/billing-rate.test.ts",
  "tests/support/stripe.ts",
]);
assert.deepEqual(manifest.expectedUpdate.untouchedPaths, [
  "src/auth/dashboard-auth.ts",
  "src/config/load-config.ts",
  "src/notifications/send-invoice-email.ts",
]);

const affected = manifest.expectedUpdate.affectedPaths;
const untouched = manifest.expectedUpdate.untouchedPaths;
assert.equal(
  affected.some((path) => untouched.includes(path)),
  false,
);

const inventory = manifest.outdatedInventory;
assert.ok(inventory);
assert.equal(inventory.informationalOnly, true);
assert.deepEqual(Object.keys(inventory).sort(), ["entries", "informationalOnly", "note"]);
assert.deepEqual(
  inventory.entries.map((entry) => entry.dependency),
  [...outdatedDependencies].sort(),
);
for (const entry of inventory.entries) {
  assert.deepEqual(Object.keys(entry).sort(), [
    "baselinePin",
    "dependency",
    "latestKnownMajorNote",
    "latestKnownVersion",
  ]);
  assert.equal(entry.baselinePin, packageManifest.dependencies[entry.dependency]);
  assert.equal(outdatedDependencies.includes(entry.dependency), true);
  const touchedByHeroUpdate = [
    ...affected,
    ...untouched,
    ...manifest.expectedUpdate.automaticPatchPaths,
    ...manifest.expectedUpdate.manualVerificationPaths,
  ];
  assert.equal(
    touchedByHeroUpdate.some((path) => path.includes(entry.dependency)),
    false,
  );
}

const applicationSourceSha256 = {
  "src/auth/dashboard-auth.ts": "c217d49dabfb257a15f8d20054a90f417741bc8edf6b4421dd503609a97ea82c",
  "src/config/load-config.ts": "3e38f4fbd214c066e3efc011d8796b2d40a93a84e5d06158b9a10101c95ecc8d",
  "src/notifications/send-invoice-email.ts":
    "1566b61c2e554e76e66bd513433c7f643a8ffb18d3a72784d7743db31c60069d",
};
assert.deepEqual(manifest.expectedUpdate.applicationSourceSha256, applicationSourceSha256);

for (const [file, expectedDigest] of Object.entries(applicationSourceSha256)) {
  const source = await readFile(file, "utf8");
  assert.equal(createHash("sha256").update(source).digest("hex"), expectedDigest);
}

for (const file of affected) {
  assert.ok((await lstat(file)).isFile());
  const source = await readFile(file, "utf8");
  assert.match(source, /^import Stripe from "stripe";/u);
  assert.match(source, /session: Stripe\.Checkout\.Session/u);
  assert.match(source, /return session\.currency_conversion\?\.fx_rate;/u);
}

for (const file of untouched) {
  const source = await readFile(file, "utf8");
  assert.doesNotMatch(source, /currency_conversion|fx_rate/u);
}

const analyticsTest = await readFile("tests/analytics-rate.test.ts", "utf8");
const billingTest = await readFile("tests/billing-rate.test.ts", "utf8");
const stripeDouble = await readFile("tests/support/stripe.ts", "utf8");

if (packageManifest.dependencies.stripe === manifest.baseline.dependencies.stripe) {
  assert.match(analyticsTest, /assert\.equal\(analyticsConversionRate\(session\), "0\.9243"\);/u);
  assert.match(billingTest, /assert\.equal\(checkoutSettlementRate\(session\), "1\.0835"\);/u);
  assert.match(stripeDouble, /^import type Stripe from "stripe";/u);
  assert.match(stripeDouble, /fxRate: CheckoutFxRate/u);
  assert.doesNotMatch(stripeDouble, /Decimal\.from/u);
} else {
  assert.match(
    analyticsTest,
    /assert\.equal\(analyticsConversionRate\(session\)\?\.toString\(\), "0\.9243"\);/u,
  );
  assert.match(
    billingTest,
    /assert\.equal\(checkoutSettlementRate\(session\)\?\.toString\(\), "1\.0835"\);/u,
  );
  assert.match(stripeDouble, /^import Stripe from "stripe";/u);
  assert.match(stripeDouble, /fx_rate: Stripe\.Decimal\.from\(fxRate\)/u);

  const changedPaths = execFileSync(
    "git",
    ["diff", "--name-only", "--relative", "refs/heads/main", "--"],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .filter(Boolean)
    .sort();
  const expectedChangedPaths = [
    ...manifest.expectedUpdate.automaticPatchPaths,
    ...manifest.expectedUpdate.manualVerificationPaths,
  ].sort();
  assert.deepEqual(changedPaths, expectedChangedPaths);
}

const untrackedPaths = execFileSync("git", ["ls-files", "--others", "--exclude-standard"], {
  encoding: "utf8",
})
  .trim()
  .split("\n")
  .filter(Boolean);
assert.deepEqual(untrackedPaths, []);

process.stdout.write("Seed identity and bounded Stripe impact match the deterministic manifest.\n");
