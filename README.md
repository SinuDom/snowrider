# Slippery Slope

One yeti. One bathtub. No brakes. A first-person downhill game for the browser, made for Play Indie.

Steer with the arrow keys or A/D, jump with space, pause with P, mute with M. On a phone, drag to steer and tap to jump. Gamepads work too.

## Working on it

```
npm install
npm run dev      # http://localhost:5173/slippery-slope/
npm run build    # writes play-indie/slippery-slope/
npm test         # autopilot over 24 mountains, real keys, phone screen (needs Playwright)
```

| File | What is in it |
| --- | --- |
| `src/track.js` | The shape of the hill, speed, gravity |
| `src/world.js` | Zones, where obstacles and soap go, terrain |
| `src/props.js` | Every model, built in code |
| `src/tub.js` | The bathtub, the yeti, the crash |
| `src/look.js` | Colours, times of day, sky, light |
| `src/main.js` | Riding, camera, input, screens |
| `src/audio.js` | Sound effects and music, all generated |

`scripts/shots.mjs` photographs every zone. `scripts/logo.mjs`, then `scripts/media.mjs` and `scripts/media.py`, remake the logo and the site pictures.
`play-indie/ADD-TO-SITE.md` says how to put it on the site.
