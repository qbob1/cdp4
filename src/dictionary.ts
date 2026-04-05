import { DuplicateWordError, UnknownWordError } from "./errors";
import type { DictionaryEntry } from "./types";

export class Dictionary {
  readonly #entries = new Map<string, DictionaryEntry>();

  register(entry: DictionaryEntry): void {
    if (this.#entries.has(entry.name)) {
      throw new DuplicateWordError(`Word already registered: ${entry.name}`, {
        word: entry.name,
      });
    }

    this.#entries.set(entry.name, entry);
  }

  lookup(name: string): DictionaryEntry {
    const entry = this.#entries.get(name);
    if (entry === undefined) {
      throw new UnknownWordError(`Unknown word: ${name}`, { word: name });
    }

    return entry;
  }

  has(name: string): boolean {
    return this.#entries.has(name);
  }

  list(): readonly DictionaryEntry[] {
    return [...this.#entries.values()];
  }
}
