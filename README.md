# Sled Hill

A first-person sledding game for the browser. You ride a plank toboggan down a snowy canyon past snowmen, pines, stumps, cabins, cracked ice, rock pillars and rolling snowballs. Hit anything solid and the sled breaks.

- **Steer:** ← → or A D. The nose stays where you point it. On a phone, hold the left or right side.
- **Jump:** ↑, W or Space. On a phone, press both sides at once.
- **Steering:** the sled only turns, it never sidesteps. The turn builds up and swings on after you let go, steering back undoes it quickly, the view trails behind and leans into it.
- **The start:** every run tips over the edge and slides down the drop up to normal riding speed (`src/start.js`).
- **Double rocks:** come down right on the edge between the two halves and you are thrown sky-high. Rarely, a ridge of rock blocks the valley behind one: smash through the fence into a tunnel, or land on top for the presents. Tests: `scripts/rocks.mjs`.
- **Rock pillars:** halfway up each one is a ring of snow. Jump past it so the edge of the sled brushes the ring just as you are at your highest, or as you come down on it, and it throws you up; only a perfect hit takes you really high. Straight at the pillar, too close or too low, and the sled breaks.
- **Frozen lake:** one of the ordinary stretches, as common as the ice islands. Ice from shore to shore, full of spikes, and the sled slides on where it was going, so turn early (`src/lake.js`). Tests: `scripts/lake.mjs`.
- **Day and night:** a day lasts two and a half minutes and goes by the clock, so everybody has the same hour (`src/night.js`). At night the trees have lights, dead trees carry lanterns, windows and campfires glow and the sled has a lamp; all of that is only light and changes nothing about the hill. `?debug&hour=0.7` stands still at night. The flames are a film made by `python3 scripts/flames.py public/fire.webp`, shown by `src/fire.js`. Tests: `scripts/night.mjs`.
- **Model room (F9, only for making the game):** every model in one big snowy room, each on its own with a code like R205, and free steering to ride round them. The codes are in `src/exhibits.js`: a new model gets the next free number, and a code never changes. The room itself is `src/room.js`, its page `public/models/`. Tests: `scripts/room.mjs`.
- **Snow stones:** the big round stones over the drop are too far apart to glide across. Jump from one to the next.
- **Fences:** every fence breaks when you ride through it.
- **Roofs:** the low cabins in the village have snow on the roof. Jump on, take the present, ride off.
- **Ice islands:** small islands grown together in clumps over the void. Land on one, jump to the next.
- **Cliff tops:** a big jump off a double rock can carry you up on to the cliffs. There is snow, trees, presents and always a way through, and you can drop back into the valley. Every 800 to 1000 m a wall of rock cuts the cliff top off and you have to: signs point the way, and the valley below is cleared for landing. Tests: `scripts/high.mjs`.
- **Shop:** gifts buy sleds: Gingerbread 120, Donut 140, Froggy 160, Brick 200 and Christmas 5000. On the Christmas sled an animal rides along, a different one each run: one of 22, from penguin, fox and polar bear to panda, lion, elephant, giraffe, owl and hedgehog. The shop is on the start and crash screens.
- **Land on snow:** anything with a flat snow top (rock pillars, ledges, snowy boulders) can be landed on, ridden over and jumped off. Hitting its side still breaks the sled.
- **Back in:** riding together, whoever is out comes back when the other one has gone 15 stars further: at that spot, blinking, with a countdown from 2 to 0. It ends when both are out at the same time.
- **Ghost race:** six fixed race tracks to ride alone. Your best run on each is recorded on this device and comes along as a see-through sled, with how far ahead or behind you are.
- **Daily hill:** one hill a day, the same for everyone, new at midnight UTC, with a list of the ten best. Slide as often as you like, your best run counts. The list lives in `netlify/lib/daily.mjs` (Netlify Blobs): it keeps a random id, the name you chose and the score, and throws old days away. Scores faster than possible are refused, but it can't catch every cheat. A name belongs to whoever picks it first, until it hasn't been used for a month.
- **Race:** choose Race under Play together. You start side by side in a narrower valley, and after red, yellow, green it is 2000 metres to the finish, with no presents and nothing left to luck. The track is made of parts in a new order each time: slaloms, gates, logs, rocks in the middle, a crack to jump, fences, a village street and five big curves, two of them more than half a circle. Each has an easy way past and a quicker one that takes skill. Speed comes from how you ride, not from knowing the track: hold into a curve close to its inside and the sled slides, builds up a push and shoots out when you let go (touch the cliff and it is lost); ride right behind the other one and they pull you along; strips with orange flags add a little. Red arrows on the cliff show every curve from far away. A small map at the side shows the track and both riders. The cliffs don't break the sled here, they only slow it down. A mirror at the side shows the other one. Crash and you blink for 0.8 seconds, then ride on along the easy way, and for a moment nothing can hit you. Both ride to the same green light, so whoever crosses the line first wins.
- **Play together:** one player gets a five-letter code, the other types it in. Both press Ready, one rides a little ahead of the other, and the stars of both add up at the end. Quick match pairs two people who press it at about the same time, with no code. The browsers talk to each other directly (WebRTC); `netlify/functions/sled-room.mjs` only helps them find each other. There is no relay, so a few strict networks can't connect.
- **P** pauses, **M** mutes. Gamepads work too.

