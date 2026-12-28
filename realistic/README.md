# Snowrider

Sled Hill's realistic sister: the same hills, the same rules and the same handling, filmed instead of drawn. It is a project of its own in this folder and plays at https://snowrider-35wa.netlify.app. Sled Hill in the folder above is not touched by it.

- **Same game:** the same number gives the same hill in both, obstacle for obstacle. Everything in the [Sled Hill README](../README.md) about steering, jumps, pillars, double rocks, the cliff tops, the frozen lake, the daily hill, ghost races, racing and playing together holds here too.
- **Day and night:** a day lasts four minutes here (`src/night.js`). Add `?hour=0.45` to the address to keep it at dusk: 0 is sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight.
- **The picture** (`src/film.js`): sun and moon shadows, light worked out in full range, glow, sunbeams, motion blur, film-like exposure and a little grain. The sky is worked out from how air scatters light (`src/air.js`).
- **Surfaces** (`src/paint.js`): one material for everything, with thirteen photographed surfaces. Snow lies on whatever faces up.
- **Slower computers:** the game watches its own speed and steps down in small stages: first the resolution, then shadows, sunbeams and blur (`ease` in `src/gfx.js`). The hill never changes.
- **Model room (F9, only for making the game):** as in Sled Hill, with the same codes.

```
npm install    # in the folder above
cd realistic
npm start      # play at http://localhost:5173
npm run build  # finished game in dist/
npm test
python3 scripts/site.py ../.shots/site   # the folder for Netlify
```

The checks in `scripts/` are the ones of Sled Hill and are run the same way.

## Made with

- Surfaces and scanned rocks, stump, barrel and lantern: [Poly Haven](https://polyhaven.com) and [ambientCG](https://ambientcg.com), all CC0.
- Lettering: [Barlow](https://github.com/jpt/barlow), SIL Open Font License (`public/fonts/OFL.txt`).
- [three.js](https://threejs.org) and [cannon-es](https://github.com/pmndrs/cannon-es), both MIT.
- Trees, snow, cliffs, cabins, sleds, animals and sounds are this game's own.
