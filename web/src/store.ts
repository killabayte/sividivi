// Everything the site remembers lies in the browser under this prefix. Sites under one github.io name share one
// storage. The number changes when old values can no longer be read.
const prefix = "sividivi:1:";
/** What a browser refused to keep. It lasts until the page is closed. */
const refused = new Map<string, string>();

/** The saved value, or `fallback` when there is none or when it is damaged. */
export function load<T>(key: string, fallback: T, valid: (value: unknown) => value is T): T {
  try {
    const kept = refused.get(key) ?? localStorage.getItem(prefix + key);
    if (kept === null) return fallback;
    const value: unknown = JSON.parse(kept);
    return valid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

/** Says whether the browser has kept the value. */
export function save(key: string, value: unknown): boolean {
  const text: string | undefined = JSON.stringify(value);
  if (text === undefined) return false;
  try {
    localStorage.setItem(prefix + key, text);
    refused.delete(key);
    return true;
  } catch {
    refused.set(key, text);
    return false;
  }
}

export function forget(key: string) {
  refused.delete(key);
  try {
    localStorage.removeItem(prefix + key);
  } catch {
    // It was never kept.
  }
}
