import { describe, expect, test } from "bun:test";
import { parseCliArgs } from "../src/cli";

describe("CLI", () => {
  test("parses stdin mode when no args are provided", () => {
    expect(parseCliArgs([])).toEqual({ kind: "run", origin: "stdin" });
  });

  test("parses file mode", () => {
    expect(parseCliArgs(["examples/hacker-news-latest.forth"])).toEqual({
      kind: "run",
      origin: "examples/hacker-news-latest.forth",
      sourcePath: "examples/hacker-news-latest.forth",
    });
  });

  test("parses guide and words modes", () => {
    expect(parseCliArgs(["--guide"])).toEqual({ kind: "guide" });
    expect(parseCliArgs(["--template"])).toEqual({ kind: "template" });
    expect(parseCliArgs(["--words"])).toEqual({ kind: "words" });
  });
});
