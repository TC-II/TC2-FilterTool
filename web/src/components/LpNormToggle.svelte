<script>
  // Filter / normalized low-pass prototype selector, shared by the plot tabs
  // (stores/app.js lpNorm), with the prototype's figures when it's on.
  import { lpNorm, lang } from '../stores/app.js'
  import { viewParams, viewResult } from '../lib/lp-view.js'
  import { table } from '../lib/i18n.js'
  import { GD } from '../lib/params.js'
  import Segmented from './form/Segmented.svelte'

  const TX = {
    en: {
      label: 'View', real: 'Filter', norm: 'LP norm.',
      normTitle: 'Normalized low-pass prototype of the design (ωp = 1 rad/s; τ₀ = 1 s for group delay)',
    },
    es: {
      label: 'Vista', real: 'Filtro', norm: 'LP norm.',
      normTitle: 'LP normalizado del diseño (ωp = 1 rad/s; τ₀ = 1 s en retardo de grupo)',
    },
  }
  $: tx = table(TX, $lang)
  $: options = [{ value: false, label: tx.real }, { value: true, label: tx.norm, title: tx.normTitle }]

  const short = v => parseFloat(v.toPrecision(4)).toString()
  $: info = !$lpNorm || !$viewParams || !$viewResult ? ''
    : $viewParams.filter_type === GD
      ? `τ₀ = 1 s · ω_rg = ${short($viewParams.wrg)} rad/s · n = ${$viewResult.N}`
      : `ωp = 1 · ωa = ${short($viewParams.wa)} · n = ${$viewResult.N}`
</script>

<div class="lp-norm">
  <Segmented size="sm" {options} bind:value={$lpNorm} ariaLabel={tx.label} />
  {#if info}<span class="info">{info}</span>{/if}
</div>

<style>
  .lp-norm { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; min-width: 0; }
  .info {
    font-size: 0.72rem;
    color: var(--text-dim);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    white-space: nowrap;
  }
</style>
