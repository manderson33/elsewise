import { PARAMS as P, type Skill } from './config.ts'

export type LearningMode = 'instruction' | 'records' | 'practice'
const modeFactor: Record<LearningMode, number> = { instruction: 1, records: P.recordsFactor, practice: P.practiceOnlyFactor }

/** Diminishing returns: each hour closes a fixed share of the gap to 100. */
export function learn(level: number, hours: number, skill: Skill, mode: LearningMode = 'instruction', aptitude = 1): number {
  const k = (P.learningRate * modeFactor[mode] * aptitude) / skill.complexity
  return 100 - (100 - level) * Math.exp(-k * hours)
}
export function hoursToReach(target: number, skill: Skill, mode: LearningMode = 'instruction', aptitude = 1): number {
  const k = (P.learningRate * modeFactor[mode] * aptitude) / skill.complexity
  return -Math.log(1 - target / 100) / k
}
/** Half-life grows with the best level ever reached (overlearning) and with personal memory. */
export function halfLife(peak: number, skill: Skill, memory = 1): number {
  return P.baseHalfLifeDays * (1 + P.overlearning * (peak / 100) ** 2) * P.kindFactor[skill.kind] * memory
}
/** Level after `idleDays` without practice. Nothing fades during the grace period. */
export function decay(level: number, peak: number, idleDays: number, skill: Skill, memory = 1): number {
  const t = Math.max(0, idleDays - P.graceDays)
  return level * 0.5 ** (t / halfLife(peak, skill, memory))
}
/** Idle days until someone at `level` is no longer independently competent. */
export function daysUntilNotCompetent(level: number, skill: Skill, memory = 1): number {
  if (level < P.competent) return 0
  return P.graceDays + halfLife(level, skill, memory) * Math.log2(level / P.competent)
}
export type SkillStatus = 'secure' | 'vulnerable' | 'endangered' | 'critical' | 'functionally extinct'
export function classify(competentPeople: number): SkillStatus {
  if (competentPeople >= 10) return 'secure'
  if (competentPeople >= 5) return 'vulnerable'
  if (competentPeople >= 2) return 'endangered'
  return competentPeople === 1 ? 'critical' : 'functionally extinct'
}
