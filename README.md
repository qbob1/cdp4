# CDP Forth

CDP Forth is a small TypeScript runtime for browser automation over Chrome DevTools Protocol concepts, with a compact stack-based language and a Bun-first CLI. It is aimed at users and agents who want to author short browser programs directly instead of adopting a larger automation framework first.

The runtime today provides:

- a Forth-like interpreter with stack words, math, logic, strings, and user-defined words
- dynamic local TypeScript word-module loading
- browser launch via `puppeteer-core`
- page navigation with `page.goto`
- JavaScript evaluation with `js.eval`
- fixed waits with `page.wait`
- page and element screenshots
- screencast capture to encoded video with `capture.start-screencast` and `capture.stop-screencast`
- CLI inspection through `cdp-forth --guide`, `cdp-forth --words`, and `cdp-forth --template`

The runtime does not yet implement the larger CDP surface described later in older design notes such as target/session orchestration, DOM query words, assertions, or visual diffing. Treat the sections below labeled as future work as roadmap material, not active API.

## Active capabilities

The current runtime is built around three layers:

1. A Forth-style interpreter with a data stack, dictionary, and user-defined words.
2. A typed host layer that parses runtime values into richer browser-facing inputs.
3. A Puppeteer-backed browser service that handles launch, navigation, evaluation, screenshots, and screencasts.

The current browser word surface is:

- `browser.launch`
- `browser.launch-with`
- `browser.ready?`
- `browser.close`
- `page.goto`
- `page.wait`
- `js.eval`
- `capture.screenshot`
- `capture.element-shot`
- `capture.start-screencast`
- `capture.stop-screencast`
- `words.list`

`capture.start-screencast` currently supports:

- a string argument for `outputPath`
- a record with `outputPath`, `outputDir`, `format`, `everyNthFrame`, `frameRate`, `width`, and `height`
- positional args for common cases: `path? width? height? frameRate?`

Screencasts are encoded with `ffmpeg`. The runtime buffers frame images in memory during capture and pipes them into `ffmpeg` when `capture.stop-screencast` runs, so no frame directory is left behind.

## Design intent

This project is intentionally narrow:

- it exposes a small language surface
- it keeps browser operations explicit
- it prefers typed parsing at the host boundary
- it uses TypeScript word modules instead of interpreter special cases
- it should feel closer to "define a few words and drive the browser directly" than to "adopt a complete testing framework"

## Agent Skill

This repo includes a portable agent skill at:

- `skills/cdp-forth-builder/SKILL.md`

Use it when an agent needs to:

- compose a CDP Forth program
- interact with a browser through CDP Forth words
- attach to an existing Chrome browser with a remote debugging port or launch a new session
- inspect the available words and stack signatures
- scaffold a new TypeScript word module
- extend the dictionary or browser capabilities

For agents that support repo-local skills, point them at:

- `skills/cdp-forth-builder/`

For Codex-style home-directory discovery, copy or sync that folder into your agent skill home. Example:

```bash
mkdir -p ~/.codex/skills
cp -R skills/cdp-forth-builder ~/.codex/skills/
```

The lightweight runtime guide is also available without the skill:

```bash
bun run guide
bun run guide --template
```

Those commands print the current language syntax, built-in words, and a starter module template.

## CLI

This package includes a CLI runner for CDP Forth programs.

From the repo during development:

```bash
bun run src/cli.ts examples/hacker-news-latest.cdp4
cat examples/hacker-news-latest.cdp4 | bun run src/cli.ts
bun run src/cli.ts --words
```

After linking it globally with Bun:

```bash
bun link
cdp-forth examples/hacker-news-latest.cdp4
cat examples/hacker-news-latest.cdp4 | cdp-forth
cdp-forth --words
cdp-forth --guide
cdp-forth --template
```

For a published package, Bun users can install it globally with:

```bash
bun add -g cdp-forth
```

This package is intended to be installed and executed with Bun. The CLI uses Bun-native runtime features and is not currently packaged as a Node-compatible bundled binary.

The CLI is intended for both:

