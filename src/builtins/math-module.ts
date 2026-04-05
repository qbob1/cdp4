import { popNumber } from "../value-parsers";
import type { WordModule } from "../types";

function binaryNumberWord(
  name: string,
  description: string,
  operation: (left: number, right: number) => number | boolean,
) {
  return {
    description,
    execute(execCtx) {
      const right = popNumber(execCtx);
      const left = popNumber(execCtx);
      execCtx.push(operation(left, right));
    },
    name,
    stackEffect: { input: ["n", "n"], output: ["n"] },
  } as const;
}

export const mathModule: WordModule = {
  name: "core",
  register(ctx) {
    return [
      ctx.createWord(
        binaryNumberWord("+", "Add the top two numbers.", (left, right) => left + right),
      ),
      ctx.createWord(
        binaryNumberWord("-", "Subtract the top number from the next.", (left, right) => left - right),
      ),
      ctx.createWord(
        binaryNumberWord("*", "Multiply the top two numbers.", (left, right) => left * right),
      ),
      ctx.createWord(
        binaryNumberWord("/", "Divide the next number by the top.", (left, right) => left / right),
      ),
      ctx.createWord(
        binaryNumberWord("=", "Compare the top two numbers.", (left, right) => left === right),
      ),
    ];
  },
};
