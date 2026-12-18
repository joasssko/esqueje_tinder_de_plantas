<script>
  import { pb, errorText } from '../lib/pb.js';
  import { session } from '../lib/session.svelte.js';
  import { FORM_LABEL } from '../lib/catalog.js';
  import Logo from '../lib/Logo.svelte';
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import Nav from '../lib/Nav.svelte';
  import PlantArt from '../lib/PlantArt.svelte';
  import { showMatch } from '../lib/notify.svelte.js';

  const BASE_RADII = [1, 3, 5, 10, 25, 50];
  let world = $state(false); // "Todo el mundo" (modo testing, se activa en /_/ → ajustes)
  const RADII = $derived(world ? [...BASE_RADII, 'all'] : BASE_RADII);
  let km = $state(1);
  const kmLabel = $derived(km === 'all' ? 'Todo el mundo' : `A ${km} km o menos`);

  function savedKm() {
    let v = null;
    try { v = localStorage.getItem('esqueje.km'); } catch {}
    if (v === 'all') return world ? 'all' : 1;
    const n = Number(v);
    if (BASE_RADII.includes(n)) return n;
    return world ? 'all' : 1;
  }
  let gardens = $state([]);
  let located = $state(true);
  let loading = $state(true);
  let error = $state('');
  let featured = $state(0);
  let busy = $state(false);
  let myCount = $state(null);
  let details = $state(false);

  // arrastre
  let dx = $state(0);
  let dragging = $state(false);
  let startX = 0;

  const garden = $derived(gardens[0]);
  const plant = $derived(garden?.plants[featured] ?? garden?.plants[0]);

  async function load() {
    loading = true;
    error = '';
    try {
      const res = await pb.send(`/api/esqueje/feed?km=${km}`, {});
      if (res.km !== km) km = res.km; // si "Todo el mundo" se apagó, el servidor vuelve a 1 km
      gardens = res.gardens;
      located = res.located;
      featured = 0;
      myCount = (await pb.collection('plants').getList(1, 1, { filter: pb.filter('owner = {:u} && status = "active"', { u: session.user.id }) })).totalItems;
    } catch (err) { error = errorText(err); }
    loading = false;
  }
  async function init() {
    try { world = !!(await pb.send('/api/esqueje/config', {})).world; } catch {}
    km = savedKm();
    load();
  }
  init();

  function nextRadius() {
    km = RADII[(RADII.indexOf(km) + 1) % RADII.length];
    try { localStorage.setItem('esqueje.km', String(km)); } catch {}
    load();
  }

  async function swipe(action) {
    if (!plant || busy) return;
    busy = true;
    error = '';
    const g = garden;
    try {
      const res = await pb.send('/api/esqueje/swipe', { method: 'POST', body: { plant: plant.id, action } });
      if (res.match) showMatch(res.match);
      // Saca la planta respondida; si al jardín le quedan plantas, vuelve al final de la fila.
      const rest = g.plants.filter((p) => p.id !== plant.id);
      gardens = rest.length && action === 'pass' ? [...gardens.slice(1), { ...g, plants: rest }] : gardens.slice(1);
      featured = 0;
      details = false;
    } catch (err) { error = errorText(err); }
    dx = 0;
    busy = false;
  }

  function down(e) {
    if (e.target.closest('button,a')) return;
    dragging = true;
    startX = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) { if (dragging) dx = e.clientX - startX; }
  function up() {
    if (!dragging) return;
    dragging = false;
    if (dx > 110) swipe('like');
    else if (dx < -110) swipe('pass');
    else dx = 0;
  }
  function onKey(e) {
    if (e.key === 'ArrowRight') swipe('like');
    if (e.key === 'ArrowLeft') swipe('pass');
  }

  const bg = ['#E3ECD9', '#F4DCCF', '#EFEBE1'];
</script>

