<script>
  import { pb, errorText } from '../lib/pb.js';
  import { go } from '../lib/router.svelte.js';
  import Logo from '../lib/Logo.svelte';
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import PlantArt from '../lib/PlantArt.svelte';

  let mode = $state(location.hash.includes('modo=registro') ? 'registro' : 'entrar');
  let name = $state('');
  let email = $state('');
  let password = $state('');
  let comuna = $state('');
  let adult = $state(false);
  let position = $state(null);
  let locating = $state(false);
  let busy = $state(false);
  let error = $state('');
  let info = $state('');

  function locate() {
    error = '';
    if (!navigator.geolocation) { error = 'Tu navegador no comparte ubicación. Puedes seguir igual.'; return; }
    locating = true;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        // Se redondea aquí y otra vez en el servidor: nunca guardamos tu casa exacta.
        position = { lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 };
        locating = false;
      },
      () => { locating = false; error = 'No pudimos obtener tu ubicación. Revisa los permisos del navegador.'; },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  }

  async function submit(ev) {
    ev.preventDefault();
    error = ''; info = '';
    busy = true;
    try {
      if (mode === 'registro') {
        if (!adult) throw new Error('Debes confirmar que tienes 18 años o más.');
        if (!position) throw new Error('Necesitamos tu ubicación aproximada para mostrarte jardines cercanos.');
        await pb.collection('users').create({
          name: name.trim(), email: email.trim(), password, passwordConfirm: password,
          comuna: comuna.trim(), adult: true, position, emailVisibility: false,
        });
      }
      await pb.collection('users').authWithPassword(email.trim(), password);
      go(mode === 'registro' ? '/jardin/nueva' : '/explorar');
    } catch (err) {
      error = errorText(err, 'No pudimos entrar. Revisa tu email y contraseña.');
    } finally {
      busy = false;
    }
  }

  async function forgot() {
    error = ''; info = '';
    if (!email.trim()) { error = 'Escribe tu email y vuelve a tocar “Olvidé mi contraseña”.'; return; }
    try {
      await pb.collection('users').requestPasswordReset(email.trim());
      info = 'Si el email existe, te enviamos un enlace para crear una nueva contraseña.';
    } catch (err) { error = errorText(err); }
  }
</script>

<main class="screen">
  <div class="between">
    <Logo />
    <ThemeToggle />
  </div>
  <div class="between head">
    <div class="titles">
      <span class="label">{mode === 'registro' ? 'Cuenta nueva' : 'Bienvenida de vuelta'}</span>
      <h1>{#if mode === 'registro'}Echa raíces en tu <span class="mark">barrio</span>{:else}Vuelve a tu <span class="mark">jardín</span>{/if}</h1>
    </div>
    <PlantArt kind="suculenta" size={80} />
  </div>

  <div class="tabs" role="tablist" aria-label="Modo">
    <button role="tab" type="button" aria-selected={mode === 'entrar'} onclick={() => (mode = 'entrar')}>Entrar</button>
    <button role="tab" type="button" aria-selected={mode === 'registro'} onclick={() => (mode = 'registro')}>Echar raíces</button>
  </div>

  <form class="card form" onsubmit={submit}>
    {#if mode === 'registro'}
      <div class="field">
        <label for="name">Cómo te llaman</label>
        <input id="name" class="input" autocomplete="nickname" maxlength="40" required bind:value={name} placeholder="Jo" />
      </div>
    {/if}
    <div class="field">
      <label for="email">Email</label>
      <input id="email" class="input" type="email" autocomplete="email" required bind:value={email} placeholder="tu@correo.cl" />
    </div>
    <div class="field">
      <label for="pw">Contraseña</label>
      <input id="pw" class="input" type="password" minlength="8" required autocomplete={mode === 'registro' ? 'new-password' : 'current-password'} bind:value={password} />
      {#if mode === 'registro'}<span class="hint">Mínimo 8 caracteres.</span>{/if}
    </div>

    {#if mode === 'registro'}
      <div class="field">
        <label for="comuna">Tu comuna</label>
        <input id="comuna" class="input" maxlength="60" required bind:value={comuna} placeholder="Ñuñoa" />
      </div>
      <div class="loc">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 21 C12 21 5 14 5 9 A7 7 0 0 1 19 9 C19 14 12 21 12 21Z M12 6.5 A2.5 2.5 0 1 1 12 11.5 A2.5 2.5 0 1 1 12 6.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" /></svg>
        <span class="loc-text">
          <b>{position ? 'Ubicación lista, con ~1 km de margen' : 'Ubicación aproximada'}</b>
          <span>Solo mostramos tu comuna y la distancia.</span>
        </span>
        <button type="button" class="link-btn" onclick={locate} disabled={locating}>{locating ? 'Buscando…' : position ? 'Actualizar' : 'Usar'}</button>
      </div>
      <label class="check">
        <input type="checkbox" bind:checked={adult} />
        <span>Tengo 18 años o más y acepto las <a href="#/reglas">reglas del vivero</a>: aquí se cambia, no se vende.</span>
      </label>
    {/if}

    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if info}<p class="ok-msg" role="status">{info}</p>{/if}

    <button class="btn primary block" disabled={busy}>{busy ? 'Un momento…' : mode === 'registro' ? 'Echar raíces' : 'Entrar'}</button>
    {#if mode === 'entrar'}<button type="button" class="link-btn" onclick={forgot}>Olvidé mi contraseña</button>{/if}
  </form>
</main>

<style>
  .head { align-items: flex-end; }
  .titles { display: flex; flex-direction: column; gap: 8px; }
  .tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border: 1.5px solid var(--ink); border-radius: var(--radius); overflow: hidden; }
  .tabs button { min-height: 44px; border: 0; background: transparent; font: 400 12px var(--mono); letter-spacing: 1.5px; text-transform: uppercase; }
  .tabs button[aria-selected='true'] { background: var(--ink); color: var(--paper); }
  .form { display: flex; flex-direction: column; gap: 14px; }
  .loc { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: var(--radius); background: var(--leaf); color: var(--green-text); }
  .loc-text { flex: 1; display: flex; flex-direction: column; gap: 2px; color: var(--ink); }
  .loc-text b { font-weight: 500; font-size: 15px; }
  .loc-text span { font-size: 13px; color: var(--body); }
  .check { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; line-height: 1.4; }
  .check input { width: 20px; height: 20px; accent-color: var(--green); margin: 0; flex: none; }
</style>
