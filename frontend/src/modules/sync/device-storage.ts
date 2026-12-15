import Storage from "expo-sqlite/kv-store";

import type { KeyValueStorage } from "./key-value-storage";

export const deviceStorage: KeyValueStorage = {
  getItem: (key) => Storage.getItem(key),
  setItem: (key, value) => Storage.setItem(key, value),
  removeItem: async (key) => {
    await Storage.removeItem(key);
  },
  keys: () => Storage.getAllKeys(),
};