<main class="screen with-nav">
  <div class="between">
    <Logo />
    <div class="row tools">
      <button class="chip" onclick={nextRadius} aria-label="Cambiar distancia, ahora: {kmLabel}">{kmLabel}</button>
      <ThemeToggle />
    </div>
  </div>

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if myCount === 0}
    <a class="ok-msg tip" href="#/jardin/nueva">Para hacer match necesitas al menos una planta en tu jardín. <b>Plantar la primera</b></a>
  {/if}

  {#if loading}
    <div class="empty"><div class="spin" aria-label="Cargando jardines"></div></div>
  {:else if !garden}
    <div class="empty">
      <PlantArt kind="helecho" size={120} />
      <h2>No hay más jardines por aquí</h2>
      <p>{km === 'all' ? 'Ya viste todos los jardines. Vuelve en unos días.' : located ? `Ya viste todo lo que hay a ${km} km. Amplía la distancia o vuelve en unos días.` : 'Activa tu ubicación en Perfil para ver jardines cercanos.'}</p>
      {#if RADII.indexOf(km) < RADII.length - 1}<button class="btn primary" onclick={nextRadius}>Buscar más lejos</button>{/if}
    </div>
  {:else}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
    <article class="garden" class:dragging style="transform: translateX({dx}px) rotate({dx / 25 - 1}deg)"
      onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up}
      tabindex="0" onkeydown={onKey} aria-label="Jardín de {garden.name}. Flecha derecha para me gusta, izquierda para pasar.">
      {#if dx > 40}<span class="stamp like">Me gusta</span>{/if}
      {#if dx < -40}<span class="stamp pass">Paso</span>{/if}
      <div class="mosaic" class:single={garden.plants.length === 1}>
        <div class="big" style="background:{bg[featured % 3]}">
          {#if plant.photo}<img src={plant.photo} alt="{plant.species} {plant.variety}" draggable="false" />{:else}<PlantArt kind={plant.kind} size={170} />{/if}
          <span class="tag top">En juego</span>
          <span class="tag">{plant.species} · {plant.variety}</span>
        </div>
        {#each garden.plants as p, i (p.id)}
          {#if i !== featured}
            <button class="small" style="background:{bg[i % 3]}" onclick={() => (featured = i)} aria-label="Poner en juego {p.species} {p.variety}">
              {#if p.thumb}<img src={p.thumb} alt="" draggable="false" />{:else}<PlantArt kind={p.kind} size={110} />{/if}
              <span class="tag">{p.species}</span>
              <span class="tag top right">Toca</span>
            </button>
          {/if}
        {/each}
      </div>
      <div class="info">
        <div class="between">
          <h2>El jardín de {garden.name}</h2>
          {#if garden.distance}<span class="label green">{garden.distance} km</span>{/if}
        </div>
        <span class="hint">{garden.comuna}{garden.exchanges ? ` · ${garden.exchanges} ${garden.exchanges === 1 ? 'intercambio cerrado' : 'intercambios cerrados'}` : ' · recién plantado'}</span>
        {#if garden.wants?.length}
          <div class="row wants"><span class="label">Busca</span>{#each garden.wants as w}<span class="pill">{FORM_LABEL[w]}</span>{/each}</div>
        {/if}
        {#if details && plant.note}<p class="note">“{plant.note}”</p>{/if}
        {#if details && garden.tip}<p class="dato"><span class="label">El dato de {garden.name}</span>“{garden.tip}”</p>{/if}
      </div>
    </article>

    <p class="center hint">Toca otra planta para ponerla en juego.<br />Tu like va a: <b class="green">{plant.species} {plant.variety}</b></p>

    <div class="actions">
      <button class="round" onclick={() => swipe('pass')} disabled={busy} aria-label="Dejar en maceta">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
      </button>
      <button class="round sm" onclick={() => (details = !details)} aria-pressed={details} aria-label="Ver la nota y el dato" disabled={!plant.note && !garden.tip}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 11 L12 17 M12 7 L12 7.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /><path d="M12 3 A9 9 0 1 1 12 21 A9 9 0 1 1 12 3Z" stroke="currentColor" stroke-width="2" /></svg>
      </button>
      <button class="round like" onclick={() => swipe('like')} disabled={busy} aria-label="Quiero su {plant.species}">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 20 C5 11 10 5 20 4 C20 13 14 19 5 20Z M5 20 C9 14 12 11 16 8" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </div>
  {/if}
</main>
<Nav gardenCount={myCount} />


<style>
  .tools { display: flex; align-items: center; gap: 8px; }
  .tip { text-decoration: none; display: block; }
  .garden { position: relative; background: var(--white); border: 1.5px solid var(--ink); border-radius: 14px; overflow: hidden; box-shadow: 0 12px 28px rgba(28, 33, 27, .12); touch-action: pan-y; user-select: none; transition: transform .25s ease; }
  .garden.dragging { transition: none; }
  .mosaic { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(2, minmax(0, 1fr)); aspect-ratio: 1 / 1; gap: 3px; background: var(--ink); }
  .mosaic.single { grid-template-columns: 1fr; }
  .big { grid-row: 1 / 3; position: relative; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .small { position: relative; border: 0; padding: 0; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .big img, .small img { width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; }
  .tag { position: absolute; left: 8px; bottom: 8px; padding: 4px 8px; border-radius: 4px; background: var(--white); color: var(--ink); font: 400 10px var(--mono); letter-spacing: .5px; text-transform: uppercase; max-width: calc(100% - 16px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tag.top { top: 8px; bottom: auto; background: var(--green); color: var(--on-accent); }
  .tag.top.right { left: auto; right: 8px; background: var(--white); color: var(--ink); border: 1px solid var(--ink); font-size: 9px; }
  .info { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 6px; }
  .wants { flex-wrap: wrap; gap: 6px; }
  .pill { padding: 4px 10px; border-radius: 12px; background: var(--leaf); font-size: 13px; }
  .note { font-size: 14px; }
  .dato { margin: 4px 0 0; padding: 10px 12px; border-radius: 8px; background: var(--leaf); font-size: 14px; display: flex; flex-direction: column; gap: 4px; }
  .stamp { position: absolute; top: 20px; z-index: 2; padding: 6px 12px; border: 3px solid; border-radius: 6px; font: 400 16px var(--mono); text-transform: uppercase; background: var(--white); }
  .stamp.like { left: 20px; color: var(--green-text); transform: rotate(-12deg); }
  .stamp.pass { right: 20px; color: var(--clay-dark); transform: rotate(12deg); }
  .center { text-align: center; }
  .green { color: var(--green-text); font-weight: 500; }
  .actions { display: flex; justify-content: center; align-items: center; gap: 22px; }
  .round { width: 62px; height: 62px; border-radius: 50%; border: 1.5px solid var(--ink); background: var(--white); display: flex; align-items: center; justify-content: center; }
  .round.sm { width: 48px; height: 48px; background: transparent; }
  .round.like { background: var(--green); border-color: var(--green); }
</style>
