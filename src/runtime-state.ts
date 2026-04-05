import type { HostServices, RuntimeValue, WordExecutionContext } from "./types";

export class RuntimeState {
  currentWord: string | null = null;
  readonly #stack: RuntimeValue[] = [];
  readonly #dictionaryEntries: () => readonly RuntimeValue[];
  readonly #services: HostServices;

  constructor(
    services: HostServices = {},
    dictionaryEntries: () => readonly RuntimeValue[] = () => [],
  ) {
    this.#services = services;
    this.#dictionaryEntries = dictionaryEntries;
  }

  get stack(): readonly RuntimeValue[] {
    return this.#stack;
  }

  pop(): RuntimeValue {
    return this.#stack.pop() as RuntimeValue;
  }

  push(value: RuntimeValue): void {
    this.#stack.push(value);
  }

  snapshot(): readonly RuntimeValue[] {
    return [...this.#stack];
  }

  toExecutionContext(): WordExecutionContext {
    return {
      currentWord: this.currentWord,
      dictionaryEntries: () => this.#dictionaryEntries() as never,
      pop: () => this.pop(),
      push: (value) => this.push(value),
      services: this.#services,
      stack: this.stack,
    };
  }
}