```
npm install
npm start      # play at http://localhost:5173
npm run build  # finished game in dist/
npm test       # plays the build through its real controls
npm run phone  # touch, turning, and rescue when a phone's graphics fail
npm run duo    # two browsers play together
node scripts/race.mjs map   # the race; also wild, short, feel, duo, clock, finish and quick
npm run ghost  # the ghost race
npm run lake    # the frozen lake
npm run room    # the model room
npm run night   # day and night
npm run daily  # the daily hill and its list
npm run ride   # autopilot over eight courses
npm run feel   # measures turning, jump and speed
```

Where things are: `src/main.js` riding, camera, controls, screens · `src/run.js` what lies ahead · `src/hill.js` the shape of the hill · `src/models.js`, `src/sled.js`, `src/craft.js`, `src/cute.js`, `src/brick.js` the things on it · `src/xmas.js` the Christmas sled · `src/shop.js` the shop · `src/duo.js` playing together · `src/race.js` the race · `src/daily.js` the daily hill · `src/lake.js` the frozen lake · `src/ghost.js` the ghost race · `src/link.js` the connection · `scripts/shop-art.mjs` its pictures · `src/gfx.js` getting a picture on every phone · `src/paint.js` colours and the one flat material · `src/fx.js` flakes, spray, confetti · `src/audio.js` all sound.

The look and handling follow Snow Rider 3D. All models and code here are original and nothing is taken from that game. The snow and wind under the sled are made in code; every other sound is a public-domain recording (`src/sfx`). Typeface: Open Sans (OFL).

## On the Play Indie site

The site is uploaded as a whole folder, so any upload that lacks these files removes the game from it. To add Sled Hill to a copy of the site folder:

```
npm run build
node scripts/logo.mjs        # logo, saved as site/logo.svg
node scripts/site-art.mjs    # pictures, staged in the real game
python3 scripts/site.py path/to/site-folder   # needs Pillow
```

The pictures for game pages, `site/cover.png` (800 × 800), `site/header.png` (1600 × 600), `site/icon.png` (512 × 512) and `site/screenshot-1.png` and `-2.png` (1600 × 900), are drawn bigger and then made smaller:

```
node scripts/cover.mjs .shots/cover.png
node scripts/icon.mjs .shots/icon.png
node scripts/screens.mjs day 3 0.2 fox 248          # site/screenshot-1.png
node scripts/screens.mjs night 991 0.72 panda 499   # site/screenshot-2.png
node scripts/header.mjs .shots/header.png
python3 scripts/header.py .shots/header.png site/header.png 0.5 0.55 0.08   # needs Pillow and numpy
```

That writes `media/sled-hill/`, `sled-hill/` and the homepage entry.
