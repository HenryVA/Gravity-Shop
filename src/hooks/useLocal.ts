import { useSyncExternalStore } from 'react';

const cache = new Map<string, { raw: string | null; value: unknown }>();

function snapshot<T>(key: string, fallback: T): T {
  const raw = localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw) {
    try { value = JSON.parse(raw) as T; } catch { value = fallback; }
  }
  cache.set(key, { raw, value });
  return value;
}

function subscribe(cb: () => void) {
  window.addEventListener('gs-change', cb);
  window.addEventListener('storage', cb); // cambios hechos desde otra pestaña
  return () => {
    window.removeEventListener('gs-change', cb);
    window.removeEventListener('storage', cb);
  };
}

/** Lee una clave de LocalStorage y se actualiza sola cuando cambia (misma pestaña u otra). */
export function useLocal<T>(key: string, fallback: T): T {
  return useSyncExternalStore(subscribe, () => snapshot(key, fallback), () => fallback);
}
