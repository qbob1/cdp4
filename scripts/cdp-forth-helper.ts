import { moduleTemplate, renderGuide } from "../src/guide";

type Mode = "guide" | "template";

const args = new Set(Bun.argv.slice(2));
const mode: Mode = args.has("--template") ? "template" : "guide";

function print(text: string) {
  process.stdout.write(`${text}\n`);
}

async function main() {
  if (mode === "template") {
    print(moduleTemplate());
    return;
  }

  print(await renderGuide());
}

void main();
