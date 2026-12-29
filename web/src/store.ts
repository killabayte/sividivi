// Everything the site remembers lies in the browser under this prefix. Sites under one github.io name share one
// storage. The number changes when old values can no longer be read.
const prefix = "sividivi:1:";

/** The saved value, or `fallback` when there is none, when it is damaged or when the browser refuses storage. */
export function load<T>(key: string, fallback: T, valid: (value: unknown) => value is T): T {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(prefix + key) ?? "null");
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Says whether the browser kept the value. */
export function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
