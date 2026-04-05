import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import puppeteer, {
  type Browser,
  type CDPSession,
  type ElementHandle,
  type Page,
} from "puppeteer-core";
import {
  createFfmpegScreencastArgs,
  resolveScreencastFrameRate,
  resolveScreencastOutputPath,
} from "./screencast-encoder";
import { ForthError } from "../errors";
import type {
  BrowserLaunchOptions,
  BrowserRuntime,
  HostServices,
  RuntimeValue,
  ScreencastOptions,
} from "../types";

const CHROME_CANDIDATES = [
  process.env.CHROME_EXECUTABLE_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter((value): value is string => typeof value === "string" && value.length > 0);

async function firstExistingPath(
  candidates: readonly string[],
): Promise<string | undefined> {
  for (const candidate of candidates) {
    try {
      await access(candidate);
      return candidate;
    } catch {
      continue;
    }
  }

  return undefined;
}

function normalizeRuntimeValue(value: unknown): RuntimeValue {
  if (
    value === null ||
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  ) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(normalizeRuntimeValue);
  }

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, normalizeRuntimeValue(entry)]),
    );
  }

  return String(value);
}

function requirePage(page: Page | null): Page {
  if (page === null) {
    throw new ForthError("No active page. Launch a browser first.");
  }

  return page;
}

async function readStreamText(
  stream: NodeJS.ReadableStream | null,
): Promise<string> {
  if (stream === null) {
    return "";
  }

  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString("utf8");
}

export class PuppeteerBrowserService implements BrowserRuntime {
  #browser: Browser | null = null;
  #page: Page | null = null;
  #screencast:
    | {
        frames: Uint8Array[];
        format: "jpeg" | "png";
        frameCount: number;
        frameRate?: number;
        outputPath: string;
        pendingFrames: Set<Promise<void>>;
        session: CDPSession;
        startedAt: number;
      }
    | null = null;

  async #encodeScreencastVideo(): Promise<RuntimeValue> {
    if (this.#screencast === null) {
      throw new ForthError("No active screencast.");
    }

    const {
      format,
      frameCount,
      frameRate,
      outputPath,
      startedAt,
      frames,
    } = this.#screencast;
    if (frameCount === 0) {
      throw new ForthError("No screencast frames were captured.");
    }

    const encodeFrameRate = resolveScreencastFrameRate({
      frameCount,
      frameRate,
      startedAt,
    });
    await mkdir(path.dirname(outputPath), { recursive: true });
    const ffmpeg = spawn(
      "ffmpeg",
      createFfmpegScreencastArgs({
        format,
        frameRate: encodeFrameRate,
        outputPath,
      }),
      {
        stdio: ["pipe", "ignore", "pipe"],
      },
    );
    const stderrPromise = readStreamText(ffmpeg.stderr);
    const exitCodePromise = new Promise<number>((resolve, reject) => {
      ffmpeg.once("error", reject);
      ffmpeg.once("close", (code) => resolve(code ?? 1));
    });

    for (const frame of frames) {
      if (!ffmpeg.stdin.write(frame)) {
        await once(ffmpeg.stdin, "drain");
      }
    }

    ffmpeg.stdin.end();

    const [exitCode, stderr] = await Promise.all([exitCodePromise, stderrPromise]);
    if (exitCode !== 0) {
      throw new ForthError(
        `ffmpeg failed to encode screencast: ${stderr.trim() || `exit ${exitCode}`}`,
      );
    }

