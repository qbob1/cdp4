# CDP Forth Agent Guide

Use this guide when extending the CDP Forth runtime, adding words, or wiring browser protocol features into the interpreter.

## Project intent

CDP Forth is a minimal TypeScript interpreter for browser automation over the Chrome DevTools Protocol. It should be able to attach to an existing Chrome browser with a remote debugging port available or launch a new browser session. The engine should stay small, explicit, and extensible. Avoid growing a hidden framework inside the runtime.

Read first:

- `README.md`
- `BUILD_LOG.md`

## Current architecture

Core files:

- `src/interpreter.ts`: token execution, user-defined words, module registration
- `src/tokenizer.ts`: source-to-token conversion
- `src/dictionary.ts`: registration and lookup
- `src/runtime-state.ts`: stack storage and execution context
- `src/types.ts`: runtime contracts
- `src/word-module.ts`: registration normalization
- `src/modules.ts`: dynamic local TypeScript module loading

Built-in word modules:

- `src/builtins/stack-module.ts`
- `src/builtins/math-module.ts`
- `src/builtins/logic-module.ts`
- `src/builtins/string-module.ts`
- `src/core-modules.ts`

Tests:

- `test/interpreter.test.ts`

## Design rules

- Keep interpreter concerns separate from word behavior.
- Represent invariants with types and parsers, not scattered runtime checks.
- Add browser words as modules that consume refined inputs.
- Preserve `WordModule`, `DictionaryEntry`, and `RegistrationContext` as the extension boundary.
- Reject duplicate word names by default.
- Prefer explicit artifacts and structured errors.

## How to add a new word

1. Decide whether the word belongs in an existing module or a new module.
2. If the word needs typed inputs, add or reuse parsers in `src/value-parsers.ts`.
3. Register the word through `ctx.createWord(...)`.
4. Keep the implementation small and focused on one operation.
5. Add or extend Bun tests in `test/interpreter.test.ts` or a new focused test file.
6. Run `bun test`.

## How to add browser support

Prefer this order:

1. Add runtime types for the browser references and host context.
2. Add a dedicated module for the capability area.
3. Parse stack inputs into refined browser-domain values before side effects.
4. Keep `cdp.send` as an escape hatch instead of overdesigning v1 words.

Suggested first browser modules:

- `browser-module`
- `target-module`
- `js-module`
- `dom-module`

## How dynamic local modules work

The interpreter can load local `.ts` files from a configured words directory. Those modules should export a `WordModule` as the default export or `wordModule`.

Example shape:

```ts
import type { WordModule } from "../src/types";

const exampleModule: WordModule = {
  name: "local.example",
  register(ctx) {
    return [
      ctx.createWord({
        name: "hello",
        description: "Push a greeting.",
        stackEffect: { input: [], output: ["string"] },
        execute(execCtx) {
          execCtx.push("hello");
        },
      }),
    ];
  },
};

export default exampleModule;
```

## Editing strategy

- Prefer small patches over broad rewrites.
- Avoid adding production dependencies without confirmation.
- Keep modules around 200 lines when practical.
- Update `BUILD_LOG.md` when a design or implementation milestone matters.

## Validation

After TypeScript changes, run:

```bash
bun test
```

If you add browser-facing runtime behavior, extend tests before expanding the API surface further.
