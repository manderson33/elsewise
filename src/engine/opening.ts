import { PARAMS as P, SERVICES, SKILLS } from './config.ts'
import { between, createRng, shuffle } from './rng.ts'

/** levels[person][skill], independent practice 0-100. */
export type Levels = number[][]

/** Practitioners wanted per skill: enough for its share of daily work, never below the brief's minimum. */
export function practitionerTargets(): number[] {
  return SKILLS.map((sk) => {
    const svc = SERVICES.find((v) => v.skills.includes(sk.id))
    const peak = svc ? (svc.hours * Math.max(...(svc.season ?? [1]))) / svc.skills.length : 0
    return Math.max(P.minCompetentPerSkill + 1, Math.ceil((peak / P.workHoursPerDay) * 1.35))
  })
}

export function createOpeningLevels(seed: number): Levels {
  const r = createRng(seed)
  const levels: Levels = Array.from({ length: P.population }, () => SKILLS.map(() => (r() < 0.25 ? between(r, 10, 50) : between(r, 0, 10))))
  const load = new Array<number>(P.population).fill(0)
  practitionerTargets().forEach((target, k) => {
    // Give each skill to the people carrying the fewest so far; ties are broken by a seeded shuffle.
    const order = shuffle(r, load.map((_, i) => i)).sort((a, b) => load[a] - load[b])
    order.slice(0, target).forEach((person, n) => {
      levels[person][k] = n === 0 ? between(r, P.expert, 97) : between(r, P.competent + 2, P.expert)
      load[person]++
    })
  })
  return levels
}

export interface ServiceResult { id: string; demand: number; supplied: number }
export interface DayBalance { services: ServiceResult[]; freeHours: number }

/**
 * Can this town meet one day's demand by hand? Skilled hours are assigned by maximum flow, so a
 * shortage reported here means no assignment of competent people could have avoided it. Any gap is
 * then filled by helpers at half output, if a competent person is present on that service.
 */
export function balanceDay(levels: Levels, season: 0 | 1 | 2 | 3): DayBalance {
  const skillIdx = SERVICES.map((v) => v.skills.map((id) => SKILLS.findIndex((x) => x.id === id)))
  const best = levels.map((row) => skillIdx.map((ks) => Math.max(...ks.map((k) => row[k]))))
  const demand = SERVICES.map((v) => v.hours * (v.season?.[season] ?? 1))
  const hoursLeft = levels.map(() => P.workHoursPerDay as number)
  const need = [...demand]
  const given = levels.map(() => SERVICES.map(() => 0))
  const EPS = 1e-9

  // Push hours from `person` into a service with unmet need, moving already assigned people if required.
  const push = (person: number, amount: number, seen: Set<number>): number => {
    for (let v = 0; v < need.length; v++) {
      if (seen.has(v) || best[person][v] < P.competent) continue
      seen.add(v)
      if (need[v] > EPS) {
        const h = Math.min(amount, need[v])
        need[v] -= h
        given[person][v] += h
        return h
      }
      for (let q = 0; q < levels.length; q++) {
        if (q === person || given[q][v] <= EPS) continue
        const moved = push(q, Math.min(amount, given[q][v]), seen)
        if (moved > 0) {
          given[q][v] -= moved
          given[person][v] += moved
          return moved
        }
      }
    }
    return 0
  }
  for (let person = 0; person < levels.length; person++) {
    while (hoursLeft[person] > EPS) {
      const h = push(person, hoursLeft[person], new Set())
      if (h <= EPS) break
      hoursLeft[person] -= h
    }
  }
  for (let v = 0; v < need.length; v++) {
    if (need[v] <= EPS || !given.some((g) => g[v] > EPS)) continue
    for (let q = 0; q < levels.length && need[v] > EPS; q++) {
      if (best[q][v] < P.helper || best[q][v] >= P.competent) continue
      const h = Math.min(hoursLeft[q], need[v] / P.helperOutput)
      hoursLeft[q] -= h
      need[v] -= h * P.helperOutput
    }
  }
  return {
    services: SERVICES.map((s, v) => ({ id: s.id, demand: demand[v], supplied: demand[v] - need[v] })),
    freeHours: hoursLeft.reduce((a, b) => a + b, 0),
  }
}
