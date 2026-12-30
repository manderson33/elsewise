# Elsewise

Playable simulations of how things could have gone otherwise.

The first is **Unlearn**: Eidra, a town of 100 people who share 30 essential skills, and what happens to those skills when machines take over the work.

This is an early build.

## Run it

Needs Node 22 or later.

```
npm install
npm run dev     # opens the look study
npm test        # checks the model rules
```

- `docs/MODEL.md` describes the simulation. `npm run docs:model` refreshes its tables from the code.
- `src/engine` holds the simulation rules and has no rendering code.
- `src/look` holds the 3D look study. Its people follow set paths and are not simulated yet.
