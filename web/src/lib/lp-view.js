// What the plot tabs show: the design itself, or (the "LP norm." switch) its
// normalized low-pass prototype. Tabs read viewParams / viewResult / viewBode /
// viewComparisons; everything that edits the design keeps using the app stores.

import { derived } from 'svelte/store'
import { lpNorm, filterParams, filterResult, bodeData, comparisons, bodePoints } from '../stores/app.js'
import { getWorkerApi } from './worker-client.js'
import { normalizedParams, normalizedRange } from './lp-norm.js'
import { designBode } from './zpk-bode.js'
import { withRoots } from './roots.js'

const NONE = { params: null, result: null, bode: null, comparisons: [] }

async function prototypeOf(params, order, points) {
  const api = getWorkerApi()
  const p = normalizedParams(params, order)
  const raw = await api.filterDesign(p)
  if (raw.error) throw new Error(raw.error)
  const result = withRoots(raw)
  const r = normalizedRange(p)
  return { params: p, result, bode: await designBode(api, result, r.min, r.max, points) }
}

// The previous prototype stays up until the next one is complete, so plots never
// mix two designs.
const prototype = derived(
  [lpNorm, filterParams, filterResult, comparisons, bodePoints],
  ([$on, $params, $result, $comparisons, $points], set) => {
    if (!$on || !$params || !$result) { set(NONE); return }
    let dead = false
    // A redesign publishes params, result and Bode one after another: wait for all
    queueMicrotask(async () => {
      if (dead) return
      try {
        const points = Number($points) || 2000
        const main = await prototypeOf($params, $result.N, points)
        const others = await Promise.all($comparisons.map(async c => {
          const n = await prototypeOf({ ...$params, approx_type: c.approxType }, c.filterResult.N, points)
          return { approxType: c.approxType, filterResult: n.result, bodeData: n.bode }
        }))
        if (!dead) set({ ...main, comparisons: others })
      } catch (e) {
        console.error(e)
        if (!dead) set(NONE)
      }
    })
    return () => { dead = true }
  },
  NONE,
)

const pick = (real, key) => derived([lpNorm, prototype, real], ([$on, $proto, $real]) => ($on ? $proto[key] : $real))

export const viewParams      = pick(filterParams, 'params')
export const viewResult      = pick(filterResult, 'result')
export const viewBode        = pick(bodeData, 'bode')
export const viewComparisons = pick(comparisons, 'comparisons')
