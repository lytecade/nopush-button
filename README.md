# Don't Push the Button

A classic SNES-style pixel-art HTML5 arcade game with **zero external dependencies**. Neon-colored slime monsters and aliens close in from every edge of a control room—tap them to make them explode, and **do not push the red button** (or let anything else push it).

## Features
- **Zero external dependencies** — no external graphics, fonts, audio files, or libraries.
- **Strict Sweetie 16 palette** — all colors come exclusively from the [Sweetie 16 palette on Lospec](https://lospec.com/palette-list/sweetie-16).
- **Custom 5×7 pixel bitmap font & 8×8 HUD icons**.
- **Responsive across mobile, tablet, desktop, and live rotations** — crisp pixelated logical canvas with safe-area support and fair polar-angle enemy remapping on orientation change.
- **Procedural Web Audio API retro SFX & toggleable chiptune BGM**.
- **5 escalating enemy archetypes**:
  1. **Neon Slime** (Wave 1) — bouncing lime blob.
  2. **Cyber Dart Alien** (Wave 2) — fast rusher preceded by a flashing `<!>` edge warning.
  3. **Plasma UFO** (Wave 3) — weaving saucer with blinking rim lights.
  4. **Mega Split-Slime** (Wave 4) — splits into 2 fast mini-slimes pushed outward away from the button.
  5. **Heavy Armored Alien** (Wave 5+) — multi-tap mecha-alien with cracked core sprite and knockback.

## How to Play
- Open `index.html` directly in any modern browser, or serve locally:
  ```bash
  python3 -m http.server 8080
  ```
- **Tap / Click** enemies to explode them and build your `x1`–`x5` combo multiplier.
- **Avoid** tapping the red button dome in the center.
- **Keyboard shortcuts**: `Space`/`Enter` (Start / Retry), `P`/`Esc` (Pause), `M` (Toggle audio).

## Running Tests
Requires Node.js (zero npm packages needed):
```bash
for f in js/*.js; do node --check "$f"; done && node --test tests/game.test.js
```
