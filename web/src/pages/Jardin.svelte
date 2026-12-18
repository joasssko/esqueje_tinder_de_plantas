<script>
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import { pb, errorText, fileUrl } from '../lib/pb.js';
  import { session } from '../lib/session.svelte.js';
  import Nav from '../lib/Nav.svelte';
  import PlantArt from '../lib/PlantArt.svelte';

  let plants = $state([]);
  let locks = $state([]);
  let loading = $state(true);
  let error = $state('');
  let confirming = $state(null);

  async function load() {
    loading = true;
    try {
      plants = await pb.collection('plants').getFullList({
        filter: pb.filter('owner = {:u} && status = "active"', { u: session.user.id }),
        expand: 'species,variety', sort: 'created',
      });
      locks = await pb.collection('locks').getFullList({ expand: 'variety,variety.species', sort: '-created' });
    } catch (err) { error = errorText(err); }
    loading = false;
  }
  load();

  async function remove(p) {
    error = '';
    try {
      await pb.collection('plants').update(p.id, { status: 'removed' });
      confirming = null;
      await load();
    } catch (err) { error = errorText(err); }
  }
</script>

<main class="screen with-nav">
  <div class="between">
    <div>
      <span class="label">Mi jardín · {plants.length} de 3</span>
      <h1>Lo que tienes para <span class="mark">soltar</span></h1>
    </div>
    <ThemeToggle />
  </div>

  {#if error}<p class="error" role="alert">{error}</p>{/if}

  {#if loading}
    <div class="spin" aria-label="Cargando"></div>
  {:else}
    <ul class="list">
      {#each plants as p (p.id)}
        <li class="card item">
          <img src={fileUrl(p, 'photo', '400x400')} alt="Foto de {p.expand?.species?.name}" width="88" height="88" />
          <div class="info">
            <b>{p.expand?.species?.name}</b>
            <span class="label">{p.expand?.variety?.name}</span>
            {#if p.note}<span class="note">{p.note}</span>{/if}
          </div>
          {#if confirming === p.id}
            <div class="confirm">
              <button class="btn small danger" onclick={() => remove(p)}>Sacar</button>
              <button class="link-btn" onclick={() => (confirming = null)}>No</button>
            </div>
          {:else}
            <button class="link-btn" onclick={() => (confirming = p.id)} aria-label="Sacar {p.expand?.species?.name} del jardín">Sacar</button>
          {/if}
        </li>
      {/each}
      {#each Array(Math.max(0, 3 - plants.length)) as _, i}
        <li class="slot">
          <a href="#/jardin/nueva" class="slot-link">
            <PlantArt kind={['potus', 'lavanda', 'suculenta'][(plants.length + i) % 3]} size={64} pot="var(--paper-2)" />
            <span><b>Maceta libre</b><br /><span class="hint">Suma una planta para intercambiar</span></span>
          </a>
        </li>
      {/each}
    </ul>

    {#if locks.length}
      <section class="locks">
        <span class="label">Ya las intercambiaste</span>
        <p class="hint">Estas variedades no se pueden volver a publicar. Otras variedades de la misma planta sí.</p>
        <div class="chips">
          {#each locks as l (l.id)}
            <span class="chip locked">{l.expand?.variety?.expand?.species?.name} {l.expand?.variety?.name}</span>
          {/each}
        </div>
      </section>
    {/if}
  {/if}
</main>
<Nav gardenCount={plants.length} />

<style>
  .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .item { display: flex; align-items: center; gap: 14px; padding: 10px; }
  .item img { width: 88px; height: 88px; object-fit: cover; border-radius: 6px; background: var(--leaf); }
  .info { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .info b { font: 500 18px var(--display); }
  .note { font-size: 13px; color: var(--body); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .confirm { display: flex; flex-direction: column; align-items: center; }
  .slot-link { display: flex; align-items: center; gap: 14px; padding: 10px; border: 1.5px dashed var(--line); border-radius: var(--radius); text-decoration: none; color: var(--ink); }
  .slot-link b { font-weight: 500; }
  .locks { display: flex; flex-direction: column; gap: 8px; }
</style>
