// Everything the site remembers lies in the browser under this prefix. Sites under one github.io name share one
// storage. The number changes when old values can no longer be read.
const prefix = "sividivi:1:";

/** The saved value, or `fallback` when there is none, when it is damaged or when the browser refuses storage. */
export function load<T>(key: string, fallback: T, valid: (value: unknown) => value is T): T {
  try {
    const kept = localStorage.getItem(prefix + key);
    if (kept === null) return fallback;
    const value: unknown = JSON.parse(kept);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Returns false if the value cannot be written as JSON or the browser refuses to keep it. */
export function save(key: string, value: unknown): boolean {
  try {
    const text: string | undefined = JSON.stringify(value);
    if (text === undefined) return false;
    localStorage.setItem(prefix + key, text);
    return true;
  } catch {
    return false;
  }
}
