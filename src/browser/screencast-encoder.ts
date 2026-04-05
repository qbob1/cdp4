import path from "node:path";
import { tmpdir } from "node:os";
import type { ScreencastOptions } from "../types";

type ScreencastFormat = NonNullable<ScreencastOptions["format"]>;

export function resolveScreencastOutputPath(
  options: ScreencastOptions,
  now = Date.now(),
): string {
  if (options.outputPath !== undefined) {
    return options.outputPath;
  }

  if (options.outputDir !== undefined) {
    return path.join(options.outputDir, "recording.mp4");
  }

  return path.join(tmpdir(), `cdp-forth-screencast-${now}.mp4`);
}

export function resolveScreencastFrameRate(args: {
  readonly frameCount: number;
  readonly frameRate?: number;
  readonly now?: number;
  readonly startedAt: number;
}): number {
  if (args.frameRate !== undefined) {
    return args.frameRate;
  }

  const elapsedSeconds = Math.max(((args.now ?? Date.now()) - args.startedAt) / 1000, 0.1);
  return Math.max(1, Math.round(args.frameCount / elapsedSeconds));
}

export function createFfmpegScreencastArgs(args: {
  readonly format: ScreencastFormat;
  readonly frameRate: number;
  readonly outputPath: string;
}): readonly string[] {
  return [
    "-y",
    "-f",
    "image2pipe",
    "-framerate",
    String(args.frameRate),
    "-vcodec",
    args.format === "jpeg" ? "mjpeg" : "png",
    "-i",
    "pipe:0",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    args.outputPath,
  ];
}
