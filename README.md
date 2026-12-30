# Jackson Diebold | Voice Actor Demo (ShakurWebsites)

An early-2000s DVD menu on a neon night drive. Hand-coded HTML, CSS and JS, flexbox only. Open `public/index.html` to run it.

## How it flows
1. **Preloader:** Jackson's name bounces like the old DVD screensaver. The badge and background change color on every edge. Any key, click or tap enters.
2. **Music prompt:** "Play the Music" or "Ride in Silence". It asks on the first visit, then remembers. The toggle is bottom right, and music fades out while a voice sample plays.
3. **Main menu:** no page scrolling. Mouse, touch, or arrow keys + Enter.
4. **Screens:** each option jumps to lightspeed and opens its own screen. Go back with the Main Menu button, Esc, or the browser's back button.

On phones the menu still fits one screen. Longer info screens scroll inside themselves.

## Files
- `public/index.html`, `styles.css`, `media.css`, `index.js`
- `assets/audio/sample-1.mp3` to `sample-3.mp3`: Jackson's samples
- `assets/audio/night-drive.mp3`: original music made for this demo. Swap in any track you have the rights to under the same name.
- `assets/images/`: photos and character art from his Carrd, plus a cutout of his steps photo for the menu

## Easy changes
- Track names: `Track 01`, `Track 02`, `Track 03` in `index.html`.
- Theme colors: the top of `styles.css`. Preloader colors: `palette` in `index.js`.
- Cruising speed per screen: `moods` in `index.js`.
- If you replace a voice sample, its waveform data (`PEAKS` in `index.js`) needs regenerating.

## Before going live
- The contact form opens the visitor's email app, addressed to `data-to` in `index.html`. A live site needs a form service.
- ShadowCastASMR is generic on purpose. Add characters or a video once confirmed.
- Ask Jackson for his original photo files.
- Remove the `noindex` tag.

Fonts: Saira, Exo 2 and Dela Gothic One (SIL Open Font License, included). The Dela Gothic One file only contains the characters used on this site.
