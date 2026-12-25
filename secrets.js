/* Lumen ephemeral browser credentials.
   Secrets live only in this page's memory. They are still readable by scripts
   running on this origin; use narrowly scoped credentials and trusted code. */
(function attachLumenSecrets(root) {
  'use strict';

  const values = new Map();
  const warnings = [];
  const legacyKeys = ['LUMEN_GEMINI_KEY', 'LUMEN_GITHUB_PAT'];

  for (const key of legacyKeys) {
    try {
      const legacyValue = root.localStorage?.getItem(key);
      if (legacyValue) values.set(key, legacyValue);
      root.localStorage?.removeItem(key);
    } catch (_) {
      warnings.push({
        key,
        message: 'A legacy persistent credential could not be cleared. Remove it from this site’s browser storage manually.'
      });
    }
  }

  function set(key, value) {
    const name = String(key);
    const normalized = String(value ?? '');
    if (!normalized) {
      values.delete(name);
      return { ok: true };
    }
    values.set(name, normalized);
    return { ok: true, sessionOnly: true };
  }

  function get(key) {
    return values.get(String(key)) ?? null;
  }

  function remove(key) {
    values.delete(String(key));
    return { ok: true };
  }

  function getWarnings() {
    return warnings.map(item => ({ ...item }));
  }

  root.LumenSecrets = Object.freeze({ set, get, remove, getWarnings });
})(typeof window !== 'undefined' ? window : globalThis);
