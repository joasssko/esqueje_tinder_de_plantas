<script>
  import { route, go } from './lib/router.svelte.js';
  import { session, refreshSession } from './lib/session.svelte.js';
  import Home from './pages/Home.svelte';
  import Entrar from './pages/Entrar.svelte';
  import Explorar from './pages/Explorar.svelte';
  import Jardin from './pages/Jardin.svelte';
  import NuevaPlanta from './pages/NuevaPlanta.svelte';
  import Charlas from './pages/Charlas.svelte';
  import Chat from './pages/Chat.svelte';
  import Perfil from './pages/Perfil.svelte';
  import Reglas from './pages/Reglas.svelte';
  import PerfilPublico from './pages/PerfilPublico.svelte';
  import MatchOverlay from './lib/MatchOverlay.svelte';
  import Toast from './lib/Toast.svelte';
  import { startNotify, stopNotify } from './lib/notify.svelte.js';

  refreshSession();

  const PUBLIC = ['', 'entrar', 'reglas'];
  const first = $derived(route.parts[0] || '');

  $effect(() => {
    if (!session.user && !PUBLIC.includes(first)) go('/entrar');
    if (session.user && (first === '' || first === 'entrar')) go('/explorar');
  });

  // Avisos en tiempo real mientras haya sesión.
  $effect(() => {
    if (session.user?.id) startNotify();
    else stopNotify();
  });
</script>

{#if first === ''}
  <Home />
{:else if first === 'entrar'}
  <Entrar />
{:else if first === 'reglas'}
  <Reglas />
{:else if !session.user}
  <div class="screen"><div class="spin" aria-label="Cargando"></div></div>
{:else if first === 'explorar'}
  <Explorar />
{:else if first === 'jardin' && route.parts[1] === 'nueva'}
  <NuevaPlanta />
{:else if first === 'jardin'}
  <Jardin />
{:else if first === 'charlas' && route.parts[1]}
  {#key route.parts[1]}<Chat id={route.parts[1]} />{/key}
{:else if first === 'charlas'}
  <Charlas />
{:else if first === 'persona' && route.parts[1]}
  {#key route.parts[1]}<PerfilPublico id={route.parts[1]} />{/key}
{:else if first === 'perfil'}
  <Perfil />
{:else}
  <div class="screen empty">
    <h1>Esta maceta está vacía</h1>
    <p>No encontramos esa página.</p>
    <a class="btn primary" href="#/">Volver al inicio</a>
  </div>
{/if}

{#if session.user}
  <Toast />
  <MatchOverlay />
{/if}
