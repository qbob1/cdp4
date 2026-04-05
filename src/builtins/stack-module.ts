import { popValue } from "../value-parsers";
import type { WordModule } from "../types";

export const stackModule: WordModule = {
  name: "core",
  register(ctx) {
    return [
      ctx.createWord({
        description: "Duplicate the top stack value.",
        execute(execCtx) {
          execCtx.push(popValue(execCtx));
          execCtx.push(execCtx.stack.at(-1) as typeof execCtx.stack[number]);
        },
        name: "dup",
        stackEffect: { input: ["a"], output: ["a", "a"] },
      }),
      ctx.createWord({
        description: "Drop the top stack value.",
        execute(execCtx) {
          popValue(execCtx);
        },
        name: "drop",
        stackEffect: { input: ["a"], output: [] },
      }),
      ctx.createWord({
        description: "Swap the top two stack values.",
        execute(execCtx) {
          const first = popValue(execCtx);
          const second = popValue(execCtx);
          execCtx.push(first);
          execCtx.push(second);
        },
        name: "swap",
        stackEffect: { input: ["a", "b"], output: ["b", "a"] },
      }),
      ctx.createWord({
        description: "Copy the second stack value to the top.",
        execute(execCtx) {
          const first = popValue(execCtx);
          const second = popValue(execCtx);
          execCtx.push(second);
          execCtx.push(first);
          execCtx.push(second);
        },
        name: "over",
        stackEffect: { input: ["a", "b"], output: ["a", "b", "a"] },
      }),
    ];
  },
};
