<script>
  import { onDestroy, tick } from 'svelte';
  import { pb, errorText } from '../lib/pb.js';
  import { session } from '../lib/session.svelte.js';
  import { markRead } from '../lib/notify.svelte.js';

  let { id } = $props();
  let match = $state(null);
  let messages = $state([]);
  let text = $state('');
  let error = $state('');
  let sending = $state(false);
  let reporting = $state(false);
  let reason = $state('venta');
  let detail = $state('');
  let reported = $state(false);
  let closing = $state(false);
  let list;
  let unsub = null;

  const me = session.user.id;
  const iAmA = $derived(match?.user_a === me);
  const other = $derived(match ? (iAmA ? match.expand?.user_b : match.expand?.user_a) : null);
  const mine = $derived(match ? (iAmA ? match.expand?.plant_a : match.expand?.plant_b) : null);
  const theirs = $derived(match ? (iAmA ? match.expand?.plant_b : match.expand?.plant_a) : null);
  const iConfirmed = $derived(match ? (iAmA ? match.confirmed_a : match.confirmed_b) : false);
  const theyConfirmed = $derived(match ? (iAmA ? match.confirmed_b : match.confirmed_a) : false);
  const plantName = (p) => p ? `${p.expand?.species?.name} ${p.expand?.variety?.name === 'Sin variedad' ? '' : p.expand?.variety?.name}`.trim() : '';

  async function loadMatch() {
    match = await pb.collection('matches').getOne(id, {
      expand: 'user_a,user_b,plant_a.species,plant_a.variety,plant_b.species,plant_b.variety',
    });
  }

  async function init() {
    try {
      await loadMatch();
      messages = await pb.collection('messages').getFullList({ filter: pb.filter('match = {:m}', { m: id }), sort: 'created' });
      await scrollDown();
      markRead(id);
      unsub = await pb.collection('messages').subscribe('*', async (ev) => {
        if (ev.action === 'create' && ev.record.match === id && !messages.some((m) => m.id === ev.record.id)) {
          messages = [...messages, ev.record];
          if (ev.record.sender !== me) markRead(id);
          await scrollDown();
        }
      }, { filter: pb.filter('match = {:m}', { m: id }) });
      const unsubMatch = await pb.collection('matches').subscribe(id, () => loadMatch());
      const prev = unsub;
      unsub = async () => { await prev?.(); await unsubMatch?.(); };
    } catch (err) { error = errorText(err, 'No encontramos esta conversación.'); }
  }
  init();
  onDestroy(() => { unsub?.(); });

  async function scrollDown() {
    await tick();
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }

  async function send(ev) {
    ev?.preventDefault();
    const t = text.trim();
    if (!t || sending) return;
    sending = true;
    error = '';
    try {
      const rec = await pb.collection('messages').create({ match: id, sender: me, text: t });
      if (!messages.some((m) => m.id === rec.id)) messages = [...messages, rec];
      text = '';
      await scrollDown();
    } catch (err) { error = errorText(err); }
    sending = false;
  }

  async function confirmExchange() {
    error = '';
    try {
      await pb.send(`/api/esqueje/matches/${id}/confirm`, { method: 'POST' });
      await loadMatch();
    } catch (err) { error = errorText(err); }
  }

  async function closeMatch() {
    error = '';
    try {
      await pb.send(`/api/esqueje/matches/${id}/close`, { method: 'POST' });
      closing = false;
      await loadMatch();
    } catch (err) { error = errorText(err); }
  }

  async function report(ev) {
    ev.preventDefault();
    error = '';
    try {
      await pb.collection('reports').create({ reporter: me, reported: other.id, match: id, reason, detail: detail.trim() });
      reported = true;
      reporting = false;
    } catch (err) { error = errorText(err); }
  }

  const QUICK = ['¿Dónde nos juntamos? Propongo una plaza o un metro.', '¿Te acomoda el sábado en la mañana?', 'Te mando una foto de cómo está hoy.'];
  const time = (d) => new Date(d.replace(' ', 'T')).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
</script>

