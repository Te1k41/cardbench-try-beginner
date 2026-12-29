// Keeps the deck in the browser on this computer.
(function (root) {
  const done = (request) =>
    new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

  async function openStore() {
    const request = indexedDB.open('card-maker', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('deck');
    const db = await done(request);
    let seen = 0; // how many saves this window knows of
    let queue = Promise.resolve();
    let newest;
    let waiting = null;

    // A second window of the app must not save older cards over newer ones.
    const write = (deck) =>
      new Promise((resolve, reject) => {
        const action = db.transaction('deck', 'readwrite');
        const table = action.objectStore('deck');
        const look = table.get('deck');
        look.onsuccess = () => {
          const rev = look.result ? look.result.rev : 0;
          if (rev !== seen) {
            reject(new Error('changed-elsewhere'));
            action.abort();
          } else table.put({ rev: seen + 1, deck }, 'deck');
        };
        action.oncomplete = () => {
          seen += 1;
          resolve();
        };
        action.onabort = () => reject(action.error || new Error('not saved'));
      });

    return {
      async load() {
        const found = await done(db.transaction('deck').objectStore('deck').get('deck'));
        seen = found ? found.rev : 0;
        return found ? found.deck : undefined;
      },
      save(deck) {
        newest = deck;
        if (!waiting) {
          waiting = queue.then(() => {
            waiting = null;
            return write(newest);
          });
          queue = waiting.catch(() => {});
        }
        return waiting;
      },
    };
  }

  root.openStore = openStore;
})(this);