- running a `.cdp4` file directly
- reading a program from stdin with `cdp-forth < input.cdp4`
- listing the current words with `cdp-forth --words`

## Core concepts

### Runtime

The runtime executes tokens left to right.

- Literals push values onto the stack.
- Words consume validated values and push results.
- `:` and `;` define new words.
- Control flow can remain minimal in the first version.
- Errors should report the current word, stack shape, and source span when possible.

### State model

State is explicit at the system boundary. The interpreter operates on runtime values, while browser-facing words refine those values into typed host inputs before side effects occur.

Current runtime values include:

- numbers
- strings
- booleans
- `null`
- arrays
- records
- artifact records returned by screenshot and screencast words

## Execution Model

The runtime should support two styles of operation:

- Interactive REPL
- Script execution from a file

Every word is synchronous from the language perspective, even if the host implementation awaits internally. That keeps the language surface simple for users and agents.

Internally, words should be categorized as:

- pure stack words
- state words
- protocol words
- assertion words
- capture words
- user-defined composite words

## Current browser behavior

`puppeteer-core` is used today for:

- launching a local Chrome or Chromium process
- creating a page
- navigating to a URL
- evaluating JavaScript in the page
- capturing screenshots
- starting and stopping page screencasts through CDP

The runtime currently assumes a local launched browser session. Browser attach/connect flows and raw CDP escape-hatch words are future work.

## TypeScript Host Architecture

TypeScript is part of the product design, not just an implementation choice.

The host runtime should use TypeScript to:

- encode runtime value variants as discriminated unions
- encode browser references as branded or tagged domain types
- make word signatures explicit
- parse raw stack values into refined inputs before effects occur
- make dictionary registration a typed contract

The engine should aim for a small set of core interfaces:

- `RuntimeValue`
- `Word`
- `WordModule`
- `DictionaryEntry`
- `RuntimeState`
- `ArtifactRecord`

At a high level:

- the interpreter only knows how to resolve tokens to dictionary entries
- the dictionary only knows how to register and look up words
- word modules provide typed word definitions and optional boot hooks
- protocol adapters remain behind typed host interfaces

This separation matters because users should be able to add new words without editing the engine itself.

## Dictionary Design

The standard dictionary should remain small and orthogonal.

The dictionary must support both:

- built-in words shipped by the engine
- dynamically registered words provided by user TypeScript modules

### Dynamic Word Registration

The module system should make user extension a first-class path.

Requirements:

- users can add a TypeScript module in a configured words directory
- the engine discovers modules without requiring edits to core source files
- each module exports a typed registration contract
- loaded modules can register one or more words
- collisions are reported deterministically
- module loading order is stable and explicit

The engine should support at least these sources:

- built-in core modules
- local project modules
- optionally named packages later

Recommended registration shape:

```ts
export interface WordModule {
  readonly name: string;
  register(ctx: RegistrationContext): DictionaryEntry[];
}
```

Each `DictionaryEntry` should include:

- word name
- stack effect metadata
- short description
- implementation function
- source module metadata

This lets the runtime expose introspection and avoid opaque word injection.

### Module Discovery

The engine should discover modules from a configured location such as:

- `./words/**/*.ts`
- `./modules/**/*.ts`

The exact path can be finalized later, but the behavior should be:

1. discover candidate modules
2. load them through a supported TypeScript execution path
3. validate the exported registration contract
4. register words into the dictionary
5. fail with a structured error if a module is invalid

For v1, dynamic registration should favor simplicity over plugin-system complexity. Local modules are enough.

### Dictionary Namespacing

Words should remain globally invokable, but the dictionary should still preserve source-module metadata so the runtime can:

- explain where a word came from
- detect duplicate definitions
- optionally support qualified lookup later

If two modules register the same word name, the engine should not silently pick one. It should either:

- reject startup
- or require an explicit override policy

The default should be rejection.

### Stack Words

Examples:

- `dup`
- `drop`
- `swap`
- `over`
- `rot`
- `nip`
- `tuck`

### Definition Words

Examples:

- `:`
- `;`
- `constant`
- `variable`
- `value`

### Structured Data Words

