import path from "node:path";
import { describe, expect, test } from "bun:test";
import { DuplicateWordError } from "../src/errors";
import { createInterpreter } from "../src/interpreter";
import type { HostServices, RuntimeValue, WordModule } from "../src/types";

function createFakeBrowserServices(): HostServices {
  let currentUrl = "";

  return {
    browser: {
      async close() {},
      async evaluate(source: string): Promise<RuntimeValue> {
        if (source === "globalThis.location.href") {
          return currentUrl;
        }

        if (source === "[1, 2, 3]") {
          return [1, 2, 3];
        }

        return `evaluated:${source}`;
      },
      async goto(url: string) {
        currentUrl = url;
        return currentUrl;
      },
      isReady() {
        return true;
      },
      async screenshot(path = "/tmp/page.png") {
        return { kind: "page-screenshot", path };
      },
      async screenshotElement(selector: string, path = "/tmp/element.png") {
        return { kind: "element-screenshot", path, selector };
      },
      async startScreencast(options = {}) {
        return { kind: "screencast", options, path: "/tmp/recording.mp4", started: true };
      },
      async stopScreencast() {
        return {
          frameCount: 3,
          kind: "screencast",
          path: "/tmp/recording.mp4",
          stopped: true,
        };
      },
      async wait() {},
      async launch() {},
    },
  };
}

describe("Interpreter", () => {
  test("executes literals and core stack/math words", async () => {
    const interpreter = await createInterpreter();
    const stack = await interpreter.execute("1 2 dup * +");
    expect(stack).toEqual([5]);
  });

  test("defines and executes user words", async () => {
    const interpreter = await createInterpreter();
    const stack = await interpreter.execute(`
      : square dup * ;
      4 square
    `);

    expect(stack).toEqual([16]);
  });

  test("supports strings and booleans", async () => {
    const interpreter = await createInterpreter();
    const stack = await interpreter.execute(`
      "cdp" " forth" string.concat
      true false or
    `);

    expect(stack).toEqual(["cdp forth", true]);
  });

  test("loads local TypeScript word modules dynamically", async () => {
    const interpreter = await createInterpreter([], {
      wordsDir: path.join(import.meta.dir, "fixtures/words"),
    });

    const stack = await interpreter.execute("7 triple");
    expect(stack).toEqual([21]);
  });

  test("rejects duplicate registrations deterministically", async () => {
    const duplicate: WordModule = {
      name: "duplicate",
      register(ctx) {
        return [
          ctx.createWord({
            description: "Shadow dup.",
            execute() {},
            name: "dup",
            stackEffect: { input: ["a"], output: ["a", "a"] },
          }),
        ];
      },
    };

    await expect(createInterpreter([duplicate])).rejects.toBeInstanceOf(
      DuplicateWordError,
    );
  });

  test("supports browser launch, navigation, and js evaluation through services", async () => {
    const interpreter = await createInterpreter([], {
      services: createFakeBrowserServices(),
    });

    const stack = await interpreter.execute(`
      browser.launch
      "https://news.ycombinator.com/newest" page.goto
      "globalThis.location.href" js.eval
      "[1, 2, 3]" js.eval
    `);

    expect(stack).toEqual([
      "https://news.ycombinator.com/newest",
      "https://news.ycombinator.com/newest",
      [1, 2, 3],
    ]);
  });

  test("supports screenshots and screencast artifacts through services", async () => {
    const interpreter = await createInterpreter([], {
      services: createFakeBrowserServices(),
    });

    const stack = await interpreter.execute(`
      browser.launch
      "https://news.ycombinator.com/newest" page.goto drop
      "hero.png" capture.screenshot
      ".athing" "athing.png" capture.element-shot
      100 page.wait
      "clip.mp4" capture.start-screencast
      capture.stop-screencast
    `);

    expect(stack).toEqual([
      { kind: "page-screenshot", path: "hero.png" },
      { kind: "element-screenshot", path: "athing.png", selector: ".athing" },
      {
        kind: "screencast",
        options: { outputPath: "clip.mp4" },
        path: "/tmp/recording.mp4",
        started: true,
      },
      {
        frameCount: 3,
        kind: "screencast",
        path: "/tmp/recording.mp4",
        stopped: true,
      },
    ]);
  });

  test("supports positional screencast args for path, viewport, and frameRate", async () => {
    const interpreter = await createInterpreter([], {
      services: createFakeBrowserServices(),
    });

    const stack = await interpreter.execute(`
      browser.launch
      "clip.mp4" 1280 720 30 capture.start-screencast
    `);

    expect(stack).toEqual([
      {
        kind: "screencast",
        options: {
          frameRate: 30,
          outputPath: "clip.mp4",
          viewport: { height: 720, width: 1280 },
        },
        path: "/tmp/recording.mp4",
        started: true,
      },
    ]);
  });

  test("lists registered words with descriptions and stack args", async () => {
    const interpreter = await createInterpreter();
    const [words] = (await interpreter.execute("words.list")) as readonly [
      readonly Record<string, RuntimeValue>[],
    ];

    expect(Array.isArray(words)).toBe(true);
    expect(
      words.some(
        (entry) =>
          entry.name === "dup" &&
          entry.description === "Duplicate the top stack value.",
      ),
    ).toBe(true);
    expect(
      words.some(
        (entry) =>
          entry.name === "words.list" &&
          JSON.stringify(entry.input) === "[]" &&
          JSON.stringify(entry.output) === "[\"words\"]",
      ),
    ).toBe(true);
  });
});
