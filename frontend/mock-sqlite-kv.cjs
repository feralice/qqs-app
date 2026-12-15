const memoryStore = new Map();

const Storage = {
  getItem: async (key) => memoryStore.get(key) ?? null,
  setItem: async (key, value) => {
    memoryStore.set(key, value);
  },
  removeItem: async (key) => {
    memoryStore.delete(key);
  },
  getAllKeys: async () => [...memoryStore.keys()],
};

module.exports = Storage;
module.exports.default = Storage;
