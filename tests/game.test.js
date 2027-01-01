'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const paletteMod = require('../js/palette.js');
const spritesMod = require('../js/sprites.js');
const viewportMod = require('../js/viewport.js');
const enemiesMod = require('../js/enemies.js');
const gameMod = require('../js/game.js');

function makeMockCtx() {
  return {
    fillStyle: '',
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    save() {},
    restore() {},
    translate() {},
    fillRect() {},
    drawImage() {}
  };
}

function makeMockAudio() {
  return {
    sfxEnabled: true,
    bgmEnabled: true,
    unlock() {},
    suspend() {},
    resume() {},
    toggleSfx() { this.sfxEnabled = !this.sfxEnabled; },
    toggleBgm() { this.bgmEnabled = !this.bgmEnabled; },
    setWaveTempo() {},
    startBgm() {},
    stopBgm() {},
    playPop() {},
    playArmorHit() {},
    playSplit() {},
    playMiss() {},
    playWarning() {},
    playWaveUp() {},
    playUiClick() {},
    playButtonPress() {}
  };
}

function makeMemoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); }
  };
}

test('strict Sweetie 16 palette compliance across CSS and JS', () => {
  const jsFiles = fs.readdirSync(path.join(ROOT, 'js'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => path.join(ROOT, 'js', f));
  const files = [path.join(ROOT, 'style.css'), ...jsFiles];

  const hexRegex = /#[0-9a-fA-F]{3,8}\b/g;
  const rgbRegex = /\brgba?\s*\(/gi;

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const hexes = content.match(hexRegex) || [];
    for (const hex of hexes) {
      assert.ok(
        paletteMod.isSweetie16(hex),
        `Non-Sweetie-16 hex color ${hex} found in ${path.relative(ROOT, file)}`
      );
    }
    const rgbs = content.match(rgbRegex) || [];
    assert.equal(
      rgbs.length,
      0,
      `Forbidden rgb/rgba literal found in ${path.relative(ROOT, file)}`
    );
  }
});

test('zero external dependencies in index.html, style.css, and js/*.js', () => {
  const jsFiles = fs.readdirSync(path.join(ROOT, 'js'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => path.join(ROOT, 'js', f));
  const files = [
    path.join(ROOT, 'index.html'),
    path.join(ROOT, 'style.css'),
    ...jsFiles
  ];

  const forbidden = /(https?:\/\/|\/\/cdn|@import\b|<link[^>]+href=["']https?:)/gi;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const matches = content.match(forbidden) || [];
    assert.equal(
      matches.length,
      0,
      `External dependency reference ${matches.join(', ')} found in ${path.relative(ROOT, file)}`
    );
  }
});

test('sprite matrices have uniform widths and valid palette characters', () => {
  const matrices = spritesMod.SPRITE_MATRICES;
  const validChars = /^[.0-9a-f]+$/;
  const keys = Object.keys(matrices);
  assert.ok(keys.length >= 9, 'Expected at least 9 sprite matrix sets');

  for (const key of keys) {
    const frames = matrices[key];
    assert.ok(Array.isArray(frames) && frames.length >= 1, `Sprite ${key} must have frames`);
    for (let f = 0; f < frames.length; f++) {
      const rows = frames[f];
      assert.ok(rows.length > 0, `Sprite ${key}[${f}] must be non-empty`);
      const expectedW = rows[0].length;
      for (let r = 0; r < rows.length; r++) {
        assert.equal(
          rows[r].length,
          expectedW,
          `Sprite ${key}[${f}] row ${r} has width ${rows[r].length}, expected ${expectedW}`
        );
        assert.ok(
          validChars.test(rows[r]),
          `Sprite ${key}[${f}] row ${r} contains invalid char: ${rows[r]}`
        );
      }
    }
  }
});

test('viewport scaling and 90-degree rotation safety', () => {
  const sizes = [
    [375, 667],
    [667, 375],
    [393, 852],
    [768, 1024],
    [1920, 1080],
    [2560, 1080]
  ];
  for (const [w, h] of sizes) {
    const vp = viewportMod.computeViewport(w, h);
    assert.ok(vp.width >= 190 && vp.height >= 190, `Viewport too small for ${w}x${h}`);
    assert.ok(vp.buttonX > vp.playLeft && vp.buttonX < vp.playRight);
    assert.ok(vp.buttonY > vp.playTop && vp.buttonY < vp.playBottom);
  }

  // Rotate portrait -> landscape -> portrait with an enemy very close to the button
  const port = viewportMod.computeViewport(375, 667);
  const land = viewportMod.computeViewport(667, 375);
  const e = enemiesMod.createEnemy('slime', port.buttonX + 35, port.buttonY + 10, port, 1);

  viewportMod.remapEntitiesOnResize([e], port, land);
  const distLand = Math.hypot(e.x - land.buttonX, e.y - land.buttonY);
  assert.ok(
    distLand > land.buttonDomeRadius + e.contactRadius,
    `Enemy remapped too close after rotation to landscape: ${distLand}`
  );

  viewportMod.remapEntitiesOnResize([e], land, port);
  const distPort = Math.hypot(e.x - port.buttonX, e.y - port.buttonY);
  assert.ok(
    distPort > port.buttonDomeRadius + e.contactRadius,
    `Enemy remapped too close after rotation to portrait: ${distPort}`
  );
});

test('hit priority: enemy near button saves the button; bare button press ends game', () => {
  const vp = viewportMod.computeViewport(375, 667);
  const game = new gameMod.Game({
    viewport: vp,
    audio: makeMockAudio(),
    storage: makeMemoryStorage()
  });

  // Title easter egg: tapping red button on TITLE triggers title_player
  game.handleTap(vp.buttonX, vp.buttonY);
  assert.equal(game.state, 'BUTTON_PRESSED');
  assert.equal(game.gameOverCause, 'title_player');

  // Start playing and place a slime right next to the button rim
  game.startGame();
  assert.equal(game.state, 'PLAYING');
  const slime = enemiesMod.createEnemy('slime', vp.buttonX + 14, vp.buttonY, vp, 1);
  game.enemies.push(slime);

  // Tapping the overlapping edge must hit the slime, NOT the button
  game.handleTap(vp.buttonX + 10, vp.buttonY);
  assert.equal(game.state, 'PLAYING');
  assert.equal(game.kills, 1);
  assert.equal(game.enemies.length, 0);

  // Tapping uncovered button triggers player Game Over
  game.handleTap(vp.buttonX, vp.buttonY);
  assert.equal(game.state, 'BUTTON_PRESSED');
  assert.equal(game.gameOverCause, 'player');
});

test('enemy collision, splitter outward spawn, tank knockback, combo, and wave unlocks', () => {
  const vp = viewportMod.computeViewport(667, 375);
  const storage = makeMemoryStorage();
  const game = new gameMod.Game({
    viewport: vp,
    audio: makeMockAudio(),
    storage
  });
  game.startGame();

  // Splitter spawns 2 minis strictly farther from button
  const sp = enemiesMod.createEnemy('splitter', vp.buttonX + 40, vp.buttonY, vp, 4);
  const parentDist = Math.hypot(sp.x - vp.buttonX, sp.y - vp.buttonY);
  game.enemies.push(sp);
  game.handleTap(sp.x, sp.y);
  assert.equal(game.enemies.length, 2);
  for (const m of game.enemies) {
    assert.equal(m.type, 'mini');
    const md = Math.hypot(m.x - vp.buttonX, m.y - vp.buttonY);
    assert.ok(md > parentDist, `Mini slime (${md}) must spawn farther than parent (${parentDist})`);
  }
  game.enemies.length = 0;

  // Tank takes 2 taps with outward knockback on tap 1
  const tank = enemiesMod.createEnemy('tank', vp.buttonX + 50, vp.buttonY, vp, 5);
  const tankStartDist = Math.hypot(tank.x - vp.buttonX, tank.y - vp.buttonY);
  game.enemies.push(tank);
  game.handleTap(tank.x, tank.y);
  assert.equal(game.enemies.length, 1);
  assert.equal(tank.hp, 1);
  assert.ok(Math.hypot(tank.x - vp.buttonX, tank.y - vp.buttonY) > tankStartDist);
  game.handleTap(tank.x, tank.y);
  assert.equal(game.enemies.length, 0);
  assert.ok(game.combo >= 2);
  assert.ok(game.score > 0);
  assert.equal(storage.getItem('npb_high_score'), String(game.score));

  // Empty tap resets combo
  game.handleTap(vp.playLeft + 10, vp.playTop + 10);
  assert.equal(game.combo, 0);

  // Wave director unlocks all 5 archetypes across waves 1-5
  assert.deepEqual(enemiesMod.getUnlockedTypes(1), ['slime']);
  assert.deepEqual(enemiesMod.getUnlockedTypes(2), ['slime', 'dart']);
  assert.deepEqual(enemiesMod.getUnlockedTypes(3), ['slime', 'dart', 'ufo']);
  assert.deepEqual(enemiesMod.getUnlockedTypes(4), ['slime', 'dart', 'ufo', 'splitter']);
  assert.deepEqual(enemiesMod.getUnlockedTypes(5), ['slime', 'dart', 'ufo', 'splitter', 'tank']);

  // Enemy reaching the button dome triggers enemy-caused Game Over
  const killer = enemiesMod.createEnemy('slime', vp.buttonX + 10, vp.buttonY, vp, 1);
  game.enemies.push(killer);
  game.update(0.016);
  assert.equal(game.state, 'BUTTON_PRESSED');
  assert.equal(game.gameOverCause, 'enemy');
});

test('headless state machine and render smoke test across portrait and landscape', () => {
  const ctx = makeMockCtx();
  for (const [w, h] of [[375, 667], [667, 375]]) {
    const vp = viewportMod.computeViewport(w, h);
    const game = new gameMod.Game({
      viewport: vp,
      audio: makeMockAudio(),
      storage: makeMemoryStorage()
    });

    game.render(ctx);
    game.startGame();
    assert.equal(game.state, 'PLAYING');

    for (let i = 0; i < 20; i++) {
      game.update(0.03);
      game.render(ctx);
    }

    game.togglePause();
    assert.equal(game.state, 'PAUSED');
    game.render(ctx);
    game.togglePause();
    assert.equal(game.state, 'PLAYING');

    game.triggerButtonPress('player', null);
    for (let i = 0; i < 30; i++) {
      game.update(0.04);
      game.render(ctx);
    }
    assert.equal(game.state, 'GAME_OVER');
    game.render(ctx);

    game.startGame();
    assert.equal(game.state, 'PLAYING');
    game.render(ctx);
  }
});
