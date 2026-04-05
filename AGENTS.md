# Agent Instructions

This repository is building a small TypeScript Forth-like runtime over the Chrome DevTools Protocol.

Before making changes:

- Read `README.md` for the product and runtime spec.
- Read `agents/cdp-forth-agent-guide.md` for implementation workflow and file ownership guidance.

Working rules:

- Use TypeScript for runtime and word-module code.
- Keep the interpreter small and data-oriented.
- Prefer reusable parsers and typed contracts over ad hoc validation.
- Add words through modules and dictionary registration, not interpreter special cases.
- Preserve dynamic local TypeScript word-module loading.
- Run `bun test` after modifying `.ts` files.

Current implementation entry points:

- `src/interpreter.ts`
- `src/types.ts`
- `src/modules.ts`
- `test/interpreter.test.ts`
