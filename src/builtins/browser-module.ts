import { ForthError } from "../errors";
import {
  popNumber,
  popOptionalString,
  popRecord,
  popString,
} from "../value-parsers";
import type {
  BrowserLaunchOptions,
  RuntimeValue,
  ScreencastOptions,
  WordModule,
} from "../types";

function requireBrowserServices(moduleName: string, ready: unknown) {
  if (ready === undefined) {
    throw new ForthError(`${moduleName} requires browser services`, {
      word: moduleName,
    });
  }

  return ready;
}

function parseLaunchOptions(
  value: Record<string, unknown>,
): BrowserLaunchOptions {
  const executablePath = value.executablePath;
  const headless = value.headless;

  return {
    executablePath:
      typeof executablePath === "string" ? executablePath : undefined,
    headless: typeof headless === "boolean" ? headless : undefined,
  };
}

function parseScreencastOptions(
  value: Record<string, RuntimeValue>,
): ScreencastOptions {
  const everyNthFrame = value.everyNthFrame;
  const frameRate = value.frameRate;
  const format = value.format;
  const height = value.height;
  const outputDir = value.outputDir;
  const outputPath = value.outputPath;
  const width = value.width;

  return {
    everyNthFrame:
      typeof everyNthFrame === "number" ? everyNthFrame : undefined,
    frameRate: typeof frameRate === "number" ? frameRate : undefined,
    format: format === "jpeg" || format === "png" ? format : undefined,
    outputDir: typeof outputDir === "string" ? outputDir : undefined,
    outputPath: typeof outputPath === "string" ? outputPath : undefined,
    viewport:
      typeof width === "number" && typeof height === "number"
        ? { height, width }
        : undefined,
  };
}

function isScreencastOptionsRecord(
  value: RuntimeValue,
): value is Record<string, RuntimeValue> {
  if (value === null || Array.isArray(value) || typeof value !== "object") {
    return false;
  }

  return (
    "everyNthFrame" in value ||
    "format" in value ||
    "height" in value ||
    "outputDir" in value ||
    "outputPath" in value ||
    "frameRate" in value ||
    "width" in value
  );
}

function countTrailingNumbers(stack: readonly RuntimeValue[]): number {
  let count = 0;
  let index = stack.length - 1;

  while (index >= 0 && typeof stack[index] === "number" && count < 3) {
    count += 1;
    index -= 1;
  }

  return count;
}

function parseTrailingScreencastArgs(
  stack: readonly RuntimeValue[],
  execCtx: { readonly currentWord: string | null; readonly pop: () => RuntimeValue },
): ScreencastOptions | undefined {
  const trailingNumbers = countTrailingNumbers(stack);
  if (trailingNumbers === 0) {
    return undefined;
  }

  const hasOutputPath =
    stack.length > trailingNumbers &&
    typeof stack[stack.length - trailingNumbers - 1] === "string";
  const options: ScreencastOptions = {};
  if (trailingNumbers === 3) {
    options.frameRate = popNumber(execCtx as never);
  }

  if (trailingNumbers >= 2) {
    const height = popNumber(execCtx as never);
    const width = popNumber(execCtx as never);
    options.viewport = { height, width };
  }

  if (trailingNumbers === 1) {
    options.frameRate = popNumber(execCtx as never);
  }

  if (hasOutputPath) {
    options.outputPath = popString(execCtx as never);
  }

  return options;
}

function parseScreencastInput(
  stack: readonly RuntimeValue[],
  execCtx: { readonly currentWord: string | null; readonly pop: () => RuntimeValue },
): ScreencastOptions | undefined {
  if (stack.length === 0) {
    return undefined;
  }

  const top = stack.at(-1) as RuntimeValue;
  if (typeof top === "string") {
    return { outputPath: popString(execCtx as never) };
  }

  if (isScreencastOptionsRecord(top)) {
    return parseScreencastOptions(popRecord(execCtx as never));
  }

  if (typeof top === "number") {
    return parseTrailingScreencastArgs(stack, execCtx);
  }

  return undefined;
}

