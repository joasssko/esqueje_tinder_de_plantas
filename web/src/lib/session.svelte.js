import { pb } from './pb.js';

// Estado de sesión reactivo (Svelte 5 runes).
export const session = $state({ user: pb.authStore.isValid ? pb.authStore.record : null });

pb.authStore.onChange(() => {
  session.user = pb.authStore.isValid ? pb.authStore.record : null;
});

export async function refreshSession() {
  if (!pb.authStore.isValid) return;
  try {
    await pb.collection('users').authRefresh();
  } catch {
    pb.authStore.clear();
  }
}

export function logout() {
  pb.authStore.clear();
  location.hash = '#/';
}
