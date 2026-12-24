# Down by Dark

A first-person sledding game for the browser. You ride a wooden sled down a forested mountain from sunset, through the night, to first light. Embers keep the lantern on your bow lit.

- **Steer:** ← → or A D, or drag. **Jump:** Space, or tap. Hold for a longer jump.
- **P** pauses, **M** mutes. Gamepads work too.

```
npm install
npm start      # play at http://localhost:5173
npm run build  # finished game in dist/
npm test       # plays the build through its real controls
npm run ride   # autopilot over eight courses, checks a clear line always exists
npm run feel   # measures steering and jump response
```

Where things are: `src/main.js` riding, camera and controls · `src/course.js` what lies ahead · `src/ground.js` the shape of the hill · `src/light.js` time of day and lighting · `src/snow.js`, `src/sky.js`, `src/scenery.js`, `src/sled.js`, `src/fx.js` the look · `src/post.js` light shafts, bloom, speed blur · `src/audio.js` sound and score.

All models, textures, sound and music are generated in code. Typeface: Josefin Sans (OFL).
