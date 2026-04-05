import { readdir } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ModuleLoadError } from "./errors";
import type { WordModule } from "./types";

async function collectTypeScriptFiles(rootDir: string): Promise<readonly string[]> {
  const entries = await readdir(rootDir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const absolutePath = path.join(rootDir, entry.name);
      if (entry.isDirectory()) {
        return collectTypeScriptFiles(absolutePath);
      }

      return absolutePath.endsWith(".ts") ? [absolutePath] : [];
    }),
  );

  return files.flat().sort();
}

function getWordModule(candidate: unknown, filePath: string): WordModule {
  if (
    candidate !== null &&
    typeof candidate === "object" &&
    "name" in candidate &&
    "register" in candidate &&
    typeof candidate.name === "string" &&
    typeof candidate.register === "function"
  ) {
    return candidate as WordModule;
  }

  throw new ModuleLoadError(`Invalid word module: ${filePath}`);
}

export async function loadWordModules(rootDir: string): Promise<readonly WordModule[]> {
  const files = await collectTypeScriptFiles(rootDir);
  const modules = await Promise.all(
    files.map(async (filePath) => {
      const loaded = await import(pathToFileURL(filePath).href);
      return getWordModule(loaded.default ?? loaded.wordModule, filePath);
    }),
  );

  return modules;
}