Examples:

- `[]`
- `{}`
- `push`
- `assoc`
- `get`
- `keys`

### Browser lifecycle words

Implemented:

- `browser.launch`
- `browser.launch-with`
- `browser.ready?`
- `browser.close`

### Navigation and page words

Implemented:

- `page.goto`
- `page.wait`

### JavaScript execution words

Implemented:

- `js.eval`

### Capture words

Implemented:

- `capture.screenshot`
- `capture.element-shot`
- `capture.start-screencast`
- `capture.stop-screencast`

`capture.start-screencast` supports:

- `"clip.mp4" capture.start-screencast`
- `"clip.mp4" 1280 720 capture.start-screencast`
- `"clip.mp4" 1280 720 30 capture.start-screencast`
- a record built through `js.eval`

Not yet implemented:

- browser connect/attach words
- DOM query/action words
- worker/session management words
- assertion words
- visual diff words
- raw `cdp.send`

### Escape Hatch Words

Planned, not yet implemented:

- `cdp.send`
- `cdp.on`
- `cdp.off`

Raw CDP escape-hatch words are still part of the design intent, but they are not available in the current runtime.

## Key Capability Areas

### 1. Session Capture

The system should support two capture modes:

- still image capture
- streaming / recorded video capture

Still capture requirements:

- full-page screenshot
- viewport screenshot
- element screenshot
- configurable image format and quality

Video capture requirements:

- start and stop a recording stream
- bind recording to a page or target
- surface output path / artifact id
- expose frame timestamps when available

The spec should not assume the Chrome DevTools Protocol alone solves all video capture details elegantly. The implementation may need a host-side recorder built on top of page frames or media stream APIs. The language only needs a consistent capture abstraction.

### 2. DOM Interaction

DOM words should work with explicit element references rather than repeating selectors everywhere.

Expected flow:

1. Resolve selector into an `ElementRef`
2. Operate on the element
3. Reuse the refined handle across later words

Selectors in v1 can be:

- CSS selectors
- text selectors if implemented as a host utility word

DOM interactions should include:

- click
- type
- focus / blur
- read text / html / attributes
- measure layout box
- wait for presence or visibility

### 3. Tabs and Service Workers

Target management is a core part of CDP Forth, not an afterthought.

The runtime should expose:

- tab creation
- tab listing
- tab activation and closure
- attaching to dedicated workers and service workers
- reading target metadata

Targets should be typed by kind:

- page
- iframe target if exposed
- worker
- service worker
- shared worker
- browser

### 4. JavaScript Execution

JS execution must be first-class.

Required modes:

- evaluate an expression in a page realm
- call a function with arguments
- return by value when possible
- return handles when object identity matters
- release handles explicitly

This surface should map closely to `Runtime.evaluate` and `Runtime.callFunctionOn`, even if wrapped with higher-level words.

### 5. Assertions

Assertions should operate on refined values and produce structured failures.

Failure output should include:

- assertion word
- actual value
- expected value or predicate
- source location if available
- optional artifact references such as screenshot-on-failure

Assertions should be usable both for:

- test-like scripts
- agent guardrails during interactive sessions

### 6. Visual Comparisons

Visual comparison should be built around stable artifacts and deterministic configuration.

Required concepts:

- baseline image
- candidate image
- diff image
- threshold / tolerance
- comparison region

Expected operations:

- capture an element or page
- compare against a baseline
- produce a pass/fail result plus diff artifact

This should work for:

- full page snapshots
- element-specific snapshots

## Suggested Syntax

The syntax should stay small and predictable.

Example definitions:

```forth
: open-example
  "https://example.com" page.goto ;

: hero
  "main .hero" dom.query ;

: hero-should-be-visible
  hero assert.visible ;
```

Example raw CDP usage:

```forth
"Page.enable" {} cdp.send
"Runtime.enable" {} cdp.send
```

Example JS evaluation:

```forth
"document.title" js.eval
"return document.body.innerText" js.call
```

Example element workflow:

```forth
"button[type=submit]" dom.query
dup assert.visible
dom.click
```

Example visual comparison:

