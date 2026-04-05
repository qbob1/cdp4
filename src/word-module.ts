import type {
  DictionaryEntry,
  RegistrationContext,
  WordModule,
  WordRegistration,
  WordSource,
} from "./types";

export function createRegistrationContext(source: WordSource): RegistrationContext {
  return {
    createWord(registration: WordRegistration): DictionaryEntry {
      return {
        ...registration,
        source,
      };
    },
  };
}

export function normalizeRegistrations(
  module: WordModule,
  registrations: readonly DictionaryEntry[] | readonly WordRegistration[],
): readonly DictionaryEntry[] {
  const source: WordSource = {
    kind: module.name === "core" ? "builtin" : "user-module",
    moduleName: module.name,
  };
  const ctx = createRegistrationContext(source);

  return registrations.map((entry) =>
    "source" in entry ? entry : ctx.createWord(entry),
  );
}
