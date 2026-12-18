<script>
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import { pb, errorText } from '../lib/pb.js';
  import { session } from '../lib/session.svelte.js';
  import Nav from '../lib/Nav.svelte';
  import PlantArt from '../lib/PlantArt.svelte';
  import { notify, refreshInbox } from '../lib/notify.svelte.js';
  import PushToggle from '../lib/PushToggle.svelte';

  refreshInbox();

  // recarga la lista cuando llega un match o mensaje nuevo
  let seenTick = notify.tick;
  $effect(() => {
    if (notify.tick !== seenTick) { seenTick = notify.tick; load(); }
  });

  let items = $state([]);
  let loading = $state(true);
  let error = $state('');

  const STATUS = { open: 'En conversación', confirmed: 'Intercambio hecho', closed: 'Cerrada' };

  async function load() {
    try {
      const list = await pb.collection('matches').getFullList({
        sort: '-updated',
        expand: 'user_a,user_b,plant_a.species,plant_a.variety,plant_b.species,plant_b.variety',
      });
      const me = session.user.id;
      items = list.map((m) => {
        const iAmA = m.user_a === me;
        const other = iAmA ? m.expand?.user_b : m.expand?.user_a;
        const mine = iAmA ? m.expand?.plant_a : m.expand?.plant_b;
        const theirs = iAmA ? m.expand?.plant_b : m.expand?.plant_a;
        return {
          id: m.id, status: m.status, name: other?.name || 'Alguien', comuna: other?.comuna || '',
          give: `${mine?.expand?.species?.name ?? ''} ${mine?.expand?.variety?.name ?? ''}`.trim(),
          get: `${theirs?.expand?.species?.name ?? ''} ${theirs?.expand?.variety?.name ?? ''}`.trim(),
          kind: theirs?.expand?.species?.kind || 'potus',
        };
      });
    } catch (err) { error = errorText(err); }
    loading = false;
  }
  load();
</script>

<main class="screen with-nav">
  <div class="between">
    <span class="label">Charlas</span>
    <ThemeToggle />
  </div>
  <h1>Tus <span class="mark">polinizaciones</span></h1>
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <PushToggle compact />
  {#if loading}
    <div class="spin" aria-label="Cargando"></div>
  {:else if items.length === 0}
    <div class="empty">
      <PlantArt kind="monstera" size={120} />
      <h2>Todavía no hay matches</h2>
      <p>Cuando a alguien le guste tu planta y a ti la suya, la conversación aparece aquí.</p>
      <a class="btn primary" href="#/explorar">Explorar jardines</a>
    </div>
  {:else}
    <ul>
      {#each items as it (it.id)}
        <li>
          <a class="card item" href="#/charlas/{it.id}" class:closed={it.status === 'closed'}>
            <span class="avatar" aria-hidden="true">{it.name.slice(0, 1).toUpperCase()}</span>
            <span class="text">
              <b class:bold={notify.byMatch[it.id]}>{it.name}</b>
              <span class="hint">Tu {it.give} ⇄ su {it.get}</span>
            </span>
            {#if notify.byMatch[it.id]}
              <span class="count" aria-label="{notify.byMatch[it.id]} mensajes sin leer">{notify.byMatch[it.id]}</span>
            {:else}
              <span class="label" class:green={it.status === 'open'}>{STATUS[it.status]}</span>
            {/if}
          </a>
        </li>
      {/each}
    </ul>
  {/if}
</main>
<Nav />

<style>
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
  .item { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--ink); }
  .item.closed { opacity: .7; }
  .avatar { width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--leaf); color: var(--green-text); display: flex; align-items: center; justify-content: center; font: 500 18px var(--display); }
  .text { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .text b { font: 500 17px var(--display); }
  .green { color: var(--green-text); }
  .count { min-width: 24px; height: 24px; padding: 0 7px; border-radius: 12px; background: var(--clay); color: var(--on-accent); font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: center; }
  .text b.bold { font-weight: 700; }
</style>
