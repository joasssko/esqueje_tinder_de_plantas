<script>
  // Dibujo de línea continua por tipo de planta (se usa cuando falta foto y como decoración).
  let { kind = 'potus', size = 120, pot = 'var(--pot)', label = '' } = $props();
</script>

<svg viewBox="0 0 120 120" width={size} height={size} fill="none" stroke-linecap="round" stroke-linejoin="round"
  role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
  {#if kind === 'monstera'}
    <path d="M60 72 L60 44 M60 72 C64 62 74 58 84 60" style="stroke: var(--ink)" stroke-width="2.2" />
    <path style="stroke: var(--art-green, #2E6A43); fill: var(--leaf)" d="M60 44 C38 44 30 22 48 12 C68 2 90 18 80 34 C74 44 66 46 60 44Z M84 60 C96 56 100 46 92 42 C86 42 82 50 84 60Z" stroke-width="2.2" />
    <path d="M50 18 L57 30 M68 14 L64 28 M80 28 L68 32 M44 32 L56 36" style="stroke: var(--art-green, #2E6A43)" stroke-width="2.2" />
  {:else if kind === 'cactus'}
    <path style="stroke: var(--ink); fill: var(--leaf)" d="M50 72 L50 34 C50 22 70 22 70 34 L70 72 M50 52 L42 52 C37 52 36 46 36 42 L36 36 M70 46 L78 46 C83 46 84 40 84 36 L84 30" stroke-width="2.2" />
    <path d="M56 36 L56 40 M64 44 L64 48 M58 56 L58 60" style="stroke: var(--art-green, #2E6A43)" stroke-width="2.2" />
    <path d="M60 22 C56 14 64 12 62 18 C68 14 70 22 60 22Z" style="stroke: var(--clay)" stroke-width="2.2" />
  {:else if kind === 'lavanda'}
    <path d="M54 72 C52 56 48 42 44 30 M60 72 L60 22 M66 72 C70 56 74 44 78 32 M56 72 C50 66 42 64 36 66 M64 72 C70 66 78 66 84 68" style="stroke: var(--ink)" stroke-width="2.2" />
    <path style="stroke: var(--clay); fill: var(--pink)" d="M44 30 C40 26 42 20 44 16 C46 20 48 26 44 30Z M60 22 C56 18 58 12 60 6 C62 12 64 18 60 22Z M78 32 C76 26 78 22 82 18 C84 24 82 28 78 32Z" stroke-width="2.2" />
  {:else if kind === 'suculenta'}
    <path style="stroke: var(--art-green, #2E6A43); fill: var(--leaf)" d="M60 72 C44 70 34 62 38 52 C48 56 54 64 60 72 C66 64 72 56 82 52 C86 62 76 70 60 72Z" stroke-width="2.2" />
    <path d="M60 70 C50 60 50 46 60 38 C70 46 70 60 60 70Z M60 70 C52 64 44 56 46 46 C52 50 58 60 60 70 C62 60 68 50 74 46 C76 56 68 64 60 70" style="stroke: var(--ink)" stroke-width="2.2" />
  {:else if kind === 'helecho'}
    <path d="M60 72 C56 52 42 38 24 34 M60 72 C64 52 78 38 96 34 M60 72 C60 52 60 34 56 16" style="stroke: var(--ink)" stroke-width="2.2" />
    <path d="M48 50 L40 54 M42 44 L34 46 M34 38 L28 40 M72 50 L80 54 M78 44 L86 46 M86 38 L92 40 M59 56 L52 54 M59 44 L52 42 M58 32 L52 30 M60 50 L66 48 M60 38 L66 36 M58 26 L63 24" style="stroke: var(--art-green, #2E6A43)" stroke-width="2.2" />
  {:else}
    <path d="M58 72 C56 54 46 44 36 40 M62 72 C66 56 78 48 90 46 M52 76 C40 80 30 88 26 100 C24 106 26 112 22 116" style="stroke: var(--ink)" stroke-width="2.2" />
    <path style="stroke: var(--art-green, #2E6A43); fill: var(--leaf)" d="M36 40 C26 34 30 24 38 28 C42 31 41 37 36 40Z M90 46 C98 38 94 30 86 34 C83 37 85 43 90 46Z M30 90 C20 88 20 80 28 80 C32 82 32 86 30 90Z M56 50 C48 42 52 34 58 38 C62 42 60 48 56 50Z" stroke-width="2.2" />
  {/if}
  <path d="M34 72 L86 72 L86 79 L34 79 Z M38 79 L82 79 L76 110 L44 110 Z" style="stroke: var(--ink); fill: {pot}" stroke-width="2.2" />
  <path d="M46 92 C54 88 66 96 74 90" style="stroke: var(--ink)" stroke-width="1.6" />
</svg>
