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

## On the Play Indie site

The site is uploaded as a whole folder, so any upload that lacks these files removes the game from it. To add Sled Hill to a copy of the site folder:

```
npm run build
node scripts/logo.mjs        # logo, saved as site/logo.svg
node scripts/site-art.mjs    # pictures, staged in the real game
python3 scripts/site.py path/to/site-folder   # needs Pillow
```

That writes `media/sled-hill/`, `sled-hill/` and the homepage entry.

## The secret sled

Typing C, O, D, E opens a box for the secret code. `netlify/functions/secret.mts` compares it with `SLED_SECRET_CODE` on Netlify and only then sends the dancer's pictures, which are kept in `private/` (not in git, not in the public folder). The right code opens the shop, where the dancing sled costs 100 gifts. A new code only takes effect after the next upload. `scripts/dancer.py` makes the picture sheet from cut-out video frames.
