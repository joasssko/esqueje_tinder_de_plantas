<script>
  import ThemeToggle from '../lib/ThemeToggle.svelte';
  import Logo from '../lib/Logo.svelte';
  import PlantArt from '../lib/PlantArt.svelte';
</script>

<main class="screen">
  <div class="between">
    <Logo size={24} />
    <ThemeToggle />
  </div>
  <section class="intro">
    <span class="label">Intercambio de plantas cerca de ti</span>
    <h1>Tu planta busca un <span class="mark">nuevo hogar.</span></h1>
    <p>Sube hasta tres plantas, mira los jardines de tu barrio y cambia un esqueje por otro. Aquí nada se vende: todo se comparte.</p>
  </section>

  <div class="shelf" aria-hidden="true">
    <PlantArt kind="potus" size={104} />
    <PlantArt kind="lavanda" size={104} pot="var(--leaf)" />
    <PlantArt kind="cactus" size={104} pot="var(--paper-2)" />
  </div>

  <ol class="steps">
    <li><span>1/3</span><span><b>Planta tu perfil</b> con hasta 3 especies.</span></li>
    <li><span>2/3</span><span><b>Desliza jardines</b> que están cerca.</span></li>
    <li><span>3/3</span><span><b>Si hay polinización,</b> coordinan el cambio.</span></li>
  </ol>

  <div class="ctas">
    <a class="btn primary block" href="#/entrar?modo=registro">Echar raíces</a>
    <a class="btn block" href="#/entrar">Ya tengo maceta, entrar</a>
    <a class="label rules" href="#/reglas">Solo mayores de 18 · Sin ventas · Ver reglas</a>
  </div>
</main>

<style>
  .intro { display: flex; flex-direction: column; gap: 12px; }
  .shelf { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1.5px solid var(--ink); padding: 0 4px; }
  .steps { list-style: none; margin: 0; padding: 0; }
  .steps li { display: flex; gap: 14px; align-items: baseline; padding: 10px 0; border-bottom: 1.5px dashed var(--line); font-size: 15px; }
  .steps li:last-child { border-bottom: 0; }
  .steps li span:first-child { font: 400 13px var(--mono); color: var(--green-text); }
  .steps b { font-weight: 500; }
  .ctas { margin-top: auto; display: flex; flex-direction: column; gap: 10px; }
  .rules { text-align: center; text-decoration: none; min-height: 32px; display: flex; align-items: center; justify-content: center; }
</style>
