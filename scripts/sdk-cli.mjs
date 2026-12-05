#!/usr/bin/env node
/**
 * Resolve icerberus SDK CLI from sibling checkout or ICERBERUS_ROOT / ICERBERUS_SDK.
 * Usage: node scripts/sdk-cli.mjs <check|build|pack|init> [agentDir]
 */
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, "..");

function findSdkCli() {
  const fromEnv = process.env.ICERBERUS_SDK?.trim();
  if (fromEnv) {
    const cand = fromEnv.endsWith("cli.js") ? fromEnv : join(fromEnv, "dist/cli.js");
    if (existsSync(cand)) return cand;
  }
  const root = process.env.ICERBERUS_ROOT?.trim() || join(appRoot, "../icerberus");
  const cand = join(root, "sdk/dist/cli.js");
  if (existsSync(cand)) return cand;
  return null;
}

const cli = findSdkCli();
if (!cli) {
  console.error(
    "icerberus SDK CLI not found. Build the platform SDK first:\n" +
      "  cd ../icerberus && pnpm --filter @icerberus/sdk build\n" +
      "Or set ICERBERUS_ROOT / ICERBERUS_SDK.",
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const result = spawnSync(process.execPath, [cli, ...args], {
  stdio: "inherit",
  env: process.env,
});
process.exit(result.status ?? 1);
