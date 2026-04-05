import type { WordModule } from "../../../src/types";
import { popNumber } from "../../../src/value-parsers";

const tripleModule: WordModule = {
  name: "fixture.triple",
  register(ctx) {
    return [
      ctx.createWord({
        description: "Multiply the top number by three.",
        execute(execCtx) {
          execCtx.push(popNumber(execCtx) * 3);
        },
        name: "triple",
        stackEffect: { input: ["n"], output: ["n"] },
      }),
    ];
  },
};

export default tripleModule;
