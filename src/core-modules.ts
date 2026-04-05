import { browserModule } from "./builtins/browser-module";
import { logicModule } from "./builtins/logic-module";
import { mathModule } from "./builtins/math-module";
import { metaModule } from "./builtins/meta-module";
import { stackModule } from "./builtins/stack-module";
import { stringModule } from "./builtins/string-module";
import type { WordModule } from "./types";

export const coreModules: readonly WordModule[] = [
  stackModule,
  mathModule,
  logicModule,
  stringModule,
  browserModule,
  metaModule,
];
