---
name: cdp-forth-builder
description: Build, extend, and debug CDP Forth programs and the TypeScript word-module system. Use when an agent needs to compose a Forth script, interact with a browser through Chrome DevTools Protocol words, attach to a Chrome browser with a remote debugging port available, launch a new browser session, understand the available words and syntax, scaffold a new word module, or extend dynamic dictionary registration and browser capabilities in this repository.
---

# CDP Forth Builder

Read the project guidance before editing code:

- `AGENTS.md`
- `agents/cdp-forth-agent-guide.md`
- `README.md`
- `skills/cdp-forth-builder/references/forth-syntax-and-extension.md`

Use this workflow:

1. Run `cdp-forth --guide` or `bun run guide` if you need the current syntax and word list.
2. Run `cdp-forth --words` if you need a machine-readable dump of all words, descriptions, and stack args.
3. Run `cdp-forth --template` or `bun run guide --template` if you need a starter TypeScript word module.
4. Use `cdp-forth <file>` or `cdp-forth < stdin` when the user wants to run a Forth program directly.
5. Read the repo agent guide and confirm which layer you are changing.
6. Keep interpreter logic small and generic.
7. Add behavior through typed word modules and dictionary registration when possible.
8. Reuse or add value parsers instead of scattering validation.
9. Extend tests with the code change.
10. Run `bun test` after modifying `.ts` files.

Project expectations:

- Use TypeScript for runtime and word-module code.
- Preserve dynamic local TypeScript module loading.
- Reject duplicate word registrations unless the project explicitly changes that policy.
- Keep `cdp.send` and low-level protocol access available as the escape hatch when browser support expands.
- Update `BUILD_LOG.md` when a milestone or design decision is worth preserving.

CLI use:

- Use `cdp-forth <file>` to run a script file.
- Use `cdp-forth < stdin` to run a piped program.
- Use `cdp-forth --words` to inspect the dictionary.
- Use `cdp-forth --guide` to get the syntax and examples.

Read `skills/cdp-forth-builder/references/project-workflow.md` if you need a compact file map and `skills/cdp-forth-builder/references/forth-syntax-and-extension.md` if you need the language and extension reference.
