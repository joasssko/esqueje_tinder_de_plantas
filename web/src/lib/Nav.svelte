<script>
  import { route } from './router.svelte.js';
  import { notify } from './notify.svelte.js';
  let { gardenCount = null } = $props();
  const items = [
    { href: '#/explorar', key: 'explorar', label: 'Explorar', d: 'M5 20 C5 11 10 5 20 4 C20 13 14 19 5 20Z' },
    { href: '#/jardin', key: 'jardin', label: 'Mi jardín', d: 'M5 11 L19 11 L17 21 L7 21 Z M12 11 L12 5 M12 7 C9 4 6 5 6 5 M12 6 C14 3 18 4 18 4' },
    { href: '#/charlas', key: 'charlas', label: 'Charlas', d: 'M4 5 L20 5 L20 16 L10 16 L5 20 L5 16 L4 16 Z' },
    { href: '#/perfil', key: 'perfil', label: 'Perfil', d: 'M12 4 A4 4 0 1 1 12 12 A4 4 0 1 1 12 4Z M4 21 C4 16 8 14 12 14 C16 14 20 16 20 21' },
  ];
</script>

<nav aria-label="Principal">
  {#each items as it}
    {@const active = route.parts[0] === it.key}
    <a href={it.href} aria-current={active ? 'page' : undefined} class:active>
      <span class="ico">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={it.d} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      {#if it.key === 'charlas' && notify.unread > 0}<span class="badge" aria-label="{notify.unread} sin leer">{notify.unread > 9 ? '9+' : notify.unread}</span>{/if}
      </span>
      {it.label}{#if it.key === 'jardin' && gardenCount !== null}&nbsp;{gardenCount}/3{/if}
    </a>
  {/each}
</nav>

<style>
  nav { position: fixed; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); max-width: 480px; margin: 0 auto; background: var(--paper); border-top: 1.5px solid var(--ink); padding-bottom: env(safe-area-inset-bottom); z-index: 10; }
  a { min-height: 62px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; text-decoration: none; color: var(--muted); font: 400 10px var(--mono); letter-spacing: 1px; text-transform: uppercase; }
  a.active { color: var(--green-text); }
  .ico { position: relative; display: inline-flex; }
  .badge { position: absolute; top: -7px; right: -16px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: var(--clay); color: var(--on-accent); font: 500 11px/18px var(--sans); letter-spacing: 0; text-align: center; border: 2px solid var(--paper); box-sizing: content-box; }
</style>
