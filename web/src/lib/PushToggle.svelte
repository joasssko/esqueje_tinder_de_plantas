<script>
  import { notify, enablePush, disablePush, isIOS, isStandalone } from './notify.svelte.js';
  let { compact = false } = $props();
  let busy = $state(false);
  let error = $state('');

  const iosNeedsInstall = isIOS() && !isStandalone();

  async function toggle() {
    busy = true; error = '';
    try { notify.push.enabled ? await disablePush() : await enablePush(); }
    catch (err) { error = err.message; }
    busy = false;
  }
</script>

{#if iosNeedsInstall && notify.push.key}
  <div class="card box">
    <b>Avisos en iPhone</b>
    <p class="hint">Para recibir avisos de matches y mensajes, agrega Esqueje a tu pantalla de inicio: toca Compartir y luego “Agregar a inicio”. Ábrela desde ese ícono y activa los avisos aquí.</p>
  </div>
{:else if notify.push.supported && !(compact && notify.push.enabled)}
  <div class="card box">
    <div class="between">
      <span><b>Avisos en este dispositivo</b><br /><span class="hint">Cuando haya match o te escriban.</span></span>
      <button class="btn small" class:primary={!notify.push.enabled} onclick={toggle} disabled={busy || notify.push.permission === 'denied'}>
        {notify.push.enabled ? 'Desactivar' : 'Activar'}
      </button>
    </div>
    {#if notify.push.permission === 'denied'}<p class="hint">Los bloqueaste en el navegador. Actívalos desde los ajustes del sitio.</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
  </div>
{/if}

<style>
  .box { display: flex; flex-direction: column; gap: 8px; }
  .box b { font-weight: 500; }
</style>
