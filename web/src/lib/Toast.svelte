<script>
  import { notify } from './notify.svelte.js';
</script>

<div role="status" aria-live="polite">
  {#if notify.toast}
    <a class="toast" href={notify.toast.href} onclick={() => (notify.toast = null)}>
      <span class="dot" aria-hidden="true"></span>
      <span class="txt"><b>{notify.toast.title}</b><span>{notify.toast.body}</span></span>
    </a>
  {/if}
</div>

<style>
  .toast { position: fixed; top: calc(10px + env(safe-area-inset-top)); left: 50%; transform: translateX(-50%); width: min(440px, calc(100% - 24px)); z-index: 25; display: flex; gap: 10px; align-items: center; padding: 12px 14px; background: var(--white); color: var(--ink); text-decoration: none; border: 1.5px solid var(--ink); border-radius: 12px; box-shadow: 0 10px 24px rgba(28, 33, 27, .18); animation: drop .3s ease-out; }
  .dot { width: 10px; height: 10px; flex: none; border-radius: 50%; background: var(--green); }
  .txt { display: flex; flex-direction: column; min-width: 0; font-size: 14px; }
  .txt b { font-weight: 500; }
  .txt span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--muted); }
  @keyframes drop { from { opacity: 0; transform: translate(-50%, -16px); } to { opacity: 1; transform: translate(-50%, 0); } }
</style>