```forth
"#checkout-summary" dom.query
"checkout-summary" visual.compare
```

## Parsing and Type Refinement

Host code should not allow protocol words to accept arbitrary stack junk and fail deep in execution. Each word must parse its inputs into domain types at the boundary.

Examples:

- `page.goto` should accept a validated `UrlString`, not any raw string.
- `target.attach` should accept a `TargetRef`, not an arbitrary record.
- `visual.threshold` should accept a bounded numeric type.
- `dom.query` should return an `ElementRef | NullValue`, or a dedicated result type if absence must be explicit.

Recommended implementation pattern:

1. Parse stack value
2. Refine into a domain type
3. Execute the effect
4. Push a typed result value

This is also how third-party TypeScript word modules should be written. User modules should receive parsed runtime helpers and return typed results, rather than reaching into unstructured interpreter internals.

## Error Model

Errors should be structured by class:

- parse error
- stack underflow
- type refinement error
- protocol error
- timeout
- assertion failure
- visual diff failure

Every error should preserve:

- current word
- source position if available
- stack snapshot summary
- underlying CDP method or event when relevant

## Artifacts

Artifacts should be first-class runtime outputs.

Artifact kinds:

- screenshot
- video
- trace log
- visual diff
- assertion failure bundle

Each artifact should have:

- stable id
- file path or storage handle
- metadata
- originating target/session
- timestamp

## Implementation status

Implemented slices:

### Slice 1: TypeScript runtime skeleton

- tokenizer
- interpreter
- dictionary
- stack, math, logic, and string words
- user-defined words

### Slice 2: Dynamic module registration

- `WordModule` contract
- dictionary registration API
- local module discovery
- duplicate word conflict handling

### Slice 3: Browser page automation

- `browser.launch`
- `browser.launch-with`
- `browser.ready?`
- `browser.close`
- `page.goto`
- `js.eval`
- `page.wait`

### Slice 4: Capture

- `capture.screenshot`
- `capture.element-shot`
- `capture.start-screencast`
- `capture.stop-screencast`
- `ffmpeg` video encoding on stop

Future slices:

- browser connect/attach flows
- raw `cdp.send`
- DOM query and interaction words
- assertions
- visual diffing
- broader target/session support
- thresholds and result reporting

### Slice 8: Targets Beyond Pages

- tab management
- worker attachment
- service worker inspection
- video recording abstraction

## Open Design Questions

- Should local TypeScript word modules be executed through Bun directly in v1, or compiled ahead of time?
- Should selectors be a plain string convention in v1, or a tagged selector type?
- Should missing DOM nodes push `null`, `false`, or a result object?
- Should assertions throw immediately, or support soft-failure accumulation?
- Should video recording be specified as best-effort in v1 due to backend variability?
- Should events be exposed as logs, streams, callbacks, or polling words?
- How much control flow belongs in the language before scripts become hard to reason about?

## Recommended v1 Position

To keep the first implementation small:

- implement the host in TypeScript from day one
- make page automation the priority
- keep the standard library tiny
- support local dynamic word registration before building a larger plugin story
- add `cdp.send` later as the main low-level escape hatch
- treat video as an abstraction with pluggable backend details
- keep visual comparison artifact-based and deterministic
- let users define higher-level words instead of baking them into the core

## Example current script

```forth
browser.launch
"about:blank" page.goto drop
"document.body.innerHTML='<main><h1>Hello</h1><p>CDP Forth</p></main>'" js.eval drop
"/abs/path/demo.mp4" 1280 720 30 capture.start-screencast drop
2000 page.wait
"/abs/path/demo.png" capture.screenshot drop
capture.stop-screencast drop
browser.close
```

That script illustrates the current shape:

- a tiny base language
- page control through a few browser words
- JavaScript-driven rendering
- screenshots and encoded video artifacts in the same runtime

## Next Spec Artifacts

The next documents worth adding after this one are:

- word dictionary reference
- TypeScript runtime and module contract spec
- runtime value and type model
- artifact format spec
- failure reporting spec
- transport / adapter design for `puppeteer-core`
