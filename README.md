# Sled Hill

A first-person sledding game for the browser. You ride a plank toboggan down a snowy canyon past snowmen, pines, stumps, cabins, cracked ice, rock pillars and rolling snowballs. Hit anything solid and the sled breaks.

- **Steer:** ← → or A D. The nose stays where you point it. On a phone, hold the left or right side.
- **Jump:** ↑, W or Space. On a phone, swipe up.
- **Land on snow:** anything with a flat snow top (rock pillars, ledges, snowy boulders) can be landed on, ridden over and jumped off. Hitting its side still breaks the sled.
- **P** pauses, **M** mutes. Gamepads work too.

```
npm install
npm start      # play at http://localhost:5173
npm run build  # finished game in dist/
npm test       # plays the build through its real controls
npm run ride   # autopilot over eight courses
npm run feel   # measures turning, jump and speed
```

Where things are: `src/main.js` riding, camera, controls, screens · `src/run.js` what lies ahead · `src/hill.js` the shape of the hill · `src/models.js`, `src/sled.js` the things on it · `src/paint.js` colours and the one flat material · `src/fx.js` flakes, spray, confetti · `src/audio.js` all sound.

The look and handling follow Snow Rider 3D. All models, code, sound and music here are original and made in code; nothing is taken from that game. Typeface: Open Sans (OFL).
