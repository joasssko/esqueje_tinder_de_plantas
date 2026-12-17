import PocketBase from 'pocketbase';

// La app se sirve desde el mismo PocketBase, así que la API está en el mismo origen.
export const pb = new PocketBase(window.location.origin);
pb.autoCancellation(false);

/** Mensaje legible a partir de un error de PocketBase. */
export function errorText(err, fallback = 'Algo se marchitó. Intenta de nuevo.') {
  const data = err?.response?.data;
  if (data && typeof data === 'object') {
    const first = Object.values(data).find((v) => v && v.message);
    if (first) return first.message;
  }
  return err?.response?.message || err?.message || fallback;
}

export function fileUrl(record, field = 'photo', thumb = '') {
  const name = record?.[field];
  if (!name) return '';
  return pb.files.getURL(record, name, thumb ? { thumb } : undefined);
}
