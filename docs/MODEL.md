# Elsewise: Unlearn, model description

Status: draft for review, step 1. This follows the ODD protocol (Overview, Design concepts, Details) in its 2020 form [1].

**How to read the evidence labels.** Each rule is marked **[S]** when a cited source supports it, **[B]** when the project brief sets it, or **[A]** when it is our assumption. An assumption is a choice made so the model can run. It is not a finding, and it can be edited in `src/engine/config.ts`.

**What exists today.** Learning, forgetting, scarcity classes, the opening population and the one-day labour balance are implemented and tested. Everything else here is a specification for step 2.

## 1. Purpose and patterns

**Question.** When a community hands work to machines, under what conditions does it lose the ability to meet its own needs, and how long can it last once the machines stop?

The model is for exploring and teaching. It does not forecast any real society.

It will be judged useful if these patterns emerge without being scripted:

1. Skills that machines take over fade unless people deliberately practise them.
2. Loss is delayed. A skill can look healthy for years after practice stops, then lose several practitioners in a short period.
3. Skills held by few people are lost more often by chance than skills held by many.
4. After a blackout, towns with regular manual practice meet their needs for longer than matched towns without it.
5. Recovery takes much longer once the last practitioner is gone than while one can still teach.

Pattern 3 is debated in the research. Henrich's 2004 model links population size to skill loss [2]. Vaesen and colleagues dispute that link and its evidence [3]. Here, small-number loss comes from retirement and idleness, and we do not claim it explains any historical case.

## 2. Entities, state variables and scales

| Entity | Main state |
|---|---|
| Citizen (always 100) [B] | Identity, age, occupation, relationships and history; intelligence, curiosity, memory, technology dependence, willingness to teach, adaptability, motivation, health, energy, cooperation, confidence and risk tolerance; five scores for each of 30 skills |
| Skill (30) [B] | Domain, kind and complexity |
| Facility | Era, input, output, storage, wear, operating state and what it depends on |
| Archive | Physical and digital records for each skill, with completeness and whether they can be reached |
| Town | Food, water, energy and materials in store; policies; event log |

**Time.** One step is one day. A year has 365 days and four seasons. Runs last up to 100 years. [B]
**Space.** Places matter for display and for walking time only. [A]

### Five kinds of knowing

Each citizen has five separate scores from 0 to 100 for every skill [B]:

- **Theory:** can explain it.
- **Independent practice:** can do it by hand, alone. This is the score that defines competence, at 60 or more.
- **Teaching:** can pass it on. This also needs independent competence.
- **Operation:** can run the machine that does it.
- **Diagnosis:** can work out why the machine stopped and repair it.

Operating a machine raises Operation only. It never raises Diagnosis or Independent practice. [B]

### The 30 skills

<!-- skills:start -->
| Domain | Skill | Kind | Hours to competence | Expert idle limit |
|---|---|---|---|---|
| Food and water | Field crops | physical | 367 | 2.4 years |
| Food and water | Kitchen gardening | physical | 257 | 2.4 years |
| Food and water | Animal husbandry | physical | 367 | 2.4 years |
| Food and water | Food preservation | procedural | 257 | 1.9 years |
| Food and water | Milling and baking | physical | 257 | 2.4 years |
| Food and water | Water finding and treatment | procedural | 330 | 1.9 years |
| Engineering | Carpentry | physical | 440 | 2.4 years |
| Engineering | Masonry | physical | 440 | 2.4 years |
| Engineering | Metalworking | physical | 550 | 2.4 years |
| Engineering | Machine repair | procedural | 513 | 1.9 years |
| Engineering | Waterworks | cognitive | 513 | 1.5 years |
| Engineering | Textiles and clothing | physical | 330 | 2.4 years |
| Health and survival | First aid | procedural | 183 | 1.9 years |
| Health and survival | Diagnosis and nursing | cognitive | 660 | 1.5 years |
| Health and survival | Midwifery | procedural | 550 | 1.9 years |
| Health and survival | Medicine making | cognitive | 513 | 1.5 years |
| Health and survival | Fuel, fire and heating | physical | 183 | 2.4 years |
| Health and survival | Foraging and wayfinding | physical | 293 | 2.4 years |
| Technology | Electrical work | procedural | 476 | 1.9 years |
| Technology | Power generation | cognitive | 550 | 1.5 years |
| Technology | Electronics repair | procedural | 586 | 1.9 years |
| Technology | Programming | cognitive | 586 | 1.5 years |
| Technology | Communications | cognitive | 476 | 1.5 years |
| Technology | Automation control | cognitive | 623 | 1.5 years |
| Knowledge and society | Teaching | cognitive | 367 | 1.5 years |
| Knowledge and society | Record keeping | procedural | 257 | 1.9 years |
| Knowledge and society | Research methods | cognitive | 586 | 1.5 years |
| Knowledge and society | Mediation and governance | cognitive | 403 | 1.5 years |
| Knowledge and society | Planning and stores | cognitive | 330 | 1.5 years |
| Knowledge and society | Oral history and arts | cognitive | 257 | 1.5 years |
<!-- skills:end -->

