import { describe, expect, it } from 'vitest'
import { PARAMS as P, SERVICES, SKILLS } from '../src/engine/config'
import { balanceDay, createOpeningLevels } from '../src/engine/opening'
import { classify, daysUntilNotCompetent, decay, hoursToReach, learn } from '../src/engine/skills'

const seeds = Array.from({ length: 1000 }, (_, i) => i + 1)
const skill = (id: string) => SKILLS.find((s) => s.id === id)!

describe('catalogue', () => {
  it('has 30 unique skills, six in each of five domains', () => {
    expect(new Set(SKILLS.map((s) => s.id)).size).toBe(30)
    const count = new Map<string, number>()
    SKILLS.forEach((s) => count.set(s.domain, (count.get(s.domain) ?? 0) + 1))
    expect([...count.values()]).toEqual([6, 6, 6, 6, 6])
  })
  it('uses every skill in exactly one service, and seasons average to 1', () => {
    expect(SERVICES.flatMap((s) => s.skills).sort()).toEqual(SKILLS.map((s) => s.id).sort())
    for (const s of SERVICES) if (s.season) expect(s.season.reduce((a, b) => a + b) / 4).toBeCloseTo(1)
  })
})

describe('opening town, 1,000 seeds', () => {
  it('has 100 people, five competent people and one expert in every skill', () => {
    for (const seed of seeds) {
      const town = createOpeningLevels(seed)
      expect(town).toHaveLength(100)
      SKILLS.forEach((_, k) => {
        expect(town.filter((p) => p[k] >= P.competent).length).toBeGreaterThanOrEqual(5)
        expect(town.some((p) => p[k] >= P.expert)).toBe(true)
      })
    }
  })
  it('meets every service by hand in every season', () => {
    for (const seed of seeds) {
      const town = createOpeningLevels(seed)
      for (const season of [0, 1, 2, 3] as const)
        for (const s of balanceDay(town, season).services) expect(s.supplied, `${s.id} seed ${seed} season ${season}`).toBeCloseTo(s.demand, 6)
    }
  })
  it('replays exactly from a seed', () => {
    expect(createOpeningLevels(7)).toEqual(createOpeningLevels(7))
    expect(createOpeningLevels(7)).not.toEqual(createOpeningLevels(8))
  })
  it('fails when nobody can grow food', () => {
    const town = createOpeningLevels(1).map((p) => p.map((v, k) => (['crops', 'garden', 'livestock'].includes(SKILLS[k].id) ? 0 : v)))
    expect(balanceDay(town, 0).services.find((s) => s.id === 'growing')!.supplied).toBe(0)
  })
})

describe('learning and forgetting', () => {
  it('has diminishing returns and never passes 100', () => {
    const c = skill('crops')
    expect(learn(20, 50, c) - 20).toBeGreaterThan(learn(70, 50, c) - 70)
    expect(learn(99, 1e6, c)).toBeLessThanOrEqual(100)
    expect(learn(0, hoursToReach(60, c), c)).toBeCloseTo(60)
  })
  it('learns fastest with a teacher and slowest alone', () => {
    const c = skill('masonry')
    expect(hoursToReach(60, c, 'instruction')).toBeLessThan(hoursToReach(60, c, 'records'))
    expect(hoursToReach(60, c, 'records')).toBeLessThan(hoursToReach(60, c, 'practice'))
  })
  it('holds through the grace period, then fades; experts last longer', () => {
    const c = skill('carpentry')
    expect(decay(80, 80, P.graceDays, c)).toBe(80)
    expect(decay(80, 80, 400, c)).toBeLessThan(80)
    expect(daysUntilNotCompetent(90, c)).toBeGreaterThan(daysUntilNotCompetent(70, c))
    const d = daysUntilNotCompetent(90, c)
    expect(decay(90, 90, d, c)).toBeCloseTo(60)
  })
  it('classifies scarcity at the brief’s boundaries', () => {
    expect([10, 9, 5, 4, 2, 1, 0].map(classify)).toEqual(['secure', 'vulnerable', 'vulnerable', 'endangered', 'endangered', 'critical', 'functionally extinct'])
  })
})
