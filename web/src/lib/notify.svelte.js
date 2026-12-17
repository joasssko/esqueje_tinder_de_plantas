// Avisos dentro de la app: mensajes sin leer, matches por ver y avisos push.
import { pb } from './pb.js';
import { route } from './router.svelte.js';

export const notify = $state({
  unread: 0,
  byMatch: {},
  pending: [],      // matches que la persona todavía no vio (animación)
  current: null,    // match que se está mostrando
  toast: null,      // { title, body, href }
  tick: 0,          // sube con cada mensaje o match nuevo (para recargar listas)
  push: { key: '', supported: false, permission: 'default', enabled: false },
});

let started = false;
let unsubs = [];
let toastTimer = null;

function setBadge() {
  try {
    if (notify.unread > 0) navigator.setAppBadge?.(notify.unread);
    else navigator.clearAppBadge?.();
  } catch {}
}

export async function refreshInbox() {
  if (!pb.authStore.isValid) return;
  try {
    const r = await pb.send('/api/esqueje/inbox', {});
    const openChat = openChatId();
    if (openChat && r.byMatch[openChat]) {
      r.unread -= r.byMatch[openChat];
      delete r.byMatch[openChat];
      markRead(openChat);
    }
    notify.unread = r.unread;
    notify.byMatch = r.byMatch;
    const known = new Set(notify.pending.map((m) => m.id).concat(notify.current ? [notify.current.id] : []));
    notify.pending = [...notify.pending, ...r.pending.filter((m) => !known.has(m.id))];
    if (!notify.current && notify.pending.length) showNext();
    setBadge();
  } catch {}
}

function openChatId() {
  return route.parts[0] === 'charlas' && route.parts[1] ? route.parts[1] : null;
}

function showNext() {
  notify.current = notify.pending.shift() || null;
}

/** Muestra la animación de match (la usa también Explorar al hacer match en el momento). */
export function showMatch(m, alreadySeen = true) {
  if (alreadySeen) m = { ...m, seen: true };
  if (notify.current) notify.pending = [m, ...notify.pending];
  else notify.current = m;
}

export async function closeMatch() {
  const m = notify.current;
  notify.current = null;
  if (m && !m.seen) {
    try { await pb.send(`/api/esqueje/matches/${m.id}/seen`, { method: 'POST' }); } catch {}
  }
  if (notify.pending.length) setTimeout(showNext, 300);
}

export async function markRead(matchId) {
  if (notify.byMatch[matchId]) {
    notify.unread = Math.max(0, notify.unread - notify.byMatch[matchId]);
    const { [matchId]: _, ...rest } = notify.byMatch;
    notify.byMatch = rest;
    setBadge();
  }
  try { await pb.send(`/api/esqueje/matches/${matchId}/read`, { method: 'POST' }); } catch {}
}

function showToast(t) {
  notify.toast = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (notify.toast = null), 5000);
}

export async function startNotify() {
  if (started || !pb.authStore.isValid) return;
  started = true;
  const me = pb.authStore.record.id;
  await refreshInbox();
  try {
    unsubs.push(await pb.collection('messages').subscribe('*', (ev) => {
      if (ev.action !== 'create' || ev.record.sender === me) return;
      const mid = ev.record.match;
      if (openChatId() === mid && document.visibilityState === 'visible') { markRead(mid); return; }
      notify.byMatch = { ...notify.byMatch, [mid]: (notify.byMatch[mid] || 0) + 1 };
      notify.unread += 1;
      notify.tick += 1;
      setBadge();
      const toast = { title: 'Mensaje nuevo', body: ev.record.text, href: `#/charlas/${mid}` };
      showToast(toast);
      pb.collection('users').getOne(ev.record.sender, { fields: 'name' })
        .then((u) => { if (notify.toast?.href === toast.href && u.name) notify.toast = { ...notify.toast, title: u.name }; })
        .catch(() => {});
    }));
    unsubs.push(await pb.collection('matches').subscribe('*', (ev) => {
      // match nuevo creado por la otra persona: me toca ver la animación
      if (ev.action === 'create') notify.tick += 1;
      if (ev.action === 'create' && ev.record.user_b === me) refreshInbox();
    }));
  } catch {}
  document.addEventListener('visibilitychange', onVisible);
  initPush();
}

function onVisible() {
  if (document.visibilityState === 'visible') refreshInbox();
}

export async function stopNotify() {
  started = false;
  for (const u of unsubs) { try { await u(); } catch {} }
  unsubs = [];
  document.removeEventListener('visibilitychange', onVisible);
  notify.unread = 0; notify.byMatch = {}; notify.pending = []; notify.current = null; notify.toast = null;
  setBadge();
}

// ---------------------------------------------------------------- push
function urlB64ToUint8Array(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
export function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
}

async function initPush() {
  try {
    const cfg = await pb.send('/api/esqueje/config', {});
    notify.push.key = cfg.push || '';
  } catch {}
  notify.push.supported = !!(notify.push.key && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window);
  if (!notify.push.supported) return;
  notify.push.permission = Notification.permission;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  notify.push.enabled = !!sub && Notification.permission === 'granted';
  // renueva la suscripción en el servidor (por si cambió de cuenta en este dispositivo)
  if (notify.push.enabled) await pb.send('/api/esqueje/push/subscribe', { method: 'POST', body: sub.toJSON() }).catch(() => {});
}

export async function enablePush() {
  if (!notify.push.supported) throw new Error('Este navegador no permite avisos.');
  const perm = await Notification.requestPermission();
  notify.push.permission = perm;
  if (perm !== 'granted') throw new Error('Los avisos quedaron bloqueados. Puedes activarlos en los ajustes del navegador.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(notify.push.key) });
  await pb.send('/api/esqueje/push/subscribe', { method: 'POST', body: sub.toJSON() });
  notify.push.enabled = true;
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) {
    await pb.send('/api/esqueje/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }).catch(() => {});
    await sub.unsubscribe();
  }
  notify.push.enabled = false;
}
