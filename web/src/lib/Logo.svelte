<script>
  let { href = '#/', size = 22 } = $props();
</script>

<a {href} class="logo" style="font-size:{size}px">
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 21 C5 12 10 6 20 4 C20 13 14 19 5 21Z M5 21 C9 15 12 12 16 9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
  esqueje
</a>

<style>
  .logo { display: inline-flex; align-items: center; gap: 8px; color: var(--green-text); font-family: var(--display); font-weight: 600; letter-spacing: -0.5px; text-decoration: none; min-height: 44px; }
</style>