    return {
      frameCount,
      kind: "screencast",
      path: outputPath,
      stopped: true,
    };
  }

  async close(): Promise<void> {
    if (this.#screencast !== null) {
      await this.stopScreencast();
    }
    await this.#browser?.close();
    this.#browser = null;
    this.#page = null;
  }

  async evaluate(source: string): Promise<RuntimeValue> {
    const value = await requirePage(this.#page).evaluate((expression) => {
      return globalThis.eval(expression);
    }, source);

    return normalizeRuntimeValue(value);
  }

  async goto(url: string): Promise<string> {
    const page = requirePage(this.#page);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    return page.url();
  }

  async screenshot(filePath?: string): Promise<RuntimeValue> {
    const page = requirePage(this.#page);
    const outputPath =
      filePath ?? path.join(tmpdir(), `cdp-forth-page-${Date.now()}.png`);
    await page.screenshot({ path: outputPath, type: "png", fullPage: true });
    return {
      kind: "page-screenshot",
      path: outputPath,
    };
  }

  async screenshotElement(
    selector: string,
    filePath?: string,
  ): Promise<RuntimeValue> {
    const page = requirePage(this.#page);
    const handle = (await page.$(selector)) as ElementHandle<Element> | null;
    if (handle === null) {
      throw new ForthError(`Could not find element for selector: ${selector}`);
    }

    const outputPath =
      filePath ?? path.join(tmpdir(), `cdp-forth-element-${Date.now()}.png`);
    await handle.screenshot({ path: outputPath, type: "png" });
    return {
      kind: "element-screenshot",
      path: outputPath,
      selector,
    };
  }

  async startScreencast(options: ScreencastOptions = {}): Promise<RuntimeValue> {
    if (this.#screencast !== null) {
      throw new ForthError("Screencast is already active.");
    }

    const page = requirePage(this.#page);
    const format = options.format ?? "png";
    const outputPath = resolveScreencastOutputPath(options);
    if (options.viewport !== undefined) {
      await page.setViewport(options.viewport);
    }
    const session = await page.createCDPSession();
    const screencast = {
      frames: [] as Uint8Array[],
      format,
      frameCount: 0,
      frameRate: options.frameRate,
      outputPath,
      pendingFrames: new Set<Promise<void>>(),
      session,
      startedAt: Date.now(),
    };

    session.on("Page.screencastFrame", (event) => {
      const pendingFrame = (async () => {
        screencast.frames.push(Buffer.from(event.data, "base64"));
        screencast.frameCount += 1;
        await session.send("Page.screencastFrameAck", {
          sessionId: event.sessionId,
        });
      })();

      screencast.pendingFrames.add(pendingFrame);
      void pendingFrame.finally(() => {
        screencast.pendingFrames.delete(pendingFrame);
      });
    });

    await session.send("Page.startScreencast", {
      everyNthFrame: options.everyNthFrame ?? 1,
      format,
    });

    this.#screencast = screencast;

    return {
      kind: "screencast",
      frameRate: options.frameRate,
      path: outputPath,
      viewport: options.viewport ?? null,
      started: true,
    };
  }

  async stopScreencast(): Promise<RuntimeValue> {
    if (this.#screencast === null) {
      throw new ForthError("No active screencast.");
    }

    const screencast = this.#screencast;
    await screencast.session.send("Page.stopScreencast");
    await Bun.sleep(150);
    await Promise.all([...screencast.pendingFrames]);
    await screencast.session.detach();
    const artifact = await this.#encodeScreencastVideo();
    screencast.frames.length = 0;
    this.#screencast = null;
    return artifact;
  }

  async wait(milliseconds: number): Promise<void> {
    await Bun.sleep(milliseconds);
  }

  isReady(): boolean {
    return this.#browser !== null && this.#page !== null;
  }

  async launch(options: BrowserLaunchOptions = {}): Promise<void> {
    if (this.#browser !== null) {
      return;
    }

    const executablePath =
      options.executablePath ?? (await firstExistingPath(CHROME_CANDIDATES));

    if (executablePath === undefined) {
      throw new ForthError(
        "Could not resolve a Chrome executable. Set CHROME_EXECUTABLE_PATH.",
      );
    }

    this.#browser = await puppeteer.launch({
      executablePath,
      headless: options.headless ?? true,
    });
    this.#page = await this.#browser.newPage();
  }
}

export function createPuppeteerHostServices(): HostServices {
  const browser = new PuppeteerBrowserService();

  return {
    browser: {
      close: () => browser.close(),
      evaluate: (source) => browser.evaluate(source),
      goto: (url) => browser.goto(url),
      isReady: () => browser.isReady(),
      launch: (options) => browser.launch(options),
      screenshot: (filePath) => browser.screenshot(filePath),
      screenshotElement: (selector, filePath) =>
        browser.screenshotElement(selector, filePath),
      startScreencast: (options) => browser.startScreencast(options),
      stopScreencast: () => browser.stopScreencast(),
      wait: (milliseconds) => browser.wait(milliseconds),
    },
  };
}
