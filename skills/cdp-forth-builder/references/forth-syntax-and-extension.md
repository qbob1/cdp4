# Forth Syntax And Extension

Use this reference when you need to write a CDP Forth program quickly, interact with a browser through the Chrome DevTools Protocol, or extend the dictionary without reading the full implementation.

## Writing a program

The language is stack-based and runs tokens left to right.

- Numbers push directly: `1 2 3`
- Strings use double quotes on one line: `"hello"`
- Booleans are `true` and `false`
- Words consume values from the stack and may push new ones
- Comments start with `\` and continue to the end of the line

Define a word with `:` and `;`:

```forth
: square
  dup * ;

4 square
```

Simple browser example:

```forth
browser.launch
"https://news.ycombinator.com/newest" page.goto
"document.title" js.eval
browser.close
```

This runtime is intended to support both:

- attaching to an existing Chrome browser with a remote debugging port available
- launching a new browser session

## Current useful words

Core stack:

- `dup`
- `drop`
- `swap`
- `over`

Math and logic:

- `+`
- `-`
- `*`
- `/`
- `=`
- `and`
- `or`
- `not`

Strings:

- `string.concat`
- `>string`

Browser and capture:

- `browser.launch`
- `browser.launch-with`
- `browser.close`
- `browser.ready?`
- `page.goto`
- `page.wait`
- `js.eval`
- `capture.screenshot`
- `capture.element-shot`
- `capture.start-screencast`
- `capture.stop-screencast`
- `words.list`

## Extending the dictionary

Create a TypeScript module that exports a `WordModule`.

```ts
import type { WordModule } from "../src/types";
import { popString } from "../src/value-parsers";

const exampleModule: WordModule = {
  name: "local.example",
  register(ctx) {
    return [
      ctx.createWord({
        name: "string.echo",
        description: "Pop a string and push it back with a prefix.",
        stackEffect: { input: ["string"], output: ["string"] },
        execute(execCtx) {
          const value = popString(execCtx);
          execCtx.push(`echo:${value}`);
        },
      }),
    ];
  },
};

export default exampleModule;
```

Rules:

- Add behavior through modules, not interpreter special cases.
- Reuse or add parsers in `src/value-parsers.ts` when invariants matter.
- Keep duplicate word names invalid unless the project explicitly changes that rule.
- Add tests and run `bun test` after TypeScript changes.

## Utility

Run:

```bash
cdp-forth --guide
bun run guide
```

That prints the current syntax guide plus the built-in words directly from the runtime.

Run:

```bash
cdp-forth --words
```

That prints the current dictionary as structured JSON.

Inside a Forth program, run:

```forth
words.list
```

That pushes an array of word records with `name`, `description`, `input`, `output`, `moduleName`, and `sourceKind`.

Run:

```bash
cdp-forth --template
bun run guide --template
```

That prints a starter TypeScript word-module template.

Run a file directly:

```bash
cdp-forth examples/hacker-news-latest.forth
```

Run from stdin:

```bash
cat examples/hacker-news-latest.forth | cdp-forth
```

Install the CLI globally on a Bun-based machine from the repo root:

```bash
bun link
```

After publishing, Bun users can install it globally with:

```bash
bun add -g cdp-forth
```
