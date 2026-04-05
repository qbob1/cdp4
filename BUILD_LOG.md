# Build Log

This file is a running log of notable design and implementation decisions for CDP Forth. Its purpose is to preserve useful raw material for later social posts, demos, release notes, and project retrospectives.

## 2026-04-05

### Project framing

- Defined CDP Forth as a small, Forth-like programmable layer over the Chrome DevTools Protocol.
- Positioned the project as a direct browser-control tool for users and AI agents who do not want to adopt a larger framework immediately.
- Kept raw CDP access explicit instead of hiding protocol concepts behind a heavy object model.

### Initial scope

- Declared support targets for page automation, DOM interaction, tabs, service workers, JavaScript execution, assertions, screenshots, video capture, and visual comparisons.
- Chose `puppeteer-core` as the connection and transport layer while preserving raw protocol access through escape-hatch words.

### Runtime direction

- Specified a compact interpreter with a data stack, return stack, dictionary, and user-defined words.
- Chose a typed host boundary where browser-facing words parse stack values into richer domain types before issuing effects.
- Treated artifacts such as screenshots, videos, and visual diffs as first-class runtime outputs.

### TypeScript direction

- Locked in TypeScript as the host implementation language.
- Made TypeScript part of the design itself: explicit runtime value types, typed word contracts, and refined browser reference types.
- Added a requirement that user-extensible word packs should be authored as TypeScript modules.

### Dictionary and modules

- Added dynamic registration as a core requirement so users can drop local TypeScript modules into the project and have their words included without editing the engine.
- Chose a typed `WordModule` registration model with deterministic duplicate handling and module metadata preserved in dictionary entries.
- Kept local project module discovery as the v1 target instead of designing a larger package/plugin ecosystem up front.

### Delivery note

- The initial spec lives in `README.md`.
- This log should be appended as the project evolves so the story of the build remains easy to reconstruct later.

### Interpreter implementation

- Built the first TypeScript runtime slice with a tokenizer, dictionary, runtime state, interpreter, and reusable value parsers.
- Added core built-in modules for stack manipulation, arithmetic, logic, and string handling.
- Implemented user-defined words with `:` and `;` so scripts can extend behavior without changing the engine.

### Dynamic registration implementation

- Implemented a typed `WordModule` contract and dictionary registration path for built-in and user modules.
- Added local recursive TypeScript module discovery and runtime loading from a configured words directory.
- Kept duplicate word handling strict so registration order cannot silently shadow existing words.

### Test coverage

- Added Bun tests covering literals, core words, user-defined words, dynamic local module loading, and duplicate registration failures.
- Confirmed the interpreter slice passes with `bun test`.

### Agent enablement

- Added a repo-local `AGENTS.md` so multiple coding agents can discover the project workflow from the repository itself.
- Added `agents/cdp-forth-agent-guide.md` as the canonical implementation guide for extending the interpreter and word-module system.
- Created a home-directory agent skill that points back to the repo guidance instead of duplicating the project rules.
- Chose the repo docs as the portability layer so multiple agent environments can work from the same source of truth.

### First browser-backed script

- Added `puppeteer-core` as the first production dependency to provide browser launch and CDP transport plumbing.
- Added a browser service boundary so browser words can stay testable without requiring a live browser in unit tests.
- Implemented the first browser-facing words: `browser.launch`, `browser.launch-with`, `browser.close`, `page.goto`, `js.eval`, and `browser.ready?`.
- Added the first end-to-end example script to fetch the latest 10 Hacker News posts using CDP Forth and page-side JavaScript evaluation.
- Confirmed the live example ran successfully and returned current post titles and URLs from `https://news.ycombinator.com/newest`.

### Capture verification

- Added capture words for full-page screenshots, selector-based element screenshots, screencast start/stop, and simple waits.
- Added a live capture example that navigates to Hacker News, writes a page screenshot, writes a first-row element screenshot, and records screencast frames.
- Verified the capture flow end to end: screenshot files were written to `examples/artifacts/`, and screencast frames were written to a temporary directory.
- Fixed a stack-shape bug where `capture.start-screencast` could accidentally consume an unrelated artifact record as its options input.

### Screencast video encoding

- Updated screencast stop handling to call `ffmpeg` and encode the captured frame sequence into an `.mp4` file.
- Preserved the frame directory alongside the encoded video so debugging the raw screencast output remains possible.
- Verified the live run produced a real `recording.mp4` artifact and confirmed it with `ffprobe`.

### Example capture polish

- Updated the Hacker News capture example to inject a visible `Hello from CDP Forth` banner into the DOM before recording.
- Added staged page scrolling during capture so the recording shows motion instead of a static screen.
- Copied the final encoded video into `examples/artifacts/hn-recording.mp4` so the example output lives with the repo artifacts instead of only in a temporary directory.

### DOM animation clip

- Replaced the previous capture example with a DOM-only Star Wars-style intro rendered on `about:blank`.
- Used injected HTML and CSS to create the crawl and recorded it through the screencast pipeline instead of relying on an external video source.
- Fixed screencast encoding duration by deriving output fps from the actual capture duration when no explicit frame rate is provided.
- Verified the saved example artifact `examples/artifacts/star-wars-dom-intro.mp4` renders as a roughly 3-second clip.

### Agent syntax utility

- Added `bun run guide` as a lightweight helper for fresh agents to learn the current CDP Forth syntax and built-in word set directly from the runtime.
- Added `bun run guide --template` to print a starter TypeScript `WordModule` scaffold for extending the dictionary.
- Added a compact skill reference focused on composing Forth programs and extending the language, rather than requiring agents to absorb the full implementation details first.
- Synced the home-directory skill and the repo-local skill to point at the new guide flow.

### Dictionary introspection

- Added `words.list` so Forth programs can introspect the current dictionary from inside the runtime.
- Made the word return structured metadata including each word name, description, input args, output args, module name, and source kind.
- Updated the external guide helper to consume the same runtime metadata instead of maintaining a separate hand-built word list.
