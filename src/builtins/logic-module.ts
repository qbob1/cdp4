import { popBoolean } from "../value-parsers";
import type { WordModule } from "../types";

export const logicModule: WordModule = {
  name: "core",
  register(ctx) {
    return [
      ctx.createWord({
        description: "Invert the top boolean.",
        execute(execCtx) {
          execCtx.push(!popBoolean(execCtx));
        },
        name: "not",
        stackEffect: { input: ["bool"], output: ["bool"] },
      }),
      ctx.createWord({
        description: "Logical and of top two booleans.",
        execute(execCtx) {
          const right = popBoolean(execCtx);
          const left = popBoolean(execCtx);
          execCtx.push(left && right);
        },
        name: "and",
        stackEffect: { input: ["bool", "bool"], output: ["bool"] },
      }),
      ctx.createWord({
        description: "Logical or of top two booleans.",
        execute(execCtx) {
          const right = popBoolean(execCtx);
          const left = popBoolean(execCtx);
          execCtx.push(left || right);
        },
        name: "or",
        stackEffect: { input: ["bool", "bool"], output: ["bool"] },
      }),
    ];
  },
};
