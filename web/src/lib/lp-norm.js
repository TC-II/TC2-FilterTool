// Normalized low-pass prototype of a design (pure).
//
// Every magnitude design is a low-pass prototype (ωp = 1 rad/s, stopband edge
// ωa = the normalized selectivity) put through a frequency transformation, and
// a group-delay design is a prototype with τ₀ = 1 s scaled by 1/τ₀. The engine
// computes the same prototype when asked for that design directly, so these
// helpers only rewrite the params: order, denorm and gain carry over.

import { TWO_PI } from './approx.js'
import { LP, HP, BP, GD, F0_BW } from './params.js'

/** Normalized stopband edge ωa/ωp, as engine.rs normalized_parameters(). */
export function selectivity(p) {
  if (p.filter_type === LP) return p.wa / p.wp
  if (p.filter_type === HP) return p.wp / p.wa
  const band = p.filter_type === BP
  // bw is [inner, outer]: passband first for BP, stopband first for BR
  if (p.define_with === F0_BW) return p.bw[1] / p.bw[0]
  // Band edges: the outer band is tightened until it is symmetric about the inner centre
  const inner = band ? p.wp : p.wa
  const outer = [...(band ? p.wa : p.wp)]
  const w02 = inner[0] * inner[1]
  const lo = w02 / outer[1], hi = w02 / outer[0]
  if (lo > outer[0]) outer[0] = lo
  else if (hi < outer[1]) outer[1] = hi
  const wide = outer[1] - outer[0], narrow = inner[1] - inner[0]
  return wide / narrow
}

/**
 * Params of the normalized prototype of `p`. `order` pins N to the one already
 * found for `p` (skips the engine's order search).
 */
export function normalizedParams(p, order) {
  const fixed = order ? { N_min: order, N_max: order } : {}
  if (p.filter_type === GD) return { ...p, ...fixed, tau0: 1, wrg: p.wrg * p.tau0 }
  return { ...p, ...fixed, filter_type: LP, wp: 1, wa: selectivity(p), w0: 0, bw: [0, 0], wrg: 0 }
}

/** Bode span (Hz) of a prototype: two decades around its reference (1 rad/s, or ω_rg). */
export function normalizedRange(p) {
  const ref = (p.filter_type === GD ? p.wrg : 1) / TWO_PI
  return { min: ref * 0.01, max: ref * 100 }
}
