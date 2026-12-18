<script>
  import PlantArt from './PlantArt.svelte';
  import { notify, closeMatch } from './notify.svelte.js';
  import { go } from './router.svelte.js';

  const match = $derived(notify.current);

  async function chat() {
    const id = match.id;
    await closeMatch();
    go(`/charlas/${id}`);
  }
</script>

{#if match}
  {#key match.id}
    <div class="match" role="dialog" aria-modal="true" aria-labelledby="match-title">
      <span class="label light pop">¡Hubo polinización!</span>
      <h1 id="match-title" class="pop d1">{match.other.name} y tú hicieron <span class="ring">match</span></h1>
      <div class="pair" aria-hidden="true">
        <span class="bubble left">{#if match.mine.thumb}<img src={match.mine.thumb} alt="" />{:else}<PlantArt kind={match.mine.kind} size={100} />{/if}</span>
        <svg class="pollen" width="60" height="40" viewBox="0 0 70 40" fill="none"><path d="M4 28 C16 4 28 36 36 18 C42 6 54 8 66 22 M58 14 L66 22 L56 26" stroke="#F4DCCF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
        <span class="bubble right">{#if match.theirs.thumb}<img src={match.theirs.thumb} alt="" />{:else}<PlantArt kind={match.theirs.kind} size={100} />{/if}</span>
      </div>
      <div class="summary pop d2">
        <div class="between"><span class="label">A {match.other.name} le gustó</span><b>Tu {match.mine.species} {match.mine.variety === 'Sin variedad' ? '' : match.mine.variety}</b></div>
        <hr class="dash" />
        <div class="between"><span class="label">A ti te gustó</span><b>Su {match.theirs.species} {match.theirs.variety === 'Sin variedad' ? '' : match.theirs.variety}</b></div>
      </div>
      <p class="light pop d3">Pónganse de acuerdo en el chat. Cuando ambos confirmen el cambio, esa variedad queda bloqueada en el perfil de cada uno.</p>
      <div class="ctas pop d3">
        <button class="btn block cream" onclick={chat}>Regar la conversación</button>
        <button class="btn block outline" onclick={closeMatch}>Seguir explorando</button>
      </div>
      {#each Array(14) as _, i}<span class="seed" style="--i:{i}" aria-hidden="true"></span>{/each}
    </div>
  {/key}
{/if}

<style>
  .match { position: fixed; inset: 0; z-index: 30; background: var(--green); color: var(--on-accent); display: flex; flex-direction: column; align-items: center; gap: 20px; padding: 40px 24px calc(28px + env(safe-area-inset-bottom)); text-align: center; overflow: hidden auto; animation: bg .35s ease-out both; }
  .match > :not(.seed) { max-width: 432px; width: 100%; position: relative; z-index: 1; }
  .light { color: var(--leaf) !important; }
  .ring { border: 2.5px solid var(--pink); border-radius: 50%; padding: 0 10px; }
  .pair { display: flex; justify-content: space-between; align-items: center; }
  .bubble { width: 124px; height: 124px; border-radius: 50%; background: var(--paper); display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .bubble img { width: 100%; height: 100%; object-fit: cover; }
  .bubble.left { animation: from-left .6s cubic-bezier(.2, 1.4, .4, 1) .15s both; }
  .bubble.right { animation: from-right .6s cubic-bezier(.2, 1.4, .4, 1) .15s both; }
  .pollen { animation: grow .5s ease-out .6s both; }
  .summary { background: var(--paper); color: var(--ink); border-radius: 10px; padding: 16px; display: flex; flex-direction: column; gap: 12px; text-align: left; }
  .summary b { font-weight: 500; font-size: 15px; text-align: right; }
  .ctas { margin-top: auto; display: flex; flex-direction: column; gap: 10px; }
  .cream { background: var(--paper); border-color: var(--paper); color: var(--ink); }
  .outline { border-color: var(--paper); color: var(--on-accent); background: transparent; }
  .pop { animation: pop .45s ease-out both; }
  .d1 { animation-delay: .1s; } .d2 { animation-delay: .75s; } .d3 { animation-delay: .9s; }
  .seed { position: absolute; top: -12px; left: calc(var(--i) * 7.3% + 2%); width: 8px; height: 14px; border-radius: 8px 0 8px 0; background: var(--leaf); opacity: .8; animation: fall calc(2.4s + var(--i) * .13s) ease-in calc(var(--i) * .09s) both; z-index: 0; }
  .seed:nth-child(odd) { background: var(--pink); width: 6px; height: 6px; border-radius: 50%; }
  @keyframes bg { from { opacity: 0; } to { opacity: 1; } }
  @keyframes pop { from { opacity: 0; transform: translateY(12px) scale(.97); } to { opacity: 1; transform: none; } }
  @keyframes from-left { from { opacity: 0; transform: translateX(-60px) rotate(-12deg) scale(.6); } to { opacity: 1; transform: none; } }
  @keyframes from-right { from { opacity: 0; transform: translateX(60px) rotate(12deg) scale(.6); } to { opacity: 1; transform: none; } }
  @keyframes grow { from { opacity: 0; transform: scale(.3); } to { opacity: 1; transform: none; } }
  @keyframes fall { 0% { transform: translateY(0) rotate(0); opacity: 0; } 10% { opacity: .9; } 100% { transform: translateY(105vh) rotate(540deg); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .match *, .match { animation: none !important; } .seed { display: none; } }
</style>