<main class="chat">
  <header>
    <a href="#/charlas" aria-label="Volver a charlas" class="icon">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 5 L8 12 L15 19" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </a>
    <a class="person" href={other ? `#/persona/${other.id}` : undefined} aria-label="Ver el perfil y jardín de {other?.name || ''}">
      <span class="avatar" aria-hidden="true">{(other?.name || '?').slice(0, 1).toUpperCase()}</span>
      <span class="who"><b>{other?.name || '…'}</b><span class="label">{other?.comuna ? `${other.comuna} · ` : ''}Ver su jardín ›</span></span>
    </a>
    <button class="icon" onclick={() => (reporting = !reporting)} aria-label="Reportar o cerrar" aria-expanded={reporting}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 21 L6 4 M6 4 L18 4 L15 8 L18 12 L6 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
  </header>

  {#if reporting}
    <form class="card panel" onsubmit={report}>
      <b>¿Algo no está bien?</b>
      <div class="field">
        <label for="reason">Motivo</label>
        <select id="reason" class="input" bind:value={reason}>
          <option value="venta">Quiere vender o cobrar</option>
          <option value="drogas">Ofrece drogas</option>
          <option value="acoso">Acoso o mal trato</option>
          <option value="estafa">Estafa o no llegó</option>
          <option value="otro">Otro</option>
        </select>
      </div>
      <textarea class="input" maxlength="500" bind:value={detail} placeholder="Cuéntanos qué pasó (opcional)" aria-label="Detalle"></textarea>
      <div class="row">
        <button class="btn small danger">Enviar reporte</button>
        {#if match?.status === 'open'}
          {#if closing}
            <button type="button" class="btn small" onclick={closeMatch}>Sí, cerrar</button>
          {:else}
            <button type="button" class="link-btn" onclick={() => (closing = true)}>Cerrar conversación</button>
          {/if}
        {/if}
      </div>
    </form>
  {/if}
  {#if reported}<p class="ok-msg banner">Gracias. Revisaremos el reporte.</p>{/if}

  {#if match}
    <section class="card deal" class:done={match.status === 'confirmed'}>
      <div class="between"><span class="label green">Intercambio</span><b>Tu {plantName(mine)} ⇄ su {plantName(theirs)}</b></div>
      {#if match.status === 'open'}
        <div class="two">
          <span class="state" class:yes={theyConfirmed}>{theyConfirmed ? `✓ ${other?.name} confirmó` : `${other?.name} no ha confirmado`}</span>
          {#if iConfirmed}
            <span class="state yes">✓ Confirmaste</span>
          {:else}
            <button class="btn small primary" onclick={confirmExchange}>Confirmar intercambio</button>
          {/if}
        </div>
        <span class="hint">Confirma cuando ya tengas la planta. Al confirmar los dos, tu {plantName(mine)} queda bloqueada en tu perfil.</span>
      {:else if match.status === 'confirmed'}
        <span class="hint">¡Intercambio hecho! Que eche raíces en su nuevo hogar.</span>
      {:else}
        <span class="hint">Esta conversación está cerrada.</span>
      {/if}
    </section>
  {/if}

  <div class="messages" bind:this={list}>
    <p class="safety">Junten en un lugar público. Aquí no se pide ni se ofrece dinero.</p>
    {#each messages as m (m.id)}
      <div class="msg" class:me={m.sender === me}>
        <span>{m.text}</span>
        <time>{time(m.created)}</time>
      </div>
    {/each}
  </div>

  {#if error}<p class="error banner" role="alert">{error}</p>{/if}

  {#if match?.status !== 'closed'}
    <div class="quick">
      {#each QUICK as q}<button class="chip" onclick={() => (text = q)}>{q.split(' ').slice(0, 3).join(' ')}…</button>{/each}
    </div>
    <form class="composer" onsubmit={send}>
      <label for="msg" class="sr">Mensaje</label>
      <input id="msg" class="input" bind:value={text} maxlength="1000" placeholder="Escribe algo con raíz…" autocomplete="off" />
      <button class="send" aria-label="Enviar" disabled={sending || !text.trim()}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12 L20 4 L14 20 L11 13 Z" stroke="#fff" stroke-width="2" stroke-linejoin="round" /></svg>
      </button>
    </form>
  {/if}
</main>

<style>
  .chat { max-width: 480px; margin: 0 auto; height: 100dvh; display: flex; flex-direction: column; }
  header { display: flex; align-items: center; gap: 10px; padding: 12px 12px 10px; border-bottom: 1.5px solid var(--ink); }
  .icon { width: 44px; height: 44px; border: 0; background: none; display: flex; align-items: center; justify-content: center; color: var(--ink); }
  .avatar { width: 40px; height: 40px; border-radius: 50%; background: var(--leaf); color: var(--green-text); display: flex; align-items: center; justify-content: center; font: 500 18px var(--display); }
  .person { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; text-decoration: none; color: var(--ink); }
  .who { flex: 1; display: flex; flex-direction: column; }
  .who b { font: 500 18px var(--display); }
  .panel { margin: 12px 16px 0; display: flex; flex-direction: column; gap: 10px; border: 1.5px solid var(--clay-dark); }
  .banner { margin: 8px 16px 0; }
  .deal { margin: 12px 16px 0; border: 1.5px solid var(--green); display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; }
  .deal b { font-weight: 500; font-size: 15px; text-align: right; }
  .deal.done { background: var(--leaf); }
  .two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; align-items: center; }
  .state { min-height: 40px; display: flex; align-items: center; justify-content: center; text-align: center; border-radius: 6px; background: var(--paper-2); font-size: 13px; padding: 0 8px; }
  .state.yes { background: var(--leaf); color: var(--green-dark); }
  .green { color: var(--green-text); }
  .messages { flex: 1; overflow-y: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .safety { align-self: center; text-align: center; padding: 6px 12px; border-radius: 12px; background: var(--paper-2); font-size: 12px; }
  .msg { align-self: flex-start; max-width: 80%; padding: 10px 12px 6px; border-radius: 12px 12px 12px 2px; background: var(--white); font-size: 15px; line-height: 1.4; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
  .msg.me { align-self: flex-end; background: var(--green); color: var(--on-accent); border-radius: 12px 12px 2px 12px; }
  .msg time { font: 400 10px var(--mono); opacity: .7; align-self: flex-end; }
  .quick { display: flex; gap: 8px; overflow-x: auto; padding: 0 16px 8px; }
  .quick .chip { flex: none; min-height: 36px; font-size: 13px; }
  .composer { display: flex; gap: 8px; padding: 8px 16px calc(16px + env(safe-area-inset-bottom)); border-top: 1.5px dashed var(--line); }
  .composer .input { border-radius: 24px; padding: 0 16px; height: 48px; }
  .send { width: 48px; height: 48px; flex: none; border-radius: 50%; border: 0; background: var(--green); display: flex; align-items: center; justify-content: center; }
</style>
