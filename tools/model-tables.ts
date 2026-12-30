// Writes the skill and labour tables in docs/MODEL.md from the engine's own numbers.
import { readFileSync, writeFileSync } from 'node:fs'
import { SERVICES, SKILLS } from '../src/engine/config.ts'
import { daysUntilNotCompetent, hoursToReach } from '../src/engine/skills.ts'

const file = new URL('../docs/MODEL.md', import.meta.url)
const skills = ['| Domain | Skill | Kind | Hours to competence | Expert idle limit |', '|---|---|---|---|---|',
  ...SKILLS.map((s) => `| ${s.domain} | ${s.name} | ${s.kind} | ${Math.round(hoursToReach(60, s))} | ${(daysUntilNotCompetent(90, s) / 365).toFixed(1)} years |`)].join('\n')
const h = (n: number) => String(Math.round(n))
const day = (s: (typeof SERVICES)[number], i: number) => s.hours * (s.season?.[i] ?? 1)
const total = (f: (s: (typeof SERVICES)[number]) => number) => h(SERVICES.reduce((a, s) => a + f(s), 0))
const services = ['| Service | Average hours | Spring | Summer | Autumn | Winter |', '|---|---|---|---|---|---|',
  ...SERVICES.map((s) => `| ${s.name} | ${s.hours} | ${[0, 1, 2, 3].map((i) => h(day(s, i))).join(' | ')} |`),
  `| **Total** | **${total((s) => s.hours)}** | ${[0, 1, 2, 3].map((i) => `**${total((s) => day(s, i))}**`).join(' | ')} |`].join('\n')
let text = readFileSync(file, 'utf8')
for (const [name, table] of Object.entries({ skills, services }))
  text = text.replace(new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`), `$1\n${table}\n$2`)
writeFileSync(file, text)
