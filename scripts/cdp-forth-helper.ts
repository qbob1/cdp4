import { createInterpreter } from "../src/interpreter";

type Mode = "guide" | "template";

const args = new Set(Bun.argv.slice(2));
const mode: Mode = args.has("--template") ? "template" : "guide";

function print(text: string) {
  process.stdout.write(`${text}\n`);
}

function moduleTemplate() {
  return `import type { WordModule } from "../src/types";
import { popString } from "../src/value-parsers";

const exampleModule: WordModule = {
  name: "local.example",
  register(ctx) {
    return [
      ctx.createWord({
        name: "string.echo",
        description: "Pop a string and push it back with a prefix.",
        stackEffect: { input: ["string"], output: ["string"] },
        execute(execCtx) {
          const value = popString(execCtx);
          execCtx.push(\`echo:\${value}\`);
        },
      }),
    ];
  },
};

export default exampleModule;
`;
}

function syntaxGuide() {
  return [
    "# CDP Forth quick guide",
    "",
    "## Syntax",
    '- Numbers push directly: `1 2 3`',
    '- Strings use double quotes on one line: `"hello"`',
    "- Booleans: `true false`",
    '- Words execute left to right: `1 2 +`',
    '- Define new words with `:` and `;`: `: square dup * ;`',
    '- Comments start with `\\` and run to end of line',
    "",
    "## Composition examples",
    "`1 2 dup * +`",
    "`: square dup * ; 4 square`",
    '`browser.launch "https://news.ycombinator.com/newest" page.goto`',
    '`"document.title" js.eval`',
    "",
    "## Browser words",
    "- Browser features are provided by host services, not by the interpreter alone.",
    "- Current browser-focused words include launch, navigation, JS eval, screenshots, screencast start/stop, and waits.",
    "",
    "## Extension model",
    "- Add built-in behavior as a `WordModule`.",
    "- Register words through `ctx.createWord(...)`.",
    "- Keep parsing in reusable helpers like `src/value-parsers.ts`.",
    "- For local project extension, load `.ts` modules via the configured words directory.",
    "",
    "## Module template",
    "Run `bun run guide --template` to print a starter module.",
    "",
  ].join("\n");
}

async function printGuide() {
  const interpreter = await createInterpreter();
  const [entries] = (await interpreter.execute("words.list")) as readonly [
    readonly {
      readonly description: string;
      readonly input: readonly string[];
      readonly name: string;
      readonly output: readonly string[];
    }[],
  ];
  const lines = entries
    .map(
      (entry) =>
        `- \`${entry.name}\`: ${entry.description} (${entry.input.join(" ")} -- ${entry.output.join(" ")})`,
    )
    .sort((left, right) => left.localeCompare(right));

  print(syntaxGuide());
  print("## Current built-in words");
  print(lines.join("\n"));
  print("");
  print("## Next step");
  print(
    "Read `skills/cdp-forth-builder/references/forth-syntax-and-extension.md` for a compact reference and `bun run guide --template` for a module scaffold.",
  );
}

async function main() {
  if (mode === "template") {
    print(moduleTemplate());
    return;
  }

  await printGuide();
}

void main();
