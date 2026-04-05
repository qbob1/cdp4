import { chmod, mkdir, rm } from "node:fs/promises";
import path from "node:path";

const rootDir = process.cwd();
const distDir = path.join(rootDir, "dist");

async function build() {
  await rm(distDir, { force: true, recursive: true });
  await mkdir(distDir, { recursive: true });

  const result = await Bun.build({
    entrypoints: [
      path.join(rootDir, "src/cli-bin.ts"),
      path.join(rootDir, "src/index.ts"),
    ],
    format: "esm",
    naming: {
      entry: "[dir]/[name].js",
    },
    outdir: distDir,
    sourcemap: "none",
    target: "bun",
  });

  if (!result.success) {
    for (const log of result.logs) {
      console.error(log);
    }
    process.exit(1);
  }

  const cliPath = path.join(distDir, "cli.js");
  const cliEntry = path.join(distDir, "cli-bin.js");
  await Bun.write(
    cliPath,
    `#!/usr/bin/env bun\n${await Bun.file(cliEntry).text()}`,
  );
  await rm(cliEntry, { force: true });
  await chmod(cliPath, 0o755);
}

void build();
