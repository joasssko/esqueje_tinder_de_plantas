<script>
  import Logo from '../lib/Logo.svelte';
</script>

<main class="screen">
  <Logo />
  <span class="label">Las reglas del vivero</span>
  <h1>Aquí se cambia, <span class="mark">no se vende.</span></h1>
  <ol>
    <li><b>Hasta 3 plantas</b> publicadas a la vez.</li>
    <li><b>Sin dinero.</b> Nada de precios, transferencias ni ventas encubiertas.</li>
    <li><b>Una variedad, una vez.</b> Cuando intercambias una variedad (por ejemplo Potus Neón) no puedes volver a publicarla. Otras variedades de la misma planta siguen libres. Así circulan plantas distintas y no se llena todo de lo mismo.</li>
    <li><b>Especies prohibidas:</b> cannabis y otras plantas psicoactivas, cactus nativos protegidos y especies invasoras. No aparecen en el catálogo.</li>
    <li><b>Tu ubicación es aproximada.</b> Solo mostramos tu comuna y la distancia en kilómetros.</li>
    <li><b>Junten en lugares públicos</b> y de día.</li>
    <li><b>Revisamos los mensajes</b> en busca de ventas o drogas cada hora. Puedes reportar a cualquier persona desde el chat.</li>
    <li>Solo para <b>mayores de 18 años</b>.</li>
  </ol>
  <a class="btn primary block" href="#/">Volver</a>
</main>

<style>
  ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 12px; line-height: 1.5; color: var(--body); }
  b { color: var(--ink); font-weight: 500; }
</style>
