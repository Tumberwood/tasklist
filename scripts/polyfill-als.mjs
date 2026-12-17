import { AsyncLocalStorage } from "node:async_hooks";

const g = globalThis;
if (!g.AsyncLocalStorage) {
  g.AsyncLocalStorage = AsyncLocalStorage;
}
