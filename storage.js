/* Lumen browser storage adapter.
   Persistent storage is best-effort; a volatile in-memory fallback keeps the
   current session usable when browser storage is blocked or quota-limited. */
(function attachLumenStorage(root) {
  'use strict';

  const volatile = new Map();
  const volatileOnly = new Set();
  const quarantined = new Map();
  const warnings = [];
  const warningKeys = new Set();

  function warn(key, message) {
    const id = String(key) + '|' + String(message);
    if (warningKeys.has(id)) return;
    warningKeys.add(id);
    const warning = { key: String(key), message: String(message) };
    warnings.push(warning);
    if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
      try {
        root.dispatchEvent(new root.CustomEvent('lumen:storage-warning', { detail: warning }));
      } catch (_) {}
    }
  }

  function get(key) {
    const name = String(key);
    if (volatileOnly.has(name) && volatile.has(name)) return volatile.get(name);
    try {
      const value = root.localStorage?.getItem(name);
      if (value !== null && value !== undefined) {
        volatile.set(name, value);
        return value;
      }
    } catch (_) {
      warn(name, 'Browser storage is unavailable; this value may exist only for the current session.');
    }
    return volatile.has(name) ? volatile.get(name) : null;
  }

  function set(key, value) {
    const name = String(key);
    const normalized = String(value);
    volatile.set(name, normalized);
    try {
      if (!root.localStorage) throw new Error('Browser storage is unavailable.');
      if (quarantined.has(name)) {
        const backupKey = 'LUMEN_RECOVERY_BACKUP_V1_' + name;
        const existingBackup = root.localStorage.getItem(backupKey);
        if (existingBackup === null) {
          root.localStorage.setItem(backupKey, quarantined.get(name));
        }
      }
      root.localStorage.setItem(name, normalized);
      quarantined.delete(name);
      volatileOnly.delete(name);
      return { ok: true, persisted: true };
    } catch (_) {
      volatileOnly.add(name);
      warn(name, 'Could not persist this value; it remains available only for the current session.');
      return { ok: true, persisted: false };
    }
  }

  function remove(key) {
    const name = String(key);
    volatile.delete(name);
    volatileOnly.delete(name);
    try {
      root.localStorage?.removeItem(name);
      return { ok: true };
    } catch (_) {
      warn(name, 'Could not remove the persistent browser value.');
      return { ok: false };
    }
  }

  function readJson(key, fallback, validate) {
    const raw = get(key);
    if (raw === null || raw === '') return fallback;
    let value;
    try {
      value = JSON.parse(raw);
    } catch (_) {
      quarantined.set(String(key), raw);
      warn(key, 'Saved data is malformed JSON; Lumen loaded a safe default and will preserve the original before any replacement.');
      return fallback;
    }
    if (typeof validate === 'function' && !validate(value)) {
      quarantined.set(String(key), raw);
      warn(key, 'Saved data has an unsupported structure; Lumen loaded a safe default and will preserve the original before any replacement.');
      return fallback;
    }
    return value;
  }

  function getWarnings() {
    return warnings.map(item => ({ ...item }));
  }

  root.LumenStorage = Object.freeze({ get, set, remove, readJson, getWarnings });
})(typeof window !== 'undefined' ? window : globalThis);
