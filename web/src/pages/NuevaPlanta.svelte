<script>
  import { pb, errorText } from '../lib/pb.js';
  import { session } from '../lib/session.svelte.js';
  import { go } from '../lib/router.svelte.js';
  import { prepareImage, prettySize, jpegForIdentify } from '../lib/images.js';
  import { WHERE, LIGHT, FORM } from '../lib/catalog.js';
  import PlantArt from '../lib/PlantArt.svelte';

  let species = $state([]);
  let where = $state(null);
  let light = $state(null);
  let form = $state(null);
  let query = $state('');
  let picked = $state(null);
  let varieties = $state([]);
  let lockedIds = $state(new Set());
  let mineIds = $state(new Set());
  let variety = $state(null);
  let suggesting = $state(false);
  let suggestion = $state('');
  let photo = $state(null);
  let preview = $state('');
  let originalSize = $state(0);
  let note = $state('');
  let busy = $state(false);
  let error = $state('');
  let identifying = $state(false);
  let idResults = $state(null);
  let identification = $state('');
  let adding = $state(-1);
  let activeCount = $state(0);
  let canIdentify = $state(false);

  async function init() {
    try {
      species = await pb.collection('species').getFullList({ sort: 'name' });
      const locks = await pb.collection('locks').getFullList();
      lockedIds = new Set(locks.map((l) => l.variety));
      const mine = await pb.collection('plants').getFullList({ filter: pb.filter('owner = {:u} && status = "active"', { u: session.user.id }) });
      mineIds = new Set(mine.map((p) => p.variety));
      activeCount = mine.length;
      canIdentify = (await pb.send('/api/esqueje/config', {})).identify;
    } catch (err) { error = errorText(err); }
  }
  init();

  const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const results = $derived(species.filter((s) => {
    if (query.trim()) {
      const q = norm(query.trim());
      return norm(s.name).includes(q) || norm(s.scientific).includes(q) || norm(s.aliases).includes(q);
    }
    return (!where || where === 'nose' || s.where.includes(where)) && (!light || s.light.includes(light)) && (!form || s.form === form);
  }));

  function toggle(cur, v) { return cur === v ? null : v; }

  async function pick(s) {
    picked = s;
    variety = null;
    suggesting = false;
    error = '';
    try {
      varieties = await pb.collection('varieties').getFullList({ filter: pb.filter('species = {:s}', { s: s.id }), sort: 'name' });
      // "Sin variedad" siempre al final
      varieties.sort((a, b) => (a.name === 'Sin variedad') - (b.name === 'Sin variedad') || a.name.localeCompare(b.name));
    } catch (err) { error = errorText(err); }
    setTimeout(() => document.getElementById('variedad')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  async function suggest() {
    error = '';
    if (suggestion.trim().length < 2) return;
    try {
      const v = await pb.collection('varieties').create({ species: picked.id, name: suggestion.trim(), suggested_by: session.user.id });
      varieties = [...varieties, v];
      variety = v.id;
      suggesting = false;
      suggestion = '';
    } catch (err) { error = errorText(err); }
  }

  async function onPhoto(ev) {
    error = '';
    idResults = null;
    const file = ev.currentTarget.files?.[0];
    if (!file) return;
    try {
      originalSize = file.size;
      photo = await prepareImage(file);
      if (preview) URL.revokeObjectURL(preview);
      preview = URL.createObjectURL(photo);
    } catch (err) { error = err.message; }
  }

  async function identify() {
    if (!photo) return;
    identifying = true;
    error = '';
    try {
      const fd = new FormData();
      fd.append('image', await jpegForIdentify(photo));
      fd.append('organ', 'auto');
      const res = await pb.send('/api/esqueje/identify', { method: 'POST', body: fd });
      idResults = res.results;
      identification = res.identification;
    } catch (err) {
      error = errorText(err, 'No pudimos identificarla. Elígela con los filtros.');
    }
    identifying = false;
  }

  function pickFromId(r) {
    if (!r.species) return;
    const s = species.find((x) => x.id === r.species.id) || r.species;
    query = '';
    pick(s);
  }

  // Suma al catálogo la especie que devolvió Pl@ntNet, con los datos de la API.
  async function addFromId(i) {
    error = '';
    adding = i;
    try {
      const res = await pb.send('/api/esqueje/species/suggest', { method: 'POST', body: { identification, index: i } });
      const s = res.species;
      if (!species.some((x) => x.id === s.id)) species = [...species, s];
      idResults = idResults.map((r, j) => (j === i ? { ...r, species: s, exact: true, addable: false } : r));
      query = '';
      pick(s);
    } catch (err) { error = errorText(err); }
    adding = -1;
  }

  async function save() {
    error = '';
    if (!picked || !variety) { error = 'Elige la planta y su variedad.'; return; }
    if (!photo) { error = 'Súmale una foto: es lo primero que verán.'; return; }
    busy = true;
    try {
      const fd = new FormData();
      fd.append('owner', session.user.id);
      fd.append('species', picked.id);
      fd.append('variety', variety);
      fd.append('note', note.trim());
      fd.append('photo', photo);
      await pb.collection('plants').create(fd);
      go('/jardin');
    } catch (err) { error = errorText(err); }
    busy = false;
  }

  const selectedVariety = $derived(varieties.find((v) => v.id === variety));
</script>

<main class="screen">
  <header class="top">
    <div class="between">
      <span class="label">Planta {Math.min(activeCount + 1, 3)} de 3</span>
      <a href="#/jardin">Ahora no</a>
    </div>
    <h1>¿Qué planta vas a soltar?</h1>
    <p>Responde lo que sepas. Vamos acotando hasta dar con ella.</p>
  </header>

  {#if activeCount >= 3}
    <p class="error">Tu jardín ya tiene 3 plantas. Saca una en <a href="#/jardin">Mi jardín</a> para sumar otra.</p>
  {/if}

  <section class="step">
    <span class="label">1 · Foto</span>
    <label class="photo" class:has={!!preview}>
      {#if preview}
        <img src={preview} alt="Vista previa de tu planta" />
      {:else}
        <PlantArt kind="potus" size={72} pot="var(--paper-2)" />
        <span>Toca para sacar o elegir una foto</span>
      {/if}
      <input type="file" accept="image/*" class="sr" onchange={onPhoto} />
    </label>
    {#if photo}
      <span class="hint">Lista para subir: {prettySize(photo.size)} (era {prettySize(originalSize)}). Le quitamos la ubicación GPS que guardan las fotos.</span>
      {#if canIdentify}
        <button type="button" class="btn small" onclick={identify} disabled={identifying}>
          {identifying ? 'Mirando hojas…' : '¿No la reconoces? Identifícala con la foto'}
        </button>
      {/if}
    {/if}
    {#if idResults}
      {#if idResults.length === 0}
        <p class="hint">No logramos reconocerla. Usa los filtros de abajo.</p>
      {:else}
        <ul class="id-results">
          {#each idResults as r, i}
            <li class="card id-item" class:off={r.banned}>
              <div class="id-text">
                <b>{r.exact && r.species ? r.species.name : (r.common[0] || r.scientific)}</b>
                <i>{r.scientific}{r.family ? ' · ' + r.family : ''}</i>
                <span class="label">{r.score}% de coincidencia{#if r.banned} · no permitida{:else if r.exact && r.species && !r.species.approved} · por aprobar{/if}</span>
              </div>
              {#if r.banned}
                <span class="hint">No se intercambia</span>
              {:else}
                <div class="id-actions">
                  {#if r.species}
                    <button type="button" class="btn small" onclick={() => pickFromId(r)}>
                      {r.exact ? 'Es esta' : `Parecida a ${r.species.name}`}
                    </button>
                  {/if}
                  {#if r.addable}
                    <button type="button" class="btn small primary" disabled={adding !== -1} onclick={() => addFromId(i)}>
                      {adding === i ? 'Sumando…' : 'Sumar al catálogo'}
                    </button>
                  {/if}
                </div>
              {/if}
            </li>
          {/each}
        </ul>
        {#if idResults.some((r) => r.addable)}
          <p class="hint">“Sumar al catálogo” la agrega con el nombre que entrega Pl@ntNet. Puedes publicarla de inmediato y la revisamos después.</p>
        {/if}
      {/if}
    {/if}
  </section>

  <section class="step">
    <span class="label">2 · ¿Dónde vive?</span>
    <div class="chips">
      {#each WHERE as o}<button type="button" class="chip" aria-pressed={where === o.v} onclick={() => (where = toggle(where, o.v))}>{o.label}</button>{/each}
    </div>
    <span class="label">3 · ¿Cuánta luz recibe?</span>
    <div class="chips">
      {#each LIGHT as o}<button type="button" class="chip" aria-pressed={light === o.v} onclick={() => (light = toggle(light, o.v))}>{o.label}</button>{/each}
    </div>
    <span class="label">4 · ¿Cómo crece?</span>
    <div class="chips">
      {#each FORM as o}<button type="button" class="chip" aria-pressed={form === o.v} onclick={() => (form = toggle(form, o.v))}>{o.label}</button>{/each}
    </div>
    <div class="field">
      <label for="q">¿Sabes cómo se llama?</label>
      <input id="q" class="input" bind:value={query} placeholder="potus, lengua de suegra, cardenal…" autocomplete="off" />
    </div>
  </section>

  <section class="step">
    <span class="label green">{results.length} {results.length === 1 ? 'coincidencia' : 'coincidencias'}</span>
    <div class="grid">
      {#each results.slice(0, 60) as s (s.id)}
        <button type="button" class="sp" aria-pressed={picked?.id === s.id} onclick={() => pick(s)}>
          <PlantArt kind={s.kind} size={64} />
          <b>{s.name}</b>
          <i>{s.scientific}</i>
        </button>
      {/each}
    </div>
    {#if results.length > 60}<p class="hint">Hay más. Suma un filtro o escribe el nombre.</p>{/if}
  </section>

  {#if picked}
    <section class="card step chosen" id="variedad">
      <div class="between"><h2>{picked.name}</h2><i class="hint">{picked.scientific}</i></div>
      {#if picked.approved === false}<span class="label">Nueva en el catálogo · por aprobar</span>{/if}
      <span class="label">¿Qué variedad es?</span>
      <div class="chips">
        {#each varieties as v (v.id)}
          {@const locked = lockedIds.has(v.id)}
          {@const already = mineIds.has(v.id)}
          <button type="button" class="chip green" class:locked={locked || already} aria-pressed={variety === v.id} disabled={locked || already}
            onclick={() => (variety = variety === v.id ? null : v.id)}>
            {v.name === 'Sin variedad' ? 'No sé cuál' : v.name}{#if locked} · ya la cambiaste{:else if already} · ya la tienes{:else if !v.approved} · por aprobar{/if}
          </button>
        {/each}
      </div>
      {#if suggesting}
        <div class="row">
          <input class="input" bind:value={suggestion} placeholder="Nombre de la variedad" maxlength="60" aria-label="Nombre de la variedad" />
          <button type="button" class="btn small" onclick={suggest}>Sumar</button>
        </div>
      {:else}
        <button type="button" class="link-btn" onclick={() => (suggesting = true)}>No está mi variedad</button>
      {/if}
      <p class="hint">
        {#if !selectedVariety}Si la intercambias, esa variedad queda bloqueada en tu perfil. Las demás de {picked.name} siguen libres.
        {:else if selectedVariety.name === 'Sin variedad'}La publicamos como “{picked.name} sin variedad”, y eso es lo que se bloquea si la intercambias.
        {:else}Si la intercambias, no podrás volver a publicar un {picked.name} {selectedVariety.name}. Otras variedades de {picked.name} siguen libres.{/if}
      </p>
      <div class="field">
        <label for="note">Algo que contar (opcional)</label>
        <textarea id="note" class="input" maxlength="200" bind:value={note} placeholder="Esqueje con raíz, en maceta de 12 cm"></textarea>
      </div>
    </section>
  {/if}

  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <div class="sticky">
    <button class="btn primary block" onclick={save} disabled={busy || activeCount >= 3}>{busy ? 'Plantando…' : 'Plantar en mi jardín'}</button>
  </div>
</main>

<style>
  .top { display: flex; flex-direction: column; gap: 8px; border-bottom: 1.5px solid var(--ink); padding-bottom: 14px; }
  .step { display: flex; flex-direction: column; gap: 10px; }
  .photo { border: 1.5px dashed var(--ink); border-radius: var(--radius); min-height: 160px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; cursor: pointer; overflow: hidden; background: var(--white); text-align: center; font-size: 15px; }
  .photo.has { border-style: solid; }
  .photo img { width: 100%; max-height: 320px; object-fit: cover; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .sp { border: 1.5px solid var(--line-2); background: var(--white); border-radius: var(--radius); padding: 8px 4px 10px; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; }
  .sp[aria-pressed='true'] { border: 2px solid var(--green); background: var(--leaf); }
  .sp b { font-weight: 500; font-size: 14px; }
  .sp i { font-size: 11px; color: var(--muted); }
  .chosen { border: 1.5px solid var(--green); }
  .id-results { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
  .id-item { width: 100%; border: 1.5px solid var(--line-2); display: flex; flex-direction: column; gap: 10px; text-align: left; }
  .id-item.off { opacity: 0.6; }
  .id-text { display: flex; flex-direction: column; gap: 2px; }
  .id-item b { font-weight: 500; }
  .id-item i { font-size: 13px; color: var(--muted); }
  .id-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .sticky { position: sticky; bottom: 0; padding: 12px 0 4px; background: linear-gradient(transparent, var(--paper) 30%); }
</style>
