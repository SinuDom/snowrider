# Adding Slippery Slope to Play Indie

This folder mirrors the layout of playindie.netlify.app. Copy both folders into the site root:

- `slippery-slope/` is the game
- `media/slippery-slope/` holds the backdrop, logo, tile and share picture

Then add two blocks to the site's `index.html`.

Inside `<main>`, after the Going Down section:

```html
<section class="game" id="slippery-slope">
<div class="back"><img src="/media/slippery-slope/back.webp" alt=""></div>
<h2><img class="logo" src="/media/slippery-slope/logo.webp" alt="Slippery Slope"></h2>
<p class="tag">One yeti. One bathtub. No brakes.</p>
<p class="facts">1 player, keyboard, touch or gamepad</p>
<a class="play" href="/slippery-slope/" aria-label="Play Slippery Slope">Play</a>
</section>
```

Inside `<nav>`, after the Going Down button:

```html
<button type="button" aria-pressed="false"><img src="/media/slippery-slope/tile.webp" width="416" height="234" alt="">Slippery Slope</button>
```

`site.js` and `style.css` need no changes.
