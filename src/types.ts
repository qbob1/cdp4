export type RuntimeScalar = boolean | number | string | null;

export type RuntimeRecord = {
  readonly [key: string]: RuntimeValue;
};

export type RuntimeValue = RuntimeScalar | RuntimeRecord | readonly RuntimeValue[];

export type SourceRange = {
  readonly column: number;
  readonly line: number;
  readonly origin: string;
};

export type TokenKind = "boolean" | "number" | "string" | "word";

export type Token = {
  readonly kind: TokenKind;
  readonly range: SourceRange;
  readonly text: string;
  readonly value: RuntimeValue | string;
};

export type StackEffect = {
  readonly input: readonly string[];
  readonly output: readonly string[];
};

export type WordSourceKind = "builtin" | "user-defined" | "user-module";

export type WordSource = {
  readonly kind: WordSourceKind;
  readonly moduleName: string;
};

export type WordExecutionContext = {
  currentWord: string | null;
  readonly dictionaryEntries: () => readonly DictionaryEntry[];
  readonly pop: () => RuntimeValue;
  readonly push: (value: RuntimeValue) => void;
  readonly services: HostServices;
  readonly stack: readonly RuntimeValue[];
};

export type WordImplementation = (
  ctx: WordExecutionContext,
) => Promise<void> | void;

export type DictionaryEntry = {
  readonly description: string;
  readonly execute: WordImplementation;
  readonly name: string;
  readonly source: WordSource;
  readonly stackEffect: StackEffect;
};

export type UserWord = DictionaryEntry & {
  readonly body: readonly Token[];
};

export type WordRegistration = {
  readonly description: string;
  readonly execute: WordImplementation;
  readonly name: string;
  readonly stackEffect: StackEffect;
};

export type RegistrationContext = {
  readonly createWord: (registration: WordRegistration) => DictionaryEntry;
};

export type WordModule = {
  readonly name: string;
  register: (
    ctx: RegistrationContext,
  ) => readonly DictionaryEntry[] | readonly WordRegistration[];
};

export type BrowserLaunchOptions = {
  readonly executablePath?: string;
  readonly headless?: boolean;
};

export type ViewportSize = {
  readonly height: number;
  readonly width: number;
};

export type ScreencastOptions = {
  readonly everyNthFrame?: number;
  readonly format?: "jpeg" | "png";
  readonly outputDir?: string;
  readonly outputPath?: string;
  readonly frameRate?: number;
  readonly viewport?: ViewportSize;
};

export type BrowserRuntime = {
  close: () => Promise<void>;
  evaluate: (source: string) => Promise<RuntimeValue>;
  goto: (url: string) => Promise<string>;
  screenshot: (path?: string) => Promise<RuntimeValue>;
  screenshotElement: (selector: string, path?: string) => Promise<RuntimeValue>;
  startScreencast: (options?: ScreencastOptions) => Promise<RuntimeValue>;
  stopScreencast: () => Promise<RuntimeValue>;
  wait: (milliseconds: number) => Promise<void>;
};

export type HostServices = {
  readonly browser?: {
    close: () => Promise<void>;
    launch: (options?: BrowserLaunchOptions) => Promise<void>;
    evaluate: (source: string) => Promise<RuntimeValue>;
    goto: (url: string) => Promise<string>;
    isReady: () => boolean;
    screenshot: (path?: string) => Promise<RuntimeValue>;
    screenshotElement: (selector: string, path?: string) => Promise<RuntimeValue>;
    startScreencast: (options?: ScreencastOptions) => Promise<RuntimeValue>;
    stopScreencast: () => Promise<RuntimeValue>;
    wait: (milliseconds: number) => Promise<void>;
  };
};
