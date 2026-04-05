import { readFile } from "node:fs/promises";
import path from "node:path";
import { createInterpreter, createPuppeteerHostServices } from "../src/index";

async function main() {
  const scriptPath = path.join(import.meta.dir, "hacker-news-latest.forth");
  const source = await readFile(scriptPath, "utf8");
  const interpreter = await createInterpreter([], {
    services: createPuppeteerHostServices(),
  });

  const stack = await interpreter.execute(source, scriptPath);
  const latestPosts = stack.at(-1);

  console.log(JSON.stringify(latestPosts, null, 2));
}

void main();
