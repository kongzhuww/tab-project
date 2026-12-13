// Narrow, deterministic IndexedDB transaction fixture. No disk/browser/user data.
// Models transaction completion and atomic rollback; not a substitute for browser IDB acceptance.
export function memoryIndexedDB() {
  const databases = new Map();
  const state = { failCommit: false };
  const clone = value => {
    if (!value || typeof value !== 'object' || value instanceof Blob) return value;
    if (Array.isArray(value)) return value.map(clone);
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]));
  };
  function database(name) {
    const stores = new Map();
    const db = {
      stores,
      objectStoreNames: { contains: name => stores.has(name) },
      createObjectStore(name, options = {}) {
        stores.set(name, { keyPath: options.keyPath, values: new Map() });
        return { createIndex() {} };
      },
      close() {},
      transaction(names, mode) {
        const list = Array.isArray(names) ? names : [names];
        const staged = new Map(list.map(name => {
          const store = stores.get(name);
          if (!store) throw new Error(`Missing fixture store: ${name}`);
          return [name, { keyPath: store.keyPath, values: new Map([...store.values].map(([k, v]) => [k, clone(v)])) }];
        }));
        let pending = 0, finished = false;
        const tx = {
          error: null,
          abort() {
            if (finished) return;
            finished = true;
            tx.error = new Error('fixture transaction aborted');
            queueMicrotask(() => tx.onabort?.());
          },
          objectStore(name) {
            const store = staged.get(name);
            const request = action => {
              pending++;
              const req = {};
              queueMicrotask(() => {
                if (!finished) {
                  try { req.result = clone(action()); req.onsuccess?.(); }
                  catch (error) { req.error = error; tx.error = error; req.onerror?.(); tx.abort(); }
                }
                pending--;
                finish();
              });
              return req;
            };
            return {
              get: key => request(() => store.values.get(key)),
              getAll: () => request(() => [...store.values.values()]),
              put: (value, key) => request(() => {
                const id = key ?? value[store.keyPath];
                if (id === undefined) throw new Error('fixture key missing');
                store.values.set(id, clone(value));
                return id;
              }),
              clear: () => request(() => store.values.clear()),
              delete: key => request(() => store.values.delete(key)),
            };
          },
        };
        function finish() {
          if (pending || finished) return;
          // IDB completes after all request callbacks have had a chance to enqueue more work.
          queueMicrotask(() => {
            if (pending || finished) return;
            if (mode === 'readwrite' && state.failCommit) {
              state.failCommit = false;
              tx.abort();
              return;
            }
            finished = true;
            if (mode === 'readwrite') for (const [name, store] of staged) stores.set(name, store);
            tx.oncomplete?.();
          });
        }
        queueMicrotask(finish);
        return tx;
      },
    };
    databases.set(name, db);
    return db;
  }
  return {
    state,
    reset() {
      for (const db of databases.values()) for (const store of db.stores.values()) store.values.clear();
      state.failCommit = false;
    },
    open(name) {
      const request = {};
      queueMicrotask(() => {
        const existing = databases.get(name);
        request.result = existing || database(name);
        if (!existing) request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
}
