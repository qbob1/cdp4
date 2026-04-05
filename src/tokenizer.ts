import { ParseError } from "./errors";
import type { RuntimeValue, Token } from "./types";

function createWordValue(text: string): RuntimeValue | string {
  if (text === "true") {
    return true;
  }
  if (text === "false") {
    return false;
  }

  const numericValue = Number(text);
  if (text.length > 0 && !Number.isNaN(numericValue)) {
    return numericValue;
  }

  return text;
}

export function tokenize(source: string, origin = "inline"): readonly Token[] {
  const tokens: Token[] = [];
  let column = 1;
  let index = 0;
  let line = 1;

  while (index < source.length) {
    const char = source[index];

    if (char === "\n") {
      index += 1;
      line += 1;
      column = 1;
      continue;
    }

    if (/\s/.test(char)) {
      index += 1;
      column += 1;
      continue;
    }

    if (char === "\\") {
      while (index < source.length && source[index] !== "\n") {
        index += 1;
        column += 1;
      }
      continue;
    }

    const start = { column, line, origin };

    if (char === "\"") {
      index += 1;
      column += 1;
      let value = "";

      while (index < source.length) {
        const next = source[index];
        if (next === "\"") {
          index += 1;
          column += 1;
          break;
        }

        if (next === "\\") {
          const escaped = source[index + 1];
          if (escaped === undefined) {
            throw new ParseError("Unterminated string escape", { range: start });
          }

          value += escaped;
          index += 2;
          column += 2;
          continue;
        }

        if (next === "\n") {
          throw new ParseError("String literals cannot span lines", {
            range: start,
          });
        }

        value += next;
        index += 1;
        column += 1;
      }

      if (source[index - 1] !== "\"") {
        throw new ParseError("Unterminated string literal", { range: start });
      }

      tokens.push({
        kind: "string",
        range: start,
        text: value,
        value,
      });
      continue;
    }

    let text = "";
    while (index < source.length) {
      const next = source[index];
      if (next === "\n" || /\s/.test(next)) {
        break;
      }

      text += next;
      index += 1;
      column += 1;
    }

    const value = createWordValue(text);
    const kind =
      typeof value === "boolean"
        ? "boolean"
        : typeof value === "number"
          ? "number"
          : "word";

    tokens.push({
      kind,
      range: start,
      text,
      value,
    });
  }

  return tokens;
}
