# CDP Forth

CDP Forth is a small, programmable layer over the Chrome DevTools Protocol for users and AI agents who want direct browser control without adopting a larger browser automation framework first.

The system is intentionally narrow:

- It exposes a compact Forth-like runtime.
- It is implemented in TypeScript.
- It uses `puppeteer-core` for connection and transport.
- It keeps protocol access explicit instead of hiding the Chrome DevTools Protocol behind a large object model.
- It lets users define new words as their workflow becomes clearer.
- It can attach to an existing Chrome browser with a remote debugging port available or launch a new browser session.

## Goals

- Provide a minimal stack-based language for browser automation.
- Make Chrome DevTools Protocol operations composable for both humans and agents.
- Support direct interaction with pages, frames, workers, and tabs.
- Capture browser sessions as screenshots and video streams.
- Allow JS execution, assertions, and visual comparisons.
- Preserve low-level access so advanced users can still reach raw CDP domains and commands.

## Non-goals

- Replacing Playwright or full Puppeteer ergonomics.
- Creating a large standard library up front.
- Hiding protocol concepts such as targets, sessions, realms, and domains.
- Solving distributed test orchestration in the first version.

## Product Shape

The first version is a small runtime with three layers:

1. A Forth-style interpreter with a data stack, return stack, dictionary, and user-defined words.
2. A typed host layer that parses stack values into richer domain types before issuing commands.
3. A Chrome DevTools Protocol adapter built on `puppeteer-core` and raw protocol sessions.

The host implementation should be TypeScript-first:

- runtime state and values should have explicit TypeScript domain types
- word inputs should be parsed into refined types at the engine boundary
- third-party word packs should be authored as TypeScript modules
- the build should emit a small CLI and library surface

The runtime should feel closer to:

- "define a few words and drive the browser directly"

than to:

- "adopt a complete testing framework and its lifecycle"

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
bun run src/cli.ts examples/hacker-news-latest.forth
cat examples/hacker-news-latest.forth | bun run src/cli.ts
bun run src/cli.ts --words
```

After linking it globally with Bun:

```bash
bun link
cdp-forth examples/hacker-news-latest.forth
cat examples/hacker-news-latest.forth | cdp-forth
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

- running a `.forth` file directly
- reading a program from stdin with `cdp-forth < input.forth`
- listing the current words with `cdp-forth --words`

## Core Concepts

### Runtime

The runtime executes tokens left to right.

- Literals push values onto the stack.
- Words consume validated values and push results.
- `:` and `;` define new words.
- Control flow can remain minimal in the first version.
- Errors should report the current word, stack shape, and source span when possible.

### State Model

State should be explicit and typed at the system boundary. The interpreter operates on runtime values, but browser-facing words must refine those values into domain objects before use.

Proposed runtime state:

- data stack
- return stack
- dictionary
- current browser connection
- target registry
- session registry
- handle registry
- capture registry
- assertion context

### Value Model

The stack should support a small number of first-class values:

- numbers
- strings
- booleans
- byte buffers
- arrays
- maps / records
- browser references
- DOM / remote object handles
- image references
- stream references

Browser references should not be unstructured ids. They should be refined into types such as:

- `BrowserRef`
- `TargetRef`
- `SessionRef`
- `FrameRef`
- `ExecutionContextRef`
- `RemoteObjectRef`
- `ElementRef`
- `WorkerRef`
- `CaptureRef`

This keeps illegal states harder to construct and avoids scattered validation.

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

## Connection and Protocol

`puppeteer-core` should be used for:

- launching Chromium when needed
- connecting to an existing browser websocket endpoint
- obtaining underlying CDP sessions

The design should still preserve raw Chrome DevTools Protocol access.

Required connection modes:

- connect to an existing Chrome browser with a remote debugging websocket endpoint or debugging port available
- connect to existing Chrome / Chromium via websocket
- launch a local browser process
- attach to an existing target

Required protocol capabilities:

- send arbitrary Chrome DevTools Protocol commands
- subscribe to protocol events
- route events into named streams or logs
- expose target/session lifecycle to the language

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

### Browser Lifecycle Words

Examples:

- `browser.launch`
- `browser.connect`
- `browser.close`
- `browser.version`

### Target and Session Words

Examples:

- `targets`
- `target.new-page`
- `target.attach`
- `target.activate`
- `target.close`
- `sessions`
- `session.send`
- `session.on`

### Navigation and Page Words

Examples:

- `page.goto`
- `page.reload`
- `page.url`
- `page.title`
- `page.content`
- `page.back`
- `page.forward`

### DOM Words

Examples:

- `dom.query`
- `dom.query-all`
- `dom.closest`
- `dom.text`
- `dom.html`
- `dom.attr`
- `dom.prop`
- `dom.click`
- `dom.type`
- `dom.focus`
- `dom.blur`
- `dom.scroll-into-view`
- `dom.bounds`

### JavaScript Execution Words

Examples:

- `js.eval`
- `js.call`
- `js.await`
- `js.handle`
- `js.release`

### Worker Words

Examples:

- `workers`
- `worker.attach`
- `worker.eval`
- `service-workers`

### Capture Words

Examples:

- `capture.screenshot`
- `capture.element-shot`
- `capture.start-video`
- `capture.stop-video`
- `capture.frames`

### Assertion Words

Examples:

- `assert.true`
- `assert.false`
- `assert.eq`
- `assert.contains`
- `assert.visible`
- `assert.hidden`
- `assert.text`
- `assert.attr`

### Visual Comparison Words

Examples:

- `visual.baseline`
- `visual.compare`
- `visual.diff`
- `visual.threshold`

### Escape Hatch Words

Examples:

- `cdp.send`
- `cdp.on`
- `cdp.off`

These are important. If the minimal dictionary is missing a capability, users must still be able to reach the raw Chrome DevTools Protocol directly.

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

## Initial Implementation Slices

The project should be built in narrow vertical slices.

### Slice 1: TypeScript Runtime Skeleton

- TypeScript project setup
- tokenizer
- interpreter
- dictionary
- stack words
- user-defined words

### Slice 2: Dynamic Module Registration

- `WordModule` contract
- dictionary registration API
- local module discovery
- startup-time registration validation
- duplicate word conflict handling

### Slice 3: Browser Connection

- `browser.launch`
- `browser.connect`
- `cdp.send`
- target listing

### Slice 4: Page and JS

- `page.goto`
- `js.eval`
- `js.call`
- simple handle management

### Slice 5: DOM

- `dom.query`
- `dom.click`
- `dom.type`
- `dom.text`
- `assert.visible`

### Slice 6: Capture

- `capture.screenshot`
- `capture.element-shot`
- baseline artifact management

### Slice 7: Visual Diff

- `visual.compare`
- `visual.diff`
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
- preserve `cdp.send` as the main escape hatch
- treat video as an abstraction with pluggable backend details
- keep visual comparison artifact-based and deterministic
- let users define higher-level words instead of baking them into the core

## Example v1 Script

```forth
browser.launch
"https://example.com" page.goto

": cta \"a.more-information\" dom.query ;" eval

cta
dup assert.visible
"More information" assert.text
capture.element-shot
"cta-baseline" visual.compare
```

That script illustrates the intended shape:

- a tiny base language
- typed browser words
- user-defined composition
- assertions and artifacts integrated into the same runtime

## Next Spec Artifacts

The next documents worth adding after this one are:

- word dictionary reference
- TypeScript runtime and module contract spec
- runtime value and type model
- artifact format spec
- failure reporting spec
- transport / adapter design for `puppeteer-core`
