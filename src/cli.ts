import { readFile } from "node:fs/promises";
import path from "node:path";
import { createPuppeteerHostServices } from "./browser/puppeteer-browser-service";
import { renderGuide, moduleTemplate, getWordEntries } from "./guide";
import { createInterpreter } from "./interpreter";

export type CliCommand =
  | { readonly kind: "guide" }
  | { readonly kind: "help" }
  | { readonly kind: "run"; readonly origin: string; readonly sourcePath?: string }
  | { readonly kind: "template" }
  | { readonly kind: "words" };

export function parseCliArgs(args: readonly string[]): CliCommand {
  const [first] = args;

  if (first === "--help" || first === "-h") {
    return { kind: "help" };
  }

  if (first === "--guide") {
    return { kind: "guide" };
  }

  if (first === "--template") {
    return { kind: "template" };
  }

  if (first === "--words") {
    return { kind: "words" };
  }

  if (first === undefined || first === "-") {
    return { kind: "run", origin: "stdin" };
  }

  return {
    kind: "run",
    origin: first,
    sourcePath: first,
  };
}

function usage() {
  return [
    "Usage:",
    "  cdp-forth <file>",
    "  cdp-forth -",
    "  cdp-forth < stdin",
    "  cdp-forth --words",
    "  cdp-forth --guide",
    "  cdp-forth --template",
  ].join("\n");
}

async function readProgram(command: Extract<CliCommand, { kind: "run" }>) {
  if (command.sourcePath === undefined) {
    return {
      origin: command.origin,
      source: await Bun.stdin.text(),
    };
  }

  return {
    origin: command.sourcePath,
    source: await readFile(path.resolve(command.sourcePath), "utf8"),
  };
}

export async function runCli(args: readonly string[]) {
  const command = parseCliArgs(args);

  if (command.kind === "help") {
    process.stdout.write(`${usage()}\n`);
    return;
  }

  if (command.kind === "guide") {
    process.stdout.write(`${await renderGuide()}\n`);
    return;
  }

  if (command.kind === "template") {
    process.stdout.write(`${moduleTemplate()}\n`);
    return;
  }

  if (command.kind === "words") {
    process.stdout.write(`${JSON.stringify(await getWordEntries(), null, 2)}\n`);
    return;
  }

  const program = await readProgram(command);
  const interpreter = await createInterpreter([], {
    services: createPuppeteerHostServices(),
  });
  const stack = await interpreter.execute(program.source, program.origin);
  process.stdout.write(`${JSON.stringify(stack, null, 2)}\n`);
}

if (import.meta.main) {
  void runCli(Bun.argv.slice(2)).catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });
}
