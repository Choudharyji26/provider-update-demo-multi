import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(__filename), "..");
const ts = createRequire(import.meta.url)("typescript");

test("installed better-auth matches the updated manifest requirement", async () => {
  const [manifestRaw, installedRaw] = await Promise.all([
    readFile(path.join(repoRoot, "package.json"), "utf8"),
    readFile(path.join(repoRoot, "node_modules", "better-auth", "package.json"), "utf8"),
  ]);
  const manifest = JSON.parse(manifestRaw);
  const installed = JSON.parse(installedRaw);

  assert.equal(installed.name, "better-auth");
  assert.equal(installed.version, manifest.dependencies["better-auth"]);
  assert.equal(installed.version, "1.7.2");
});

test("repository TypeScript still type-checks with installed better-auth", () => {
  execFileSync(
    process.execPath,
    [path.join(repoRoot, "node_modules", "typescript", "bin", "tsc"), "--noEmit"],
    {
      cwd: repoRoot,
      stdio: "pipe",
    },
  );
});

test("dashboard-auth module still builds the configured options object", async () => {
  const source = await readFile(path.join(repoRoot, "src", "auth", "dashboard-auth.ts"), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2024,
    },
  });

  const tempDir = await mkdtemp(path.join(tmpdir(), "dashboard-auth-"));
  const outFile = path.join(tempDir, "dashboard-auth.mjs");

  try {
    await writeFile(outFile, outputText);
    const { createDashboardAuth } = await import(outFile);

    const captured = [];
    const runtime = createDashboardAuth((options) => {
      captured.push(options);
      return { kind: "better-auth-double" };
    });

    assert.deepEqual(runtime, { kind: "better-auth-double" });
    assert.equal(captured.length, 1);

    const [options] = captured;
    assert.equal(options.appName, "Beacon Metrics");
    assert.equal(options.baseURL, "https://dashboard.example.invalid");
    assert.deepEqual(options.emailAndPassword, { enabled: true });
    assert.equal(options.session.cookieCache.enabled, true);
    assert.equal(options.session.cookieCache.maxAge, 300);
    assert.deepEqual(options.trustedOrigins, ["https://dashboard.example.invalid"]);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
});
