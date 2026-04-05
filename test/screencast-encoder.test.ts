import { describe, expect, test } from "bun:test";
import { tmpdir } from "node:os";
import {
  createFfmpegScreencastArgs,
  resolveScreencastFrameRate,
  resolveScreencastOutputPath,
} from "../src/browser/screencast-encoder";

describe("screencast encoder helpers", () => {
  test("prefers explicit outputPath", () => {
    expect(
      resolveScreencastOutputPath({
        outputDir: "/tmp/frames",
        outputPath: "/tmp/final.mp4",
      }),
    ).toBe("/tmp/final.mp4");
  });

  test("derives a recording path from outputDir", () => {
    expect(resolveScreencastOutputPath({ outputDir: "/tmp/frames" })).toBe(
      "/tmp/frames/recording.mp4",
    );
  });

  test("falls back to a temp mp4 path", () => {
    expect(resolveScreencastOutputPath({}, 1234)).toBe(
      `${tmpdir()}/cdp-forth-screencast-1234.mp4`,
    );
  });

  test("uses an explicit frameRate when provided", () => {
    expect(
      resolveScreencastFrameRate({
        frameCount: 90,
        frameRate: 30,
        now: 6000,
        startedAt: 1000,
      }),
    ).toBe(30);
  });

  test("derives frameRate from elapsed wall-clock time", () => {
    expect(
      resolveScreencastFrameRate({
        frameCount: 90,
        now: 4000,
        startedAt: 1000,
      }),
    ).toBe(30);
  });

  test("builds ffmpeg args for png input piping", () => {
    expect(
      createFfmpegScreencastArgs({
        format: "png",
        frameRate: 24,
        outputPath: "/tmp/demo.mp4",
      }),
    ).toEqual([
      "-y",
      "-f",
      "image2pipe",
      "-framerate",
      "24",
      "-vcodec",
      "png",
      "-i",
      "pipe:0",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "/tmp/demo.mp4",
    ]);
  });
});
