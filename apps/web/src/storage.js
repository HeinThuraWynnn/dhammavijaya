import { emptyPractice } from '@repo/shared';

let database;

function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('dhamma-vijaya', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('practice');
    request.onsuccess = () => {
      const connection = request.result;
      connection.onversionchange = () => {
        connection.close();
        database = undefined;
      };
      resolve(connection);
    };
    request.onerror = () => {
      database = undefined;
      reject(request.error);
    };
  });
  return database;
}

/** @type {import('@repo/shared').PracticeStorage['updatePractice']} */
export async function updatePractice(update) {
  const connection = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = connection.transaction('practice', 'readwrite');
    const store = transaction.objectStore('practice');
    const request = store.get('state');
    let next;
    let failure;
    request.onsuccess = () => {
      try {
        const previous = request.result ?? emptyPractice();
        next = update(previous);
        if (next !== previous) store.put(next, 'state');
      } catch (error) {
        failure = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(next);
    transaction.onabort = () => reject(failure ?? transaction.error);
  });
}