*Hours to competence* assumes a teacher and average aptitude, starting from zero. *Expert idle limit* is how long a person at 90 can go without practice before falling below 60.

## 3. Process overview and scheduling

Each day runs in this order:

1. **World.** Season, weather, scheduled events and outages.
2. **Machines.** Each facility checks its inputs and dependencies. Failures pass on only through real shortages. [B]
3. **Needs.** The town works out demand for each service and what machines will cover.
4. **Choices.** Every citizen scores the possible activities and submits claims.
5. **Allocation.** Claims on tools, teachers and materials are settled by urgency, then by who has waited longest, then by a seeded draw. [A]
6. **Work.** Output, wear and use of stores are recorded.
7. **Knowledge.** Learning is applied, then forgetting.
8. **People.** Energy, health and motivation change. Retirees are replaced.
9. **Record.** The day's figures and the reason for each change are logged.

All citizens choose from the same start-of-day state, so list order gives no one an advantage.

## 4. Design concepts

- **Basic principles.** Use maintains skill, disuse erodes it, and teaching is work that competes with other work.
- **Emergence.** Prosperity, dependence, decline and recovery come from daily choices. No preset scripts an ending. [B]
- **Adaptation and objectives.** Citizens choose the activity with the best score (7.5).
- **Learning.** Citizens gain skill. They do not change how they decide.
- **Prediction.** Citizens look at today's stores and recent shortages. They do not foresee an outage unless it was announced. [A]
- **Sensing.** Citizens know their own state, the town's stores and the skills of people they know. Nobody knows that they are the last practitioner unless they know everyone else who held the skill. [A]
- **Interaction.** Teaching, collaboration and competition for tools.
- **Stochasticity.** One seeded generator per process, so changing one policy does not reshuffle unrelated events. That makes matched comparisons fair.
- **Collectives.** Households and workplaces affect relationships and location.
- **Observation.** All displays and reports read from the daily record.

## 5. Initialization

The baseline starts in the manual era with 100 adults, 120 days of food and 3 days of water. [A]

Every skill starts with at least five competent people and one expert [B]. Skills used in heavier daily work start with more, set by labour demand. Skills are spread so that no one carries far more than others.

**Technology skills in a manual town.** The brief asks for competent people in all 30 skills, including programming, before the town has much technology. We resolve this by giving Eidra a small demonstration turbine, radio and computer, looked after for 12 hours a day in total. [A]

### Can the opening town look after itself?

Daily skilled labour needed by hand, for 100 people. All figures are assumptions chosen for a plausible balance. They are not measurements.

<!-- services:start -->
| Service | Average hours | Spring | Summer | Autumn | Winter |
|---|---|---|---|---|---|
| Growing food | 180 | 216 | 198 | 252 | 54 |
| Milling, baking and preserving | 70 | 56 | 63 | 98 | 63 |
| Collecting and treating water | 40 | 40 | 40 | 40 | 40 |
| Fuel and heating | 50 | 45 | 20 | 50 | 85 |
| Buildings, tools and clothing | 90 | 90 | 90 | 72 | 108 |
| Health care | 30 | 30 | 30 | 30 | 30 |
| School, records and organising | 50 | 50 | 50 | 50 | 50 |
| Demonstration turbine, radio and computer | 12 | 12 | 12 | 12 | 12 |
| **Total** | **522** | **539** | **503** | **604** | **442** |
<!-- services:end -->

**Verified result.** Across 1,000 random opening towns and all four seasons, every service was fully met by hand. One hundred people working 8 hours a day supply 800 hours. The spare time left in autumn, the tightest season, is what the town can spend on teaching, study and repair. The test covers one representative day in each season. It assumes good health, sufficient materials and an average harvest. Whether stores last a full year will be tested in step 2.

## 6. Input data

None. Weather and events are generated from the seed.

## 7. Submodels

### 7.1 Learning

Each hour closes a fixed share of the gap to 100, so progress slows as skill rises:

`new = 100 − (100 − old) × e^(−k × hours)`, where `k = 0.0025 × mode × aptitude ÷ complexity`

*Mode* is 1 with a teacher, 0.75 from records and 0.6 by practice alone. The curve shape and all rates are assumptions. [A]

### 7.2 Forgetting

Nothing fades for the first 14 days without practice. After that, the score halves every *H* days:

`H = 330 × (1 + 3 × (best ever ÷ 100)²) × kind × memory`

