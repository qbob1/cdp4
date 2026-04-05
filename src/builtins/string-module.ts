import { popString, popValue } from "../value-parsers";
import type { WordModule } from "../types";

export const stringModule: WordModule = {
  name: "core",
  register(ctx) {
    return [
      ctx.createWord({
        description: "Concatenate the top two strings.",
        execute(execCtx) {
          const right = popString(execCtx);
          const left = popString(execCtx);
          execCtx.push(left + right);
        },
        name: "string.concat",
        stackEffect: { input: ["string", "string"], output: ["string"] },
      }),
      ctx.createWord({
        description: "Convert the top value to a string.",
        execute(execCtx) {
          execCtx.push(String(popValue(execCtx)));
        },
        name: ">string",
        stackEffect: { input: ["a"], output: ["string"] },
      }),
    ];
  },
};
