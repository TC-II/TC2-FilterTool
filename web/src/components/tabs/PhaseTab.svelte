<script>
  import { bodeData, filterParams, filterResult, comparisons, theme, compareDash, colorMode, colorShuffle, activeTab, plotUnit, lang, xScaleKind, lpNorm } from '../../stores/app.js'
  import { approxName } from '../../lib/i18n.js'
  import { plotColor, compareLine, freqAxis } from '../../lib/approx.js'
  import { freqSetup } from '../../lib/axis-scale.js'
  import { withDcLead } from '../../lib/zpk-bode.js'
  import BodePlot from '../BodePlot.svelte'
  import { viewParams, viewResult, viewBode, viewComparisons } from '../../lib/lp-view.js'
  import LpNormToggle from '../LpNormToggle.svelte'
  import ScaleToggles from '../ScaleToggles.svelte'

  const PHASE_BASE_TICK = 45
  const PHASE_MAX_TICKS = 10

  /** Prefer 45° ticks, but grow to 90/180/… when the span would overcrowd the axis. */
  function phaseDtick(trs) {
    let lo = Infinity
    let hi = -Infinity
    for (const tr of trs) {
      for (const y of tr.y ?? []) {
        if (!Number.isFinite(y)) continue
        if (y < lo) lo = y
        if (y > hi) hi = y
      }
    }
    if (!(hi > lo)) return PHASE_BASE_TICK
    const span = hi - lo
    let step = PHASE_BASE_TICK
    while (span / step > PHASE_MAX_TICKS) step *= 2
    return step
  }

  $: unit = $lpNorm ? 'norm' : $plotUnit
  $: axis = freqAxis(unit)

  // A linear / sinh x axis reaches 0 Hz: the curves start there
  $: dc = $xScaleKind !== 'log'
  $: main = $viewBode && dc ? withDcLead($viewBode, $viewResult) : $viewBode
  $: bodeOf = c => (dc ? withDcLead(c.bodeData, c.filterResult) : c.bodeData)

  $: traces = [
    ...($viewBode ? [{
      x: main.freq.map(f => f * axis.scale),
      y: main.phase,
      mode: 'lines',
      name: approxName($viewParams?.approx_type ?? 0, $lang),
      line: { color: plotColor($viewParams?.approx_type ?? 0, $theme, $colorMode, $colorShuffle), width: 2 },
    }] : []),
    ...$viewComparisons.map(c => ({
      x: bodeOf(c).freq.map(f => f * axis.scale),
      y: bodeOf(c).phase,
      mode: 'lines',
      name: approxName(c.approxType, $lang),
      line: compareLine(c.approxType, $theme, { dash: $compareDash, mode: $colorMode, shuffle: $colorShuffle }),
    })),
  ]

  // Log keeps Plotly's own x fit; linear / sinh run down to DC
  $: fr = $viewBode?.freq?.length ? { min: $viewBode.freq[0], max: $viewBode.freq[$viewBode.freq.length - 1] } : null
  $: xSetup = freqSetup($xScaleKind, fr ? fr.min * axis.scale : 1, fr ? fr.max * axis.scale : 1)
  $: xRange = fr && $xScaleKind !== 'log' ? xSetup.range : null

  $: yDtick = phaseDtick(traces)
  $: yLabel = unit === 'norm' ? '$\\angle H(\\omega_n)\\ [^\\circ]$' : unit === 'rad' ? '$\\angle H(\\omega)\\ [^\\circ]$' : '$\\angle H(f)\\ [^\\circ]$'
</script>

<div class="phase-tab">
  <div class="plot-bar"><ScaleToggles /><LpNormToggle /></div>
  <div class="plot-host">
    <BodePlot
      {traces}
      {yLabel}
      {xRange}
      xLabel={axis.xLabel}
      xScale={xSetup.scale}
      {yDtick}
      uirevision={`phase-${$viewParams?.filter_type ?? '-'}-${unit}-${$xScaleKind}`}
      filename="filtool_phase"
      active={$activeTab === 'phase'}
    />
  </div>
</div>

<style>
  .phase-tab { display: flex; flex-direction: column; height: 100%; min-height: 0; min-width: 0; }
  .plot-host { flex: 1; min-height: 0; min-width: 0; }
  .plot-bar {
    flex: 0 0 auto; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.3rem 0.8rem;
    min-height: 2rem; padding: 0.2rem 0.75rem; border-bottom: 1px solid var(--surface-2);
  }
</style>
