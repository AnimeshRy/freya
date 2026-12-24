# Freya: a Pomodoro timer that goes somewhere (PRD)

## Context

You like Faye Can Focus's videos, where a light climbs a mountain while you work and rests when you rest. You want that as a personal website where you choose the scene and the times. It runs entirely in the browser, with no backend.

## Is it worth building?

**Yes, as a personal project.** As a business it would be harder, because the idea already exists in app form.

- **People want it.** The video you linked has about 271,000 views, and the channel's whole pitch is "Normal Pomodoro timers are boring."
- **A website beats a video on control.** A video fixes the times, scene and sound, and it can't resume at your pace. Yours can change all of them.
- **Similar products exist.** Focus Traveller (climb a mountain) and FocusFlight (fly a route) are App Store apps. Flocus is a web timer with scenes, but its page mentions no journey. I did only a light search for web versions.
- **The main risk is the art, not the code.** One engine runs every scene. Twelve good images with clear routes are most of the work.
- **The second risk is novelty wearing off.** Simple test: do you still open it on 5 of your first 10 working days?

## How the reference video works

- It is **one still painting**, seen from above at an angle. It is not a 3D world or filmed footage.
- Code draws a glowing trail and dot over it, plus small touches such as rippling water and drifting snow.
- The light shifts from dusk to night to dawn over the session.
- The timer sits top left: phase, large countdown, segmented progress bar, next stop.
- The dot stops at a waypoint for each break.
- The sound is brown noise and a soft chime, with **no music**. The creator says all of it is original, so we make our own art and sound and reuse none of theirs.

## What you do in the app

1. **Choose a scene** from a gallery of 12 large thumbnails.
2. **Set the session.** Pick 25/5 or 50/10, or enter your own: focus 1–180 min, break 1–60 min, 1–8 rounds. The total time is shown. Default is 50/10 with 3 rounds.
3. **Start.** The scene fills the window, and the mover sets off after a 5-second countdown.
4. **Work.** The mover travels and the trail glows behind it. Controls fade when the mouse is still.
5. **Rest.** A chime plays, the mover stops, and the break counts down. The next focus starts by itself.
6. **Arrive.** The last focus ends exactly at the destination. You see "You made it" and the total focus time.

## Requirements

**Timer**
- Pause/resume, skip break, and end session. Focus can't be skipped, so progress always means real work.
- Only focus time moves the mover. With 3 rounds it rests at 1/3 and 2/3 of the route, and there is no break after the last round.
- The browser tab title shows the phase and time left.
- Refreshing the page keeps your place. If the page was asleep or closed for more than 2 minutes, it comes back paused where it left off.

**Scene**
- Fills any desktop window without stretching. The route stays aligned with the picture at every size.
- Shows countdown, phase, progress bar and "42% there". Over 2.5 hours the mover covers about half a pixel per second, so the trail, the percentage and a small idle motion are what make progress noticeable.
- Light shifts across the session, with one ambient effect per scene.
- Fullscreen button. The screen stays awake while a session runs.
- Ambient motion turns off if your system asks for reduced motion.

**Sound**
- Brown noise and chime are generated in the browser, so there are no files.
- Music is a shuffled playlist of public-domain tracks.
- Separate volumes for noise and music, plus mute. Settings are remembered.

**Not in this version:** accounts, sync, statistics, streaks, to-do lists, long breaks, notifications, uploading your own scenes, and a dedicated phone layout.

## The 12 scenes

| # | Scene | Mover | Route | Ambient effect | Art |
|---|---|---|---|---|---|
| 1 | Summit | Light | River mouth → snowy peak | Drifting snow | AI |
| 2 | Shoreline | Sea turtle | Top of beach → open water | Surf | AI |
| 3 | Lighthouse | Sailboat | Harbour → lighthouse island | Water glints | AI |
| 4 | Night drive | Car | City edge → cliff village | Stars | Stock or AI |
| 5 | Alpine rail | Train | Valley station → high pass | Mist | AI |
| 6 | Balloon | Hot-air balloon | Meadow → far ridge | Clouds | Stock or AI |
| 7 | River | Canoe | Forest spring → lake | Water glints | Stock or AI |
| 8 | Dunes | Camel | Camp → oasis | Blowing sand | Stock or AI |
| 9 | Temple steps | Lantern | Village → hilltop shrine | Fireflies | AI |
| 10 | Deep sea | Submarine | Surface → glowing reef | Bubbles | AI |
| 11 | Space | Probe | Small moon → ringed planet | Stars | AI |
| 12 | Autumn ride | Cyclist | Farmhouse → hill café | Falling leaves | AI |

