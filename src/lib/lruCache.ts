/** A small cache that forgets the least recently used entry once it is full. */
export interface LruCache<V> {
  /** The value for `key`, which also makes it the most recently used. */
  get(key: string): V | undefined;
  /** Stores a value, forgetting the least recently used entry if the cache is full. */
  set(key: string, value: V): void;
  readonly size: number;
}

export const createLruCache = <V>(capacity: number): LruCache<V> => {
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new RangeError(`Cache capacity must be a positive whole number, not ${capacity}`);
  }
  // A Map keeps insertion order, so its first key is always the least recently used.
  const entries = new Map<string, V>();
  return {
    get(key) {
      if (!entries.has(key)) {
        return undefined;
      }
      const value = entries.get(key) as V;
      entries.delete(key);
      entries.set(key, value);
      return value;
    },
    set(key, value) {
      entries.delete(key);
      entries.set(key, value);
      if (entries.size > capacity) {
        entries.delete(entries.keys().next().value as string);
      }
    },
    get size() {
      return entries.size;
    },
  };
};
