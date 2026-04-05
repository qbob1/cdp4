import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createInterpreter, createPuppeteerHostServices } from "../src/index";

async function main() {
  const artifactsDir = path.join(process.cwd(), "examples/artifacts");
  await mkdir(artifactsDir, { recursive: true });

  const source = await Bun.file(
    path.join(import.meta.dir, "hacker-news-capture.forth"),
  ).text();

  const interpreter = await createInterpreter([], {
    services: createPuppeteerHostServices(),
  });

  const stack = await interpreter.execute(source, "hacker-news-capture.forth");
  console.log(JSON.stringify(stack, null, 2));
}

void main();