- **330 days** comes from a 2025 meta-analysis of 1,344 effect sizes. It found that half of performance gains were lost after about 6.5 months for accuracy, 13 months for speed and 11 months for mixed measures [4]. We use 11 months. [S]
- **Better-learned skills last longer.** Overlearning is commonly linked to better retention, but the factor of 3 is ours. [A]
- **Kind** is 1.3 for physical, 1 for procedural and 0.8 for cognitive skills. The direction fits a study of airline pilots, whose hand-control skills stayed mostly intact with little practice while cognitive flying tasks showed more problems [5]. The size of the difference is ours. [S for direction, A for size]
- **Memory** varies by person from 0.7 to 1.3. [A]

The studies measured people who trained briefly. Applying them to lifelong practitioners is a stretch, so the half-life will be a headline setting in the sensitivity analysis.

Theory fades at half this rate. Operation and Diagnosis follow the same rule as practice. [A]

### 7.3 Scarcity

A skill is classed by how many citizens are independently competent [B]:

| Secure | Vulnerable | Endangered | Critical | Functionally extinct |
|---|---|---|---|---|
| 10 or more | 5 to 9 | 2 to 4 | 1 | 0 |

Functional extinction is not total loss. The model also tracks whether anyone still holds theory, and whether records exist and can be reached. An unreachable archive still exists. [B]

### 7.4 Recovery

A lost skill can return by four routes. All take time and materials [B]:

| Route | Needs | Speed |
|---|---|---|
| Instruction | A qualified teacher | 1 |
| Records | A reachable archive with enough detail, and basic literacy | 0.75 × completeness |
| Research | A citizen with research skill and partial theory | 0.4 [A] |
| Rediscovery | Tools, materials and trial and error | 0.2 [A] |

### 7.5 Daily choices

Each citizen has about 8 working hours and an energy budget. For every activity:

`score = urgency + convenience + personal benefit + community benefit − effort − risk + small seeded variation`

Traits change the weights. For example, technology dependence raises the value of convenience, and cooperation raises community benefit. Weights will be set in step 2 and listed here.

When machines free up time, it does not vanish. Citizens spend it by the same scoring, on rest, study, teaching, research or socialising.

### 7.6 Machines and eras

There are seven eras: manual, mechanical, electrical, digital, automated, AI-assisted and autonomous. Each raises output per labour hour and adds a dependency. Buildings from earlier eras stay standing and usable. In a total blackout, hand tools still work. [B]

### 7.7 Needs and failure

| Need | Demand per person per day | Basis |
|---|---|---|
| Food | 2,100 kcal | Initial planning figure for emergency rations [6] [S] |
| Water | 50 litres | WHO's typical volume for a household with one tap [7] [S] |
| Water, survival level | 15 litres | Sphere minimum for emergencies [8] [S] |

**Sustained failure** happens when food or water meets less than 90% of demand for seven days in a row. Each is counted separately. If neither fails, the report says the town lasted through the observation period. [B]

2,100 kcal is a planning average for a whole population. Adults doing heavy manual work need more, so step 2 will test a higher figure.

### 7.8 Replacement

Citizens retire at an age drawn around 65. An inexperienced adult takes each place at once. They bring no copied skills, only low general knowledge. [B, with age A]

## 8. Known limits

- No births, children, trade, migration or conflict.
- Skills are independent. In reality, metalworking helps with machine repair.
- One town of 100 is small, so chance matters. Conclusions need repeated trials.
- Labour figures are not calibrated to a historical community.

## Sources

1. Grimm et al. (2020). [The ODD protocol: a second update](https://www.jasss.org/23/2/7.html). *JASSS* 23(2) 7.
2. Henrich (2004). [Demography and cultural evolution: the Tasmanian case](https://www.cambridge.org/core/product/8CD08CC61E6FACF59EC02659B2BDA43C). *American Antiquity*.
3. Vaesen et al. (2016). [Population size does not explain past changes in cultural complexity](https://pmc.ncbi.nlm.nih.gov/articles/PMC4843435). *PNAS*.
4. [Procedural skill retention and decay: a meta-analytic review](https://pubmed.ncbi.nlm.nih.gov/40455501/) (2025). Read as an abstract only.
5. Casner et al. (2014). [The retention of manual flying skills in the automated cockpit](https://journals.sagepub.com/doi/10.1177/0018720814535628). *Human Factors*. Read as an abstract only.
6. UNHCR and partners. [Food and nutrition needs in emergencies](https://www.unhcr.org/uk/sites/uk/files/legacy-pdf/3b9cbef7a.pdf).
7. WHO. [Domestic water quantity infographic](https://www.who.int/docs/default-source/wash-documents/wash/infographic-domestic-water-quantity.pdf).
8. Sphere. [Water supply standard: access and water quantity](https://sphereprototype.conted.ox.ac.uk/standards/watersupply/accessAndWaterQuantity.html).
