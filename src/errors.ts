import type { SourceRange } from "./types";

type ErrorDetails = {
  readonly range?: SourceRange;
  readonly word?: string | null;
};

export class ForthError extends Error {
  readonly range?: SourceRange;
  readonly word?: string | null;

  constructor(message: string, details: ErrorDetails = {}) {
    super(message);
    this.name = new.target.name;
    this.range = details.range;
    this.word = details.word;
  }
}

export class ParseError extends ForthError {}

export class DefinitionError extends ForthError {}

export class DuplicateWordError extends ForthError {}

export class StackUnderflowError extends ForthError {}

export class TypeRefinementError extends ForthError {}

export class UnknownWordError extends ForthError {}

export class ModuleLoadError extends ForthError {}