Ambient effects share one small particle layer with different settings. They are not 12 separate animations.

## Assets

**Prompt for every AI scene** (fill in the brackets from the table):

> Hand-painted digital landscape, high-angle three-quarter aerial view, [start] in the lower left, [end] in the upper right, one clear continuous [trail/road/river/open water] connecting them, rich natural detail, soft dusk light, calm mood, dark uncluttered area in the upper left, 16:9, no text, no people, no vehicles, no animals

- The empty upper left is for the timer. Leave the mover out of the painting; code draws it on top.
- Deep sea runs top to bottom, so swap the positions in its prompt.
- Paint in soft dusk light. Code handles the shift to night and dawn, so one image per scene is enough.
- Upscale to 3840×2160 and save as WebP, aiming for under 1.5 MB. Only the chosen scene loads at full size.

**Stock photos:** [Unsplash](https://unsplash.com/license) and [Pexels](https://www.pexels.com/license/) both allow free use and editing on a website, with no credit required.

**Music:** three CC0 (public domain) ambient tracks by HoliznaCC0 are included, about 63 minutes in total. To add one, put the file in `public/assets/music/` and list it in `public/audio.js`. "Non-copyright" on YouTube is not a licence; use only tracks with a stated one.

Record every image and track in `CREDITS.md` with its source link and licence.

## Technical approach

Plain HTML, CSS and JavaScript. No framework, build step or packages. It can be hosted free as a static site.

| File | Job |
|---|---|
| `public/index.html`, `public/style.css` | Gallery, setup, session and arrival views |
| `public/timer.js` | Pure logic: settings + elapsed time → phase, time left, progress |
| `public/scenes.js` | One entry per scene: name, image, mover, route, effect |
| `public/art.js` | Stand-in landscapes, movers, ambient particles |
| `public/app.js` | Views, controls, saved state |
| `public/dial.js` | Rotary dials for times and volume |
| `public/audio.js` | Noise, chime, playlist, volumes |
| `public/trace.js` | Route tracing |
| `test/freya.test.js` | Checks, run with `npm test` |
| `CREDITS.md` | Sources and licences |

**Look:** follows https://getdesign.md/v0/design-md: off-white, monochrome, Geist type, thin borders, one near-black action. Only the scenes bring colour. The session screen inverts the same system.

**Run it:** `npm start`, then open http://localhost:8000.

**Live:** https://freya.nimesh.ink, also https://freya-2as.pages.dev (Cloudflare Pages project `freya`)

**Deploy:** `wrangler pages deploy public --project-name freya --branch main`. There is no build step. Pages rejects files over 25 MiB, so keep each track under that.

**Replace a stand-in picture:** save the painting as `public/assets/scenes/<id>.webp` plus a small `<id>-thumb.webp`, set `image` in `scenes.js`, then trace the route at `/?trace=<id>`.

- **Picture and route share one SVG**, so they scale and crop together. `getPointAtLength()` places the mover, and a dash offset draws the trail.
- **Time comes from the clock, not from counting ticks.** Browsers slow down hidden tabs, so counting would drift.
- **Chime timing:** Chrome exempts tabs with audible sound from this slowdown. With everything muted, a hidden tab can react up to about a minute late.
- **Saved state** (settings, volumes, current session) lives in `localStorage`.
- **Route tracing:** opening the site with `?trace` lets you click points along a picture and copy the finished route into `scenes.js`.

## Build order

1. **Timer logic and its tests.**
2. **One complete scene (Summit)** with a placeholder image: route, trail, breaks, light shift, arrival.
3. **Sound.**
4. **Gallery, setup, saved state, fullscreen.**
5. **Check with real art.** Put in the real Summit painting and do one full session. Fix the look here, before making 11 more.
6. **The other 11 scenes:** art, traced route. Release all 12 together.

**Your part:** generate the paintings. **My part:** all the code, routes, image conversion and credits file.

## How we'll know it works

- `node --test` passes: phase changes, rest positions, 1 round, pause, arrival at exactly 100%.
- A 1-minute focus, 1-minute break, 2-round session runs correctly from start to arrival.
- Refreshing mid-focus keeps the position. Closing for over 2 minutes returns paused.
- Ten minutes in a hidden tab, once with sound and once muted: the time is still right on return.
- The route stays on the picture at 1366×768, 1920×1080, 4K and ultrawide.
- Noise loops with no audible click, and each volume works separately.
- One real 50/10 session, used for actual work.
