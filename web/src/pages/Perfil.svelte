<script>
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import { pb, errorText } from '../lib/pb.js';
  import { session, logout } from '../lib/session.svelte.js';
  import { FORM } from '../lib/catalog.js';
  import Nav from '../lib/Nav.svelte';
  import PushToggle from '../lib/PushToggle.svelte';

  let name = $state(session.user?.name || '');
  let comuna = $state(session.user?.comuna || '');
  let wants = $state([...(session.user?.wants || [])]);
  let tip = $state(session.user?.tip || '');
  let position = $state(null);
  let msg = $state('');
  let error = $state('');
  let busy = $state(false);
  let deleting = $state(false);

  function toggleWant(v) {
    wants = wants.includes(v) ? wants.filter((w) => w !== v) : [...wants, v];
  }

  function locate() {
    error = '';
    navigator.geolocation?.getCurrentPosition(
      (p) => { position = { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }; msg = 'Ubicación lista. Guarda para aplicarla.'; },
      () => { error = 'No pudimos obtener tu ubicación. Revisa los permisos.'; },
      { timeout: 15000, maximumAge: 600000 },
    );
  }

  async function save(ev) {
    ev.preventDefault();
    busy = true; msg = ''; error = '';
    try {
      const data = { name: name.trim(), comuna: comuna.trim(), wants, tip: tip.trim() };
      if (position) data.position = position;
      await pb.collection('users').update(session.user.id, data);
      await pb.collection('users').authRefresh();
      position = null;
      msg = 'Perfil guardado.';
    } catch (err) { error = errorText(err); }
    busy = false;
  }

  async function destroy() {
    try {
      await pb.collection('users').delete(session.user.id);
      logout();
    } catch (err) { error = errorText(err); }
  }
</script>

<main class="screen with-nav">
  <div class="between">
    <span class="label">Perfil</span>
    <ThemeToggle />
  </div>
  <h1>Tu <span class="mark">maceta</span></h1>
  <form class="card form" onsubmit={save}>
    <div class="field"><label for="n">Cómo te llaman</label><input id="n" class="input" maxlength="40" bind:value={name} required /></div>
    <div class="field"><label for="c">Comuna</label><input id="c" class="input" maxlength="60" bind:value={comuna} /></div>
    <div class="field">
      <span class="label">Qué buscas</span>
      <div class="chips">
        {#each FORM as f}<button type="button" class="chip" aria-pressed={wants.includes(f.v)} onclick={() => toggleWant(f.v)}>{f.label}</button>{/each}
      </div>
    </div>
    <div class="field">
      <label for="tip">El dato de la señora de las plantas</label>
      <textarea id="tip" class="input" maxlength="250" rows="3" bind:value={tip} placeholder="Tu mejor secreto de cuidado. Ej: el agua de cocer huevos, ya fría, le encanta a los helechos."></textarea>
      <span class="hint count">{tip.length}/250 · Lo verán quienes hagan match contigo y quienes vean tu jardín.</span>
    </div>
    <div class="between">
      <span class="hint">Tu ubicación se guarda con ~1 km de margen.</span>
      <button type="button" class="link-btn" onclick={locate}>Actualizar ubicación</button>
    </div>
    {#if msg}<p class="ok-msg" role="status">{msg}</p>{/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button class="btn primary block" disabled={busy}>Guardar</button>
  </form>
  <PushToggle />
  <a href="#/reglas">Reglas del vivero</a>
  <button class="btn block" onclick={logout}>Cerrar sesión</button>
  {#if deleting}
    <div class="card danger-box">
      <p>Se borran tu cuenta, tus plantas y tus conversaciones. No se puede deshacer.</p>
      <div class="row"><button class="btn small danger" onclick={destroy}>Borrar mi cuenta</button><button class="link-btn" onclick={() => (deleting = false)}>Cancelar</button></div>
    </div>
  {:else}
    <button class="link-btn danger-link" onclick={() => (deleting = true)}>Borrar mi cuenta</button>
  {/if}
</main>
<Nav />

<style>
  .form { display: flex; flex-direction: column; gap: 14px; }
  .danger-box { border: 1.5px solid var(--clay-dark); display: flex; flex-direction: column; gap: 10px; }
  .danger-link { color: var(--clay-dark); align-self: flex-start; }
</style>
