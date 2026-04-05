# Project Workflow

Canonical project docs live in the repository:

- `AGENTS.md`
- `agents/cdp-forth-agent-guide.md`
- `README.md`
- `BUILD_LOG.md`

Key implementation files:

- `src/interpreter.ts`
- `src/types.ts`
- `src/dictionary.ts`
- `src/modules.ts`
- `src/value-parsers.ts`
- `test/interpreter.test.ts`

Use this skill when work falls into one of these buckets:

- extend the interpreter
- add or refactor built-in words
- add local word-module loading behavior
- wire browser or CDP support into the runtime
- debug stack semantics, tokenization, registration, or typed parsing

Preferred implementation pattern:

1. Change types and parsers first when invariants change.
2. Add or update a module instead of hardcoding interpreter branches.
3. Keep state transitions explicit.
4. Add tests before broadening the public surface.
5. Run `bun test`.
