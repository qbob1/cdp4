import path from "node:path";
import { Dictionary } from "./dictionary";
import { DefinitionError } from "./errors";
import { loadWordModules } from "./modules";
import { RuntimeState } from "./runtime-state";
import { tokenize } from "./tokenizer";
import type {
  DictionaryEntry,
  HostServices,
  Token,
  WordModule,
  WordSource,
} from "./types";
import { normalizeRegistrations } from "./word-module";

function isLiteral(token: Token): boolean {
  return token.kind !== "word";
}

export class Interpreter {
  readonly #dictionary = new Dictionary();
  readonly #state: RuntimeState;

  constructor(modules: readonly WordModule[] = [], services: HostServices = {}) {
    this.#state = new RuntimeState(services, () => this.dictionaryMetadata());
    for (const module of modules) {
      this.registerModule(module);
    }
  }

  get stack(): readonly unknown[] {
    return this.#state.stack;
  }

  dictionaryEntries(): readonly DictionaryEntry[] {
    return this.#dictionary.list();
  }

  dictionaryMetadata(): readonly Record<string, unknown>[] {
    return this.#dictionary.list().map((entry) => ({
      description: entry.description,
      input: [...entry.stackEffect.input],
      moduleName: entry.source.moduleName,
      name: entry.name,
      output: [...entry.stackEffect.output],
      sourceKind: entry.source.kind,
    }));
  }

  async execute(source: string, origin = "inline"): Promise<readonly unknown[]> {
    const tokens = tokenize(source, origin);
    await this.executeTokens(tokens, { kind: "user-defined", moduleName: origin });
    return this.#state.snapshot();
  }

  registerModule(module: WordModule): void {
    const entries = normalizeRegistrations(module, module.register({
      createWord: (registration) => ({
        ...registration,
        source: {
          kind: module.name === "core" ? "builtin" : "user-module",
          moduleName: module.name,
        },
      }),
    }));

    for (const entry of entries) {
      this.#dictionary.register(entry);
    }
  }

  async registerModulesFromDirectory(rootDir: string): Promise<void> {
    const modules = await loadWordModules(rootDir);
    for (const module of modules) {
      this.registerModule(module);
    }
  }

  async #defineWord(tokens: readonly Token[], startIndex: number, source: WordSource) {
    const nameToken = tokens[startIndex + 1];
    if (nameToken === undefined || nameToken.kind !== "word") {
      throw new DefinitionError("Expected word name after ':'", {
        range: tokens[startIndex]?.range,
      });
    }

    const body: Token[] = [];
    let endIndex = startIndex + 2;
    while (endIndex < tokens.length && tokens[endIndex]?.text !== ";") {
      body.push(tokens[endIndex] as Token);
      endIndex += 1;
    }

    if (tokens[endIndex]?.text !== ";") {
      throw new DefinitionError(`Missing ';' for word ${nameToken.text}`, {
        range: nameToken.range,
        word: nameToken.text,
      });
    }

    this.#dictionary.register({
      body,
      description: `User-defined word ${nameToken.text}`,
      execute: async () => {
        await this.executeTokens(body, {
          kind: "user-defined",
          moduleName: nameToken.text,
        });
      },
      name: nameToken.text,
      source,
      stackEffect: { input: [], output: [] },
    });

    return endIndex;
  }

  async executeTokens(tokens: readonly Token[], source: WordSource): Promise<void> {
    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index] as Token;

      if (isLiteral(token)) {
        this.#state.push(token.value as never);
        continue;
      }

      if (token.text === ":") {
        index = await this.#defineWord(tokens, index, source);
        continue;
      }

      if (token.text === ";") {
        throw new DefinitionError("Unexpected ';'", { range: token.range });
      }

      const entry = this.#dictionary.lookup(token.text);
      this.#state.currentWord = entry.name;
      await entry.execute(this.#state.toExecutionContext());
      this.#state.currentWord = null;
    }
  }
}

export async function createInterpreter(
  modules: readonly WordModule[] = [],
  options: {
    readonly services?: HostServices;
    readonly wordsDir?: string;
  } = {},
): Promise<Interpreter> {
  const { coreModules } = await import("./core-modules");
  const interpreter = new Interpreter(
    [...coreModules, ...modules],
    options.services,
  );

  if (options.wordsDir !== undefined) {
    await interpreter.registerModulesFromDirectory(path.resolve(options.wordsDir));
  }

  return interpreter;
}