export const browserModule: WordModule = {
  name: "core",
  register(ctx) {
    return [
      ctx.createWord({
        description: "Launch a browser with default settings.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "browser.launch",
            execCtx.services.browser,
          );
          await browser.launch();
        },
        name: "browser.launch",
        stackEffect: { input: [], output: [] },
      }),
      ctx.createWord({
        description: "Launch a browser using an options record.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "browser.launch-with",
            execCtx.services.browser,
          );
          const options = parseLaunchOptions(popRecord(execCtx));
          await browser.launch(options);
        },
        name: "browser.launch-with",
        stackEffect: { input: ["record"], output: [] },
      }),
      ctx.createWord({
        description: "Close the active browser.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "browser.close",
            execCtx.services.browser,
          );
          await browser.close();
        },
        name: "browser.close",
        stackEffect: { input: [], output: [] },
      }),
      ctx.createWord({
        description: "Navigate the active page to a URL.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "page.goto",
            execCtx.services.browser,
          );
          const url = popString(execCtx);
          execCtx.push(await browser.goto(url));
        },
        name: "page.goto",
        stackEffect: { input: ["url"], output: ["url"] },
      }),
      ctx.createWord({
        description: "Evaluate JavaScript in the active page.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "js.eval",
            execCtx.services.browser,
          );
          const source = popString(execCtx);
          execCtx.push(await browser.evaluate(source));
        },
        name: "js.eval",
        stackEffect: { input: ["string"], output: ["value"] },
      }),
      ctx.createWord({
        description: "Push whether a browser is ready.",
        execute(execCtx) {
          const browser = requireBrowserServices(
            "browser.ready?",
            execCtx.services.browser,
          );
          execCtx.push(browser.isReady());
        },
        name: "browser.ready?",
        stackEffect: { input: [], output: ["boolean"] },
      }),
      ctx.createWord({
        description: "Wait for the specified number of milliseconds.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "page.wait",
            execCtx.services.browser,
          );
          await browser.wait(popNumber(execCtx));
        },
        name: "page.wait",
        stackEffect: { input: ["milliseconds"], output: [] },
      }),
      ctx.createWord({
        description: "Capture a screenshot of the active page.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "capture.screenshot",
            execCtx.services.browser,
          );
          execCtx.push(await browser.screenshot(popOptionalString(execCtx)));
        },
        name: "capture.screenshot",
        stackEffect: { input: ["path?"], output: ["artifact"] },
      }),
      ctx.createWord({
        description: "Capture a screenshot of an element by selector.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "capture.element-shot",
            execCtx.services.browser,
          );
          const path = popOptionalString(execCtx);
          const selector = popString(execCtx);
          execCtx.push(await browser.screenshotElement(selector, path));
        },
        name: "capture.element-shot",
        stackEffect: { input: ["selector", "path?"], output: ["artifact"] },
      }),
      ctx.createWord({
        description:
          "Start a CDP screencast. Accepts a path string, an options record, or positional args: path? width? height? frameRate?.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "capture.start-screencast",
            execCtx.services.browser,
          );
          execCtx.push(
            await browser.startScreencast(
              parseScreencastInput(execCtx.stack, execCtx),
            ),
          );
        },
        name: "capture.start-screencast",
        stackEffect: {
          input: ["record-or-path-or-path-width-height-frameRate?"],
          output: ["artifact"],
        },
      }),
      ctx.createWord({
        description: "Stop the active CDP screencast.",
        async execute(execCtx) {
          const browser = requireBrowserServices(
            "capture.stop-screencast",
            execCtx.services.browser,
          );
          execCtx.push(await browser.stopScreencast());
        },
        name: "capture.stop-screencast",
        stackEffect: { input: [], output: ["artifact"] },
      }),
    ];
  },
};
