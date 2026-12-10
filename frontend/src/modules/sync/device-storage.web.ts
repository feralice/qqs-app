import { createBrowserKeyValueStorage, type KeyValueStorage } from "./key-value-storage";

export const deviceStorage: KeyValueStorage = createBrowserKeyValueStorage(
  typeof localStorage === "undefined" ? undefined : localStorage,
);
