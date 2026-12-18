<script>
  import { theme, toggleTheme } from './theme.svelte.js';
  const dark = $derived(theme.mode === 'dark');
</script>

<button class="toggle" type="button" onclick={toggleTheme} aria-label={dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} title={dark ? 'Modo claro' : 'Modo oscuro'}>
  {#if dark}
    <!-- sol: círculo y rayos con trazo, como los demás íconos -->
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 8 A4 4 0 1 1 12 16 A4 4 0 1 1 12 8Z M12 2.5 L12 4.5 M12 19.5 L12 21.5 M2.5 12 L4.5 12 M19.5 12 L21.5 12 M5.3 5.3 L6.7 6.7 M17.3 17.3 L18.7 18.7 M5.3 18.7 L6.7 17.3 M17.3 6.7 L18.7 5.3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
  {:else}
    <!-- luna creciente con una estrellita -->
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 14.5 C17.8 15.1 16.5 15.4 15 15.4 C10.4 15.4 7 12 7 7.4 C7 5.9 7.4 4.5 8 3.4 C5 4.6 3 7.5 3 10.9 C3 15.9 7 20 12 20 C15.3 20 18 17.9 19 14.5Z M17 4 L17 7 M15.5 5.5 L18.5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
  {/if}
</button>

<style>
  .toggle { width: 44px; height: 44px; flex: none; border: 1.5px solid var(--ink); border-radius: 50%; background: transparent; color: var(--ink); display: inline-flex; align-items: center; justify-content: center; padding: 0; }
  .toggle:hover { background: var(--leaf); }
</style>
