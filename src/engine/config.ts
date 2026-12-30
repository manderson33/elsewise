// Every tunable number in the model lives here. docs/MODEL.md is generated from these tables.

export type Domain = 'Food and water' | 'Engineering' | 'Health and survival' | 'Technology' | 'Knowledge and society'
/** Physical skills fade slowest and cognitive ones fastest (see MODEL.md, 7.2). */
export type SkillKind = 'physical' | 'procedural' | 'cognitive'
export interface Skill {
  id: string
  name: string
  domain: Domain
  kind: SkillKind
  /** Multiplies the hours needed to learn. 1 = about a year at one hour a day. */
  complexity: number
}
const s = (id: string, name: string, domain: Domain, kind: SkillKind, complexity: number): Skill => ({ id, name, domain, kind, complexity })

export const SKILLS: readonly Skill[] = [
  s('crops', 'Field crops', 'Food and water', 'physical', 1),
  s('garden', 'Kitchen gardening', 'Food and water', 'physical', 0.7),
  s('livestock', 'Animal husbandry', 'Food and water', 'physical', 1),
  s('preserving', 'Food preservation', 'Food and water', 'procedural', 0.7),
  s('milling', 'Milling and baking', 'Food and water', 'physical', 0.7),
  s('water', 'Water finding and treatment', 'Food and water', 'procedural', 0.9),
  s('carpentry', 'Carpentry', 'Engineering', 'physical', 1.2),
  s('masonry', 'Masonry', 'Engineering', 'physical', 1.2),
  s('metalwork', 'Metalworking', 'Engineering', 'physical', 1.5),
  s('mechanics', 'Machine repair', 'Engineering', 'procedural', 1.4),
  s('hydraulics', 'Waterworks', 'Engineering', 'cognitive', 1.4),
  s('textiles', 'Textiles and clothing', 'Engineering', 'physical', 0.9),
  s('firstaid', 'First aid', 'Health and survival', 'procedural', 0.5),
  s('nursing', 'Diagnosis and nursing', 'Health and survival', 'cognitive', 1.8),
  s('midwifery', 'Midwifery', 'Health and survival', 'procedural', 1.5),
  s('remedies', 'Medicine making', 'Health and survival', 'cognitive', 1.4),
  s('fuel', 'Fuel, fire and heating', 'Health and survival', 'physical', 0.5),
  s('wayfinding', 'Foraging and wayfinding', 'Health and survival', 'physical', 0.8),
  s('electrical', 'Electrical work', 'Technology', 'procedural', 1.3),
  s('generation', 'Power generation', 'Technology', 'cognitive', 1.5),
  s('electronics', 'Electronics repair', 'Technology', 'procedural', 1.6),
  s('programming', 'Programming', 'Technology', 'cognitive', 1.6),
  s('networks', 'Communications', 'Technology', 'cognitive', 1.3),
  s('automation', 'Automation control', 'Technology', 'cognitive', 1.7),
  s('teaching', 'Teaching', 'Knowledge and society', 'cognitive', 1),
  s('records', 'Record keeping', 'Knowledge and society', 'procedural', 0.7),
  s('research', 'Research methods', 'Knowledge and society', 'cognitive', 1.6),
  s('mediation', 'Mediation and governance', 'Knowledge and society', 'cognitive', 1.1),
  s('logistics', 'Planning and stores', 'Knowledge and society', 'cognitive', 0.9),
  s('history', 'Oral history and arts', 'Knowledge and society', 'cognitive', 0.7),
]

export const PARAMS = {
  population: 100,
  daysPerYear: 365,
  workHoursPerDay: 8,
  competent: 60,
  expert: 85,
  /** Below this a person cannot help even under supervision. */
  helper: 30,
  helperOutput: 0.5,
  minCompetentPerSkill: 5,
  // learning
  learningRate: 0.0025,
  practiceOnlyFactor: 0.6,
  recordsFactor: 0.75,
  // decay
  graceDays: 14,
  baseHalfLifeDays: 330,
  overlearning: 3,
  kindFactor: { physical: 1.3, procedural: 1, cognitive: 0.8 } as Record<SkillKind, number>,
  // needs
  kcalPerPerson: 2100,
  litresPerPerson: 50,
  litresSurvival: 15,
  failureThreshold: 0.9,
  failureDays: 7,
  openingFoodDays: 120,
  openingWaterDays: 3,
} as const

/** A daily service the town needs, in skilled labour hours for 100 people working by hand. */
export interface Service { id: string; name: string; hours: number; skills: string[]; season?: [number, number, number, number] }
/** season = multiplier for spring, summer, autumn, winter (mean 1). */
export const SERVICES: readonly Service[] = [
  { id: 'growing', name: 'Growing food', hours: 180, skills: ['crops', 'garden', 'livestock'], season: [1.2, 1.1, 1.4, 0.3] },
  { id: 'processing', name: 'Milling, baking and preserving', hours: 70, skills: ['milling', 'preserving'], season: [0.8, 0.9, 1.4, 0.9] },
  { id: 'water', name: 'Collecting and treating water', hours: 40, skills: ['water', 'hydraulics'] },
  { id: 'heat', name: 'Fuel and heating', hours: 50, skills: ['fuel', 'wayfinding'], season: [0.9, 0.4, 1, 1.7] },
  { id: 'upkeep', name: 'Buildings, tools and clothing', hours: 90, skills: ['carpentry', 'masonry', 'metalwork', 'mechanics', 'textiles'], season: [1, 1, 0.8, 1.2] },
  { id: 'care', name: 'Health care', hours: 30, skills: ['nursing', 'firstaid', 'midwifery', 'remedies'] },
  { id: 'civic', name: 'School, records and organising', hours: 50, skills: ['teaching', 'records', 'logistics', 'mediation', 'history', 'research'] },
  { id: 'devices', name: 'Demonstration turbine, radio and computer', hours: 12, skills: ['electrical', 'generation', 'electronics', 'programming', 'networks', 'automation'] },
]
