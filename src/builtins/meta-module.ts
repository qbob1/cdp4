import type { RuntimeValue, WordModule } from "../types";

function normalizeDictionaryEntries(
  entries: readonly RuntimeValue[],
): readonly RuntimeValue[] {
  return entries.map((entry) => entry);
}

export const metaModule: WordModule = {
  name: "core",
  register(ctx) {
    return [
      ctx.createWord({
        description: "Push all registered words with descriptions and stack args.",
        execute(execCtx) {
          execCtx.push(normalizeDictionaryEntries(execCtx.dictionaryEntries()));
        },
        name: "words.list",
        stackEffect: { input: [], output: ["words"] },
      }),
    ];
  },
};
