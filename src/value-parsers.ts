import { StackUnderflowError, TypeRefinementError } from "./errors";
import type { RuntimeValue, WordExecutionContext } from "./types";

export function popValue(ctx: WordExecutionContext): RuntimeValue {
  if (ctx.stack.length === 0) {
    throw new StackUnderflowError("Stack underflow", {
      word: ctx.currentWord,
    });
  }

  return ctx.pop();
}

export function popRecord(ctx: WordExecutionContext): Record<string, RuntimeValue> {
  const value = popValue(ctx);
  if (value === null || Array.isArray(value) || typeof value !== "object") {
    throw new TypeRefinementError("Expected record", {
      word: ctx.currentWord,
    });
  }

  return value;
}

export function popOptionalString(
  ctx: WordExecutionContext,
): string | undefined {
  if (ctx.stack.length === 0) {
    return undefined;
  }

  const value = popValue(ctx);
  if (typeof value !== "string") {
    throw new TypeRefinementError(`Expected string, received ${typeof value}`, {
      word: ctx.currentWord,
    });
  }

  return value;
}

export function popNumber(ctx: WordExecutionContext): number {
  const value = popValue(ctx);
  if (typeof value !== "number") {
    throw new TypeRefinementError(`Expected number, received ${typeof value}`, {
      word: ctx.currentWord,
    });
  }

  return value;
}

export function popBoolean(ctx: WordExecutionContext): boolean {
  const value = popValue(ctx);
  if (typeof value !== "boolean") {
    throw new TypeRefinementError(`Expected boolean, received ${typeof value}`, {
      word: ctx.currentWord,
    });
  }

  return value;
}

export function popString(ctx: WordExecutionContext): string {
  const value = popValue(ctx);
  if (typeof value !== "string") {
    throw new TypeRefinementError(`Expected string, received ${typeof value}`, {
      word: ctx.currentWord,
    });
  }

  return value;
}
