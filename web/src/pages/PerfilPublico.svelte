<script>
  import { pb, errorText } from '../lib/pb.js';
  import { session } from '../lib/session.svelte.js';
  import { FORM_LABEL } from '../lib/catalog.js';
  import PlantArt from '../lib/PlantArt.svelte';

  let { id } = $props();
  let person = $state(null);
  let error = $state('');
  let zoom = $state(null);

  const isMe = $derived(id === session.user?.id);
  const back = () => (history.length > 1 ? history.back() : (location.hash = '#/charlas'));
  const since = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
  const vname = (v) => (v === 'Sin variedad' ? '' : v);

  async function load() {
    try { person = await pb.send(`/api/esqueje/people/${id}`, {}); }
    catch (err) { error = errorText(err, 'No pudimos abrir este perfil.'); }
  }
  load();
</script>

<main class="screen">
  <header class="top">
    <button class="icon" onclick={back} aria-label="Volver">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
    <span class="label">Perfil</span>
  </header>

  {#if error}
    <p class="error" role="alert">{error}</p>
  {:else if !person}
    <div class="spin" aria-label="Cargando"></div>
  {:else}
    <section class="head">
      <span class="avatar" aria-hidden="true">{person.name.slice(0, 1).toUpperCase()}</span>
      <div>
        <h1>{person.name}{#if isMe} <span class="hint">(tú)</span>{/if}</h1>
        <p class="hint">{person.comuna ? person.comuna + ' · ' : ''}En Esqueje desde {since(person.since)}</p>
      </div>
    </section>

    <div class="stats">
      <div class="card stat"><b>{person.plants.length}/3</b><span class="label">Plantas para soltar</span></div>
      <div class="card stat"><b>{person.exchanges}</b><span class="label">{person.exchanges === 1 ? 'Intercambio hecho' : 'Intercambios hechos'}</span></div>
    </div>

    {#if person.tip}
      <section class="card dato">
        <span class="label">El dato de la señora de las plantas</span>
        <p>“{person.tip}”</p>
      </section>
    {/if}

    <section class="block">
      <span class="label">Busca</span>
      {#if person.wants.length}
        <div class="chips">{#each person.wants as w}<span class="pill">{FORM_LABEL[w] || w}</span>{/each}</div>
      {:else}
        <p class="hint">Todavía no dice qué busca. Pregúntale en el chat.</p>
      {/if}
    </section>

    <section class="block">
      <span class="label">Su jardín</span>
      {#if person.plants.length}
        <ul class="garden">
          {#each person.plants as p (p.id)}
            <li class="card plant">
              <button class="ph" onclick={() => (zoom = p)} aria-label="Ver foto de {p.species}">
                {#if p.thumb}<img src={p.thumb} alt="" loading="lazy" />{:else}<PlantArt kind={p.kind} size={70} />{/if}
              </button>
              <div class="txt">
                <b>{p.species}</b>
                {#if vname(p.variety)}<span class="hint">{p.variety}</span>{/if}
                {#if p.form}<span class="label">{FORM_LABEL[p.form]}</span>{/if}
                {#if p.note}<p class="note">“{p.note}”</p>{/if}
              </div>
            </li>
          {/each}
        </ul>
      {:else}
        <p class="hint">Su jardín está vacío por ahora.</p>
      {/if}
    </section>

    {#if person.given.length}
      <section class="block">
        <span class="label">Ya soltó</span>
        <div class="chips">{#each person.given as g}<span class="pill soft">{g.species} {vname(g.variety)}</span>{/each}</div>
      </section>
    {/if}
  {/if}
</main>

{#if zoom}
  <button class="zoom" onclick={() => (zoom = null)} aria-label="Cerrar foto">
    <img src={zoom.photo} alt="{zoom.species} {vname(zoom.variety)}" />
    <span class="cap">{zoom.species} {vname(zoom.variety)}</span>
  </button>
{/if}

<style>
  .top { display: flex; align-items: center; gap: 8px; }
  .icon { width: 40px; height: 40px; border: 0; background: transparent; display: flex; align-items: center; justify-content: center; color: var(--ink); margin-left: -8px; }
  .head { display: flex; align-items: center; gap: 14px; }
  .avatar { width: 64px; height: 64px; flex: none; border-radius: 50%; background: var(--leaf); color: var(--green-text); display: flex; align-items: center; justify-content: center; font: 500 28px var(--display); }
  .head p { margin: 4px 0 0; }
  .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .stat { display: flex; flex-direction: column; gap: 4px; }
  .stat b { font: 500 26px var(--display); }
  .block { display: flex; flex-direction: column; gap: 10px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .pill { padding: 5px 11px; border-radius: 14px; background: var(--leaf); font-size: 14px; }
  .pill.soft { background: var(--white); border: 1px solid var(--line-2); }
  .garden { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .plant { display: flex; gap: 12px; align-items: flex-start; padding: 10px; }
  .ph { width: 96px; height: 96px; flex: none; border: 0; padding: 0; border-radius: 8px; overflow: hidden; background: var(--leaf); display: flex; align-items: center; justify-content: center; cursor: zoom-in; }
  .ph img { width: 100%; height: 100%; object-fit: cover; }
  .txt { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding-top: 2px; }
  .txt b { font: 500 17px var(--display); }
  .note { margin: 4px 0 0; font-size: 14px; color: var(--body); }
  .dato { display: flex; flex-direction: column; gap: 6px; background: var(--leaf); border: 0; }
  .dato p { margin: 0; font: 400 17px/1.4 var(--display); }
  .zoom { position: fixed; inset: 0; z-index: 30; border: 0; background: rgba(28, 33, 27, .92); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 20px; cursor: zoom-out; }
  .zoom img { max-width: 100%; max-height: 80vh; border-radius: 10px; }
  .cap { color: var(--on-accent); font-size: 15px; }
</style>
