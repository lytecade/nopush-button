(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});
  if (!NPB.palette && typeof require === 'function') require('./palette.js');
  if (!NPB.font && typeof require === 'function') require('./font.js');
  if (!NPB.sprites && typeof require === 'function') require('./sprites.js');
  if (!NPB.viewport && typeof require === 'function') require('./viewport.js');
  if (!NPB.audio && typeof require === 'function') require('./audio.js');
  if (!NPB.particles && typeof require === 'function') require('./particles.js');
  if (!NPB.enemies && typeof require === 'function') require('./enemies.js');

  var PALETTE = NPB.palette.PALETTE;
  var drawText = NPB.font.drawText;
  var measureText = NPB.font.measureText;
  var drawIcon = NPB.font.drawIcon;
  var drawPanel = NPB.font.drawPanel;
  var SpriteCache = NPB.sprites.SpriteCache;
  var remapEntitiesOnResize = NPB.viewport.remapEntitiesOnResize;
  var ParticleSystem = NPB.particles.ParticleSystem;
  var WaveDirector = NPB.enemies.WaveDirector;
  var createSplitMinis = NPB.enemies.createSplitMinis;
  var updateEnemy = NPB.enemies.updateEnemy;

  var PLAYER_SUBTITLES = [
    "IT SAID DON'T PUSH!",
    'ONE JOB. JUST ONE.',
    'CURIOSITY WINS AGAIN!'
  ];

  function createSafeStorage(externalStorage) {
    var memory = Object.create(null);
    return {
      get: function (key, fallback) {
        try {
          var s = externalStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
          if (s) {
            var v = s.getItem(key);
            if (v !== null && v !== undefined) return v;
          }
        } catch (e) {
          // Fallback to memory
        }
        return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
      },
      set: function (key, val) {
        var str = String(val);
        memory[key] = str;
        try {
          var s = externalStorage || (typeof localStorage !== 'undefined' ? localStorage : null);
          if (s) s.setItem(key, str);
        } catch (e) {
          // Ignore storage errors
        }
      }
    };
  }

  function pointInRect(px, py, rect, pad) {
    var p = pad || 0;
    return (
      rect &&
      px >= rect.x - p &&
      px <= rect.x + rect.w + p &&
      py >= rect.y - p &&
      py <= rect.y + rect.h + p
    );
  }

  function formatTime(sec) {
    var total = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function Game(options) {
    var opts = options || {};
    this.vp = opts.viewport;
    this.sprites = opts.sprites || new SpriteCache();
    this.audio = opts.audio || new NPB.audio.SoundEngine(opts.storage);
    this.storage = createSafeStorage(opts.storage);
    this.particles = new ParticleSystem();
    this.waveDirector = new WaveDirector();

    this.state = 'TITLE';
    this.enemies = [];
    this.score = 0;
    this.highScore = parseInt(this.storage.get('npb_high_score', '0'), 10) || 0;
    this.isNewRecord = false;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.elapsed = 0;
    this.animTime = 0;

    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.buttonPressTimer = 0;
    this.gameOverTimer = 0;
    this.gameOverCause = null;
    this.culprit = null;
    this.subtitleIndex = 0;

    this.waveBannerText = '';
    this.waveBannerSub = '';
    this.waveBannerTimer = 0;
    this.dangerActive = false;

    this.uiRects = {};
    this._updateUiLayout();
  }

  Game.prototype._updateUiLayout = function () {
    var vp = this.vp;
    var rects = {};
    var topY = vp.safeTop + 3;
    var btnSize = 14;
    var rightX = vp.width - vp.safeRight - 4;

    rects.bgm = { x: rightX - btnSize, y: topY, w: btnSize, h: btnSize };
    rects.sfx = { x: rightX - btnSize * 2 - 3, y: topY, w: btnSize, h: btnSize };
    rects.pause = { x: rightX - btnSize * 3 - 6, y: topY, w: btnSize, h: btnSize };

    // Title START button clearly separated below the red button pedestal
    var startW = 104;
    var startH = 22;
    rects.start = {
      x: Math.round(vp.buttonX - startW / 2),
      y: Math.min(vp.height - vp.safeBottom - startH - 8, vp.buttonY + 34),
      w: startW,
      h: startH
    };

    // Pause buttons
    var pBtnW = 92;
    var pBtnH = 20;
    rects.resume = {
      x: Math.round(vp.buttonX - pBtnW / 2),
      y: Math.round(vp.buttonY - 12),
      w: pBtnW,
      h: pBtnH
    };
    rects.restart = {
      x: Math.round(vp.buttonX - pBtnW / 2),
      y: Math.round(vp.buttonY + 14),
      w: pBtnW,
      h: pBtnH
    };

    // Game Over TRY AGAIN button
    var retryW = 106;
    var retryH = 22;
    var boxH = Math.min(vp.height - vp.safeTop - vp.safeBottom - 16, 146);
    var boxY = Math.round((vp.height - boxH) / 2);
    rects.retry = {
      x: Math.round(vp.buttonX - retryW / 2),
      y: boxY + boxH - retryH - 10,
      w: retryW,
      h: retryH
    };
    rects.gameOverBox = {
      x: Math.round(vp.buttonX - Math.min(vp.width - 16, 200) / 2),
      y: boxY,
      w: Math.min(vp.width - 16, 200),
      h: boxH
    };

    this.uiRects = rects;
  };

  Game.prototype.resize = function (newVp) {
    var oldVp = this.vp;
    this.vp = newVp;
    if (oldVp && this.enemies.length) {
      remapEntitiesOnResize(this.enemies, oldVp, newVp);
    }
    this._updateUiLayout();
  };

  Game.prototype.startGame = function () {
    this.audio.unlock();
    this.audio.playUiClick();
    this.state = 'PLAYING';
    this.enemies = [];
    this.particles.clear();
    this.waveDirector.reset();
    this.score = 0;
    this.isNewRecord = false;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.elapsed = 0;
    this.shakeTimer = 0;
    this.shakeMag = 0;
    this.buttonPressTimer = 0;
    this.gameOverTimer = 0;
    this.gameOverCause = null;
    this.culprit = null;
    this.dangerActive = false;

    this.waveBannerText = 'WAVE 1';
    this.waveBannerSub = 'TAP SLIMES. AVOID THE BUTTON!';
    this.waveBannerTimer = 2.0;

    this.audio.setWaveTempo(1);
    this.audio.startBgm();
  };

  Game.prototype.togglePause = function () {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.audio.playUiClick();
      this.audio.suspend();
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.audio.resume();
      this.audio.playUiClick();
    }
  };

  Game.prototype.pauseIfPlaying = function () {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.audio.suspend();
    }
  };

  Game.prototype.triggerButtonPress = function (cause, culprit) {
    if (this.state === 'BUTTON_PRESSED' || this.state === 'GAME_OVER') return;
    this.state = 'BUTTON_PRESSED';
    this.gameOverCause = cause || 'player';
    this.culprit = culprit || null;
    this.buttonPressTimer = 0.95;
    this.gameOverTimer = 0;
    this.subtitleIndex = Math.floor(Math.random() * PLAYER_SUBTITLES.length);
    this.shakeTimer = 0.55;
    this.shakeMag = 5;
    this.audio.stopBgm();
    this.audio.playButtonPress();
    this.particles.spawnShockwave(this.vp.buttonX, this.vp.buttonY);
  };

  Game.prototype.handleTap = function (x, y) {
    this.audio.unlock();

    // 1. Always prioritize HUD utility buttons
    if (pointInRect(x, y, this.uiRects.bgm, 4)) {
      this.audio.toggleBgm();
      this.audio.playUiClick();
      return;
    }
    if (pointInRect(x, y, this.uiRects.sfx, 4)) {
      this.audio.toggleSfx();
      return;
    }
    if ((this.state === 'PLAYING' || this.state === 'PAUSED') && pointInRect(x, y, this.uiRects.pause, 4)) {
      this.togglePause();
      return;
    }

    if (this.state === 'TITLE') {
      if (pointInRect(x, y, this.uiRects.start, 4)) {
        this.startGame();
        return;
      }
      if (Math.hypot(x - this.vp.buttonX, y - this.vp.buttonY) <= this.vp.buttonDomeRadius) {
        this.triggerButtonPress('title_player', null);
      }
      return;
    }

    if (this.state === 'PAUSED') {
      if (pointInRect(x, y, this.uiRects.resume, 4)) {
        this.togglePause();
        return;
      }
      if (pointInRect(x, y, this.uiRects.restart, 4)) {
        this.startGame();
      }
      return;
    }

    if (this.state === 'GAME_OVER') {
      if (this.gameOverTimer >= 0.55 && pointInRect(x, y, this.uiRects.retry, 6)) {
        this.startGame();
      }
      return;
    }

    if (this.state !== 'PLAYING') return;

    // 2. Check active enemies FIRST (protects the button when tapping adjacent enemies)
    var bestIdx = -1;
    var bestDist = Infinity;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.dead || e.warningTimer > 0) continue;
      var d = Math.hypot(x - e.x, y - e.y);
      if (d <= e.tapRadius && d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0) {
      this._hitEnemy(bestIdx);
      return;
    }

    // 3. No enemy hit -> check the red button dome
    if (Math.hypot(x - this.vp.buttonX, y - this.vp.buttonY) <= this.vp.buttonDomeRadius) {
      this.triggerButtonPress('player', null);
      return;
    }

    // 4. Empty floor tap
    this.combo = 0;
    this.comboTimer = 0;
    this.audio.playMiss();
    this.particles.spawnRipple(x, y, PALETTE.CYAN);
  };

  Game.prototype._hitEnemy = function (index) {
    var e = this.enemies[index];
    e.hp -= 1;

    if (e.hp > 0) {
      // Multi-tap enemy (tank): crack armor & knock back away from button
      e.hitFlash = 0.14;
      var outA = Math.atan2(e.y - this.vp.buttonY, e.x - this.vp.buttonX);
      var knock = 14;
      e.x = Math.max(this.vp.playLeft + 10, Math.min(this.vp.playRight - 10, e.x + Math.cos(outA) * knock));
      e.y = Math.max(this.vp.playTop + 10, Math.min(this.vp.playBottom - 10, e.y + Math.sin(outA) * knock));
      e.baseX = e.x;
      e.baseY = e.y;
      this.audio.playArmorHit();
      this.particles.spawnExplosion(e.x, e.y, [PALETTE.GOLD, PALETTE.SILVER, PALETTE.CORAL], 7);
      this.particles.spawnPopup(e.x, e.y - 10, 'CRACK!', PALETTE.GOLD);
      this.shakeTimer = 0.08;
      this.shakeMag = 2;
      return;
    }

    // Lethal pop
    e.dead = true;
    this.kills += 1;
    this.combo = Math.min(5, this.combo + 1);
    this.comboTimer = 2.4;

    var gained = e.points * this.combo;
    this.score += gained;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewRecord = true;
      this.storage.set('npb_high_score', this.highScore);
    }

    this.particles.spawnExplosion(e.x, e.y, e.colors, e.type === 'tank' ? 20 : 14);
    this.particles.spawnDecal(e.x, e.y, e.decalColor);
    var popupText = this.combo > 1 ? '+' + gained + ' X' + this.combo : '+' + gained;
    this.particles.spawnPopup(e.x, e.y - 8, popupText, this.combo >= 3 ? PALETTE.GOLD : PALETTE.WHITE);

    this.shakeTimer = e.type === 'tank' ? 0.16 : 0.08;
    this.shakeMag = e.type === 'tank' ? 4 : 2;

    if (e.type === 'splitter') {
      this.audio.playSplit();
      var minis = createSplitMinis(e, this.vp);
      for (var m = 0; m < minis.length; m++) {
        this.enemies.push(minis[m]);
      }
      this.particles.spawnPopup(e.x, e.y - 18, 'SPLIT!', PALETTE.CYAN);
    } else {
      this.audio.playPop(this.combo);
    }

    this.enemies.splice(index, 1);
  };

  Game.prototype.update = function (rawDt) {
    var dt = Math.min(Math.max(rawDt || 0, 0), 0.05);
    this.animTime += dt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.state === 'PAUSED' || this.state === 'TITLE') {
      this.particles.update(dt);
      return;
    }

    if (this.state === 'BUTTON_PRESSED') {
      this.buttonPressTimer -= dt;
      this.particles.update(dt);
      if (this.buttonPressTimer <= 0) {
        this.state = 'GAME_OVER';
        this.gameOverTimer = 0;
      }
      return;
    }

    if (this.state === 'GAME_OVER') {
      this.gameOverTimer += dt;
      this.particles.update(dt);
      return;
    }

    // PLAYING
    this.elapsed += dt;
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    var dirRes = this.waveDirector.update(dt, this.vp, this.enemies);
    if (dirRes.spawned.length) {
      for (var s = 0; s < dirRes.spawned.length; s++) {
        this.enemies.push(dirRes.spawned[s]);
      }
    }
    if (dirRes.waveChanged) {
      this.waveBannerText = 'WAVE ' + dirRes.wave;
      this.waveBannerSub = dirRes.newType ? 'NEW: ' + dirRes.newType + '!' : 'SPEED UP!';
      this.waveBannerTimer = 2.0;
      this.audio.setWaveTempo(dirRes.wave);
      this.audio.playWaveUp();
    }

    var nearestDist = Infinity;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.dead) continue;
      updateEnemy(e, dt, this.vp, this.particles);
      if (e.warningTimer > 0) continue;
      var dist = Math.hypot(e.x - this.vp.buttonX, e.y - this.vp.buttonY);
      if (dist < nearestDist) nearestDist = dist;
      if (dist <= this.vp.buttonDomeRadius + e.contactRadius) {
        this.triggerButtonPress('enemy', e);
        return;
      }
    }

    this.dangerActive = nearestDist < this.vp.buttonDangerRadius;
    if (this.dangerActive) {
      this.audio.playWarning();
    }

    this.particles.update(dt);
  };

  Game.prototype.render = function (ctx) {
    var vp = this.vp;
    if (ctx.imageSmoothingEnabled !== undefined) {
      ctx.imageSmoothingEnabled = false;
    }

    var sx = 0;
    var sy = 0;
    if (this.shakeTimer > 0) {
      sx = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
      sy = Math.round((Math.random() - 0.5) * 2 * this.shakeMag);
    }

    ctx.save();
    ctx.translate(sx, sy);

    // 1. Lab Floor
    var floor = this.sprites.getFloor(vp);
    if (floor) {
      ctx.drawImage(floor, 0, 0);
    } else {
      ctx.fillStyle = PALETTE.CHARCOAL;
      ctx.fillRect(0, 0, vp.width, vp.height);
    }

    // Animated pulsing energy nodes along the conduits toward the button
    this._renderConduitPulses(ctx);

    // 2. Temporary floor decals
    this.particles.renderDecals(ctx);

    // 3. Proximity danger ring
    if (this.dangerActive && this.state === 'PLAYING') {
      var blink = Math.floor(this.animTime * 10) % 2 === 0;
      ctx.fillStyle = blink ? PALETTE.CRIMSON : PALETTE.CORAL;
      var ringR = this.vp.buttonDangerRadius - 12;
      for (var d = 0; d < 24; d++) {
        var a = (Math.PI * 2 * d) / 24 + this.animTime * 0.8;
        ctx.fillRect(
          Math.round(vp.buttonX + Math.cos(a) * ringR),
          Math.round(vp.buttonY + Math.sin(a) * ringR),
          2,
          2
        );
      }
    }

    // 4. Center Red Button Console
    var isPressed = this.state === 'BUTTON_PRESSED' || this.state === 'GAME_OVER';
    this.sprites.drawSprite(ctx, 'button_pedestal', 0, vp.buttonX, vp.buttonY, false);
    this.sprites.drawSprite(
      ctx,
      isPressed ? 'button_dome_down' : 'button_dome_up',
      0,
      vp.buttonX,
      vp.buttonY,
      false
    );

    // 4 corner warning LEDs on the pedestal
    var ledColor = isPressed
      ? PALETTE.CRIMSON
      : this.dangerActive
        ? (Math.floor(this.animTime * 12) % 2 === 0 ? PALETTE.CRIMSON : PALETTE.GOLD)
        : (Math.floor(this.animTime * 2) % 2 === 0 ? PALETTE.EMERALD : PALETTE.TEAL);
    var ledOff = 18;
    ctx.fillStyle = ledColor;
    ctx.fillRect(vp.buttonX - ledOff - 1, vp.buttonY - ledOff - 1, 2, 2);
    ctx.fillRect(vp.buttonX + ledOff - 1, vp.buttonY - ledOff - 1, 2, 2);
    ctx.fillRect(vp.buttonX - ledOff - 1, vp.buttonY + ledOff - 1, 2, 2);
    ctx.fillRect(vp.buttonX + ledOff - 1, vp.buttonY + ledOff - 1, 2, 2);

    // Floor label below pedestal
    drawText(ctx, "DON'T PUSH", vp.buttonX, vp.buttonY + 26, {
      scale: 1,
      color: isPressed ? PALETTE.CRIMSON : PALETTE.GOLD,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });

    // 5. Enemies & edge warnings
    for (var i = 0; i < this.enemies.length; i++) {
      this._renderEnemy(ctx, this.enemies[i]);
    }

    // 6. Particles, popups, shockwaves
    this.particles.renderForeground(ctx);

    ctx.restore();

    // 7. HUD (no shake)
    this._renderHud(ctx);

    // 8. Wave announcement banner
    if (this.state === 'PLAYING' && this.waveBannerTimer > 0) {
      var bannerY = vp.playTop + 8;
      drawText(ctx, this.waveBannerText, vp.buttonX, bannerY, {
        scale: 2,
        color: PALETTE.GOLD,
        shadowColor: PALETTE.VOID,
        align: 'center'
      });
      if (this.waveBannerSub) {
        drawText(ctx, this.waveBannerSub, vp.buttonX, bannerY + 17, {
          scale: 1,
          color: PALETTE.CYAN,
          shadowColor: PALETTE.VOID,
          align: 'center'
        });
      }
    }

    // 9. State overlays
    if (this.state === 'TITLE') this._renderTitleOverlay(ctx);
    else if (this.state === 'PAUSED') this._renderPauseOverlay(ctx);
    else if (this.state === 'GAME_OVER') this._renderGameOverOverlay(ctx);
  };

  Game.prototype._renderConduitPulses = function (ctx) {
    var vp = this.vp;
    var speed = 36;
    var offset = (this.animTime * speed) % 24;
    ctx.fillStyle = this.dangerActive ? PALETTE.CORAL : PALETTE.CYAN;

    for (var x = offset; x < vp.buttonX - 24; x += 24) {
      ctx.fillRect(Math.round(x), vp.buttonY - 1, 3, 2);
      ctx.fillRect(Math.round(vp.width - x), vp.buttonY - 1, 3, 2);
    }
    for (var y = offset; y < vp.buttonY - 24; y += 24) {
      ctx.fillRect(vp.buttonX - 1, Math.round(y), 2, 3);
      ctx.fillRect(vp.buttonX - 1, Math.round(vp.height - y), 2, 3);
    }
  };

  Game.prototype._renderEnemy = function (ctx, e) {
    if (e.warningTimer > 0) {
      // Flashing border indicator <!> for fast dart aliens
      var blink = Math.floor(this.animTime * 16) % 2 === 0;
      var wx = Math.max(this.vp.playLeft + 10, Math.min(this.vp.playRight - 10, e.x));
      var wy = Math.max(this.vp.playTop + 10, Math.min(this.vp.playBottom - 10, e.y));
      drawText(ctx, '<!>', Math.round(wx), Math.round(wy - 4), {
        scale: 1,
        color: blink ? PALETTE.GOLD : PALETTE.CRIMSON,
        shadowColor: PALETTE.VOID,
        align: 'center'
      });
      return;
    }

    var bounce =
      e.type === 'slime' || e.type === 'mini'
        ? Math.round(Math.abs(Math.sin(e.animTime * 7)) * 2)
        : 0;
    var frame = Math.floor(e.animTime * 4) % 2;
    var spriteKey = e.type === 'tank' && e.hp < e.maxHp ? 'tank_cracked' : e.sprite;

    // Ground drop shadow
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = PALETTE.VOID;
    ctx.fillRect(Math.round(e.x - 6), Math.round(e.y + 5), 12, 3);
    ctx.globalAlpha = 1;

    this.sprites.drawSprite(ctx, spriteKey, frame, e.x, e.y - bounce, e.hitFlash > 0);
  };

  Game.prototype._renderHud = function (ctx) {
    var vp = this.vp;
    // Header background bar
    ctx.fillStyle = PALETTE.VOID;
    ctx.fillRect(0, 0, vp.width, vp.safeTop + vp.hudHeight);
    ctx.fillStyle = PALETTE.SLATE;
    ctx.fillRect(0, vp.safeTop + vp.hudHeight - 1, vp.width, 1);

    var lx = vp.safeLeft + 4;
    var ty = vp.safeTop + 4;

    if (vp.isNarrow) {
      drawText(ctx, 'SCORE ' + this.score, lx, ty + 1, { scale: 1, color: PALETTE.WHITE });
      var row2Y = vp.safeTop + 19;
      drawText(ctx, 'W' + this.waveDirector.wave, lx, row2Y, { scale: 1, color: PALETTE.GOLD });
      drawText(ctx, formatTime(this.elapsed), lx + 26, row2Y, { scale: 1, color: PALETTE.SILVER });
      if (this.combo > 1) {
        drawText(ctx, 'X' + this.combo, lx + 64, row2Y, { scale: 1, color: PALETTE.CYAN });
      }
      drawText(ctx, 'HI ' + this.highScore, vp.width - vp.safeRight - 4, row2Y, {
        scale: 1,
        color: PALETTE.GOLD,
        align: 'right'
      });
    } else {
      drawText(ctx, 'SCORE ' + this.score, lx, ty + 3, { scale: 1, color: PALETTE.WHITE });
      if (this.combo > 1) {
        drawText(ctx, 'X' + this.combo, lx + 74, ty + 3, { scale: 1, color: PALETTE.CYAN });
      }
      drawText(ctx, 'W' + this.waveDirector.wave, Math.round(vp.width * 0.44), ty + 3, {
        scale: 1,
        color: PALETTE.GOLD,
        align: 'center'
      });
      drawText(ctx, formatTime(this.elapsed), Math.round(vp.width * 0.56), ty + 3, {
        scale: 1,
        color: PALETTE.SILVER,
        align: 'center'
      });
      drawText(ctx, 'HI ' + this.highScore, Math.round(vp.width * 0.7), ty + 3, {
        scale: 1,
        color: PALETTE.GOLD,
        align: 'center'
      });
    }

    // Utility icon buttons
    this._drawIconBtn(ctx, this.uiRects.bgm, this.audio.bgmEnabled ? 'bgmOn' : 'bgmOff', this.audio.bgmEnabled ? PALETTE.CYAN : PALETTE.SLATE);
    this._drawIconBtn(ctx, this.uiRects.sfx, this.audio.sfxEnabled ? 'sfxOn' : 'sfxOff', this.audio.sfxEnabled ? PALETTE.LIME : PALETTE.SLATE);
    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      this._drawIconBtn(ctx, this.uiRects.pause, this.state === 'PAUSED' ? 'play' : 'pause', PALETTE.GOLD);
    }
  };

  Game.prototype._drawIconBtn = function (ctx, rect, iconName, color) {
    drawPanel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: PALETTE.CHARCOAL,
      border: PALETTE.VOID,
      highlight: PALETTE.SILVER,
      shadow: PALETTE.NAVY
    });
    drawIcon(ctx, iconName, rect.x + 3, rect.y + 3, 1, color, PALETTE.VOID);
  };

  Game.prototype._drawActionButton = function (ctx, rect, label, fillColor, textColor) {
    drawPanel(ctx, rect.x, rect.y, rect.w, rect.h, {
      fill: fillColor,
      border: PALETTE.VOID,
      highlight: PALETTE.WHITE,
      shadow: PALETTE.VOID
    });
    var ty = Math.round(rect.y + (rect.h - 7) / 2);
    drawText(ctx, label, rect.x + rect.w / 2, ty, {
      scale: 1,
      color: textColor || PALETTE.VOID,
      shadowColor: fillColor === PALETTE.VOID ? PALETTE.VOID : PALETTE.NAVY,
      align: 'center'
    });
  };

  Game.prototype._renderTitleOverlay = function (ctx) {
    var vp = this.vp;
    var titleY = Math.max(vp.playTop + 8, vp.buttonY - 58);
    var scale = vp.width >= 260 ? 2 : 1;
    var titleText = "DON'T PUSH";
    var subText = 'THE BUTTON';
    if (measureText(titleText, scale).width > vp.width - 12) scale = 1;

    drawText(ctx, titleText, vp.buttonX, titleY, {
      scale: scale,
      color: PALETTE.GOLD,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });
    drawText(ctx, subText, vp.buttonX, titleY + (scale === 2 ? 17 : 10), {
      scale: scale,
      color: PALETTE.CORAL,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });

    this._drawActionButton(ctx, this.uiRects.start, 'START GAME', PALETTE.EMERALD, PALETTE.WHITE);
    drawText(ctx, 'TAP MONSTERS. NOT THE BUTTON.', vp.buttonX, this.uiRects.start.y + this.uiRects.start.h + 8, {
      scale: 1,
      color: PALETTE.SILVER,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });
  };

  Game.prototype._renderPauseOverlay = function (ctx) {
    var vp = this.vp;
    ctx.globalAlpha = 0.65;
    ctx.fillStyle = PALETTE.VOID;
    ctx.fillRect(0, 0, vp.width, vp.height);
    ctx.globalAlpha = 1;

    var bw = 128;
    var bh = 86;
    var bx = Math.round(vp.buttonX - bw / 2);
    var by = Math.round(vp.buttonY - bh / 2);
    drawPanel(ctx, bx, by, bw, bh);

    drawText(ctx, 'PAUSED', vp.buttonX, by + 10, {
      scale: 2,
      color: PALETTE.GOLD,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });
    this._drawActionButton(ctx, this.uiRects.resume, 'RESUME', PALETTE.EMERALD, PALETTE.WHITE);
    this._drawActionButton(ctx, this.uiRects.restart, 'RESTART', PALETTE.SLATE, PALETTE.WHITE);
  };

  Game.prototype._renderGameOverOverlay = function (ctx) {
    var vp = this.vp;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = PALETTE.VOID;
    ctx.fillRect(0, 0, vp.width, vp.height);
    ctx.globalAlpha = 1;

    var box = this.uiRects.gameOverBox;
    drawPanel(ctx, box.x, box.y, box.w, box.h, {
      fill: PALETTE.CHARCOAL,
      border: PALETTE.CRIMSON,
      highlight: PALETTE.CORAL,
      shadow: PALETTE.PLUM
    });

    var heading = 'GAME OVER';
    var causeLine = 'YOU PUSHED THE BUTTON!';
    var subLine = PLAYER_SUBTITLES[this.subtitleIndex];

    if (this.gameOverCause === 'title_player') {
      causeLine = 'RULE #1 VIOLATED!';
      subLine = "YOU COULDN'T EVEN WAIT!";
    } else if (this.gameOverCause === 'enemy') {
      var who = this.culprit && this.culprit.isAlien ? 'AN ALIEN' : 'A SLIME';
      causeLine = who + ' PUSHED IT!';
      subLine = 'PROTECT THE BUTTON!';
    }

    drawText(ctx, heading, vp.buttonX, box.y + 10, {
      scale: 2,
      color: PALETTE.CRIMSON,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });
    drawText(ctx, causeLine, vp.buttonX, box.y + 30, {
      scale: 1,
      color: PALETTE.GOLD,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });
    drawText(ctx, subLine, vp.buttonX, box.y + 41, {
      scale: 1,
      color: PALETTE.SILVER,
      shadowColor: PALETTE.VOID,
      align: 'center'
    });

    var statY = box.y + 58;
    drawText(ctx, 'SCORE: ' + this.score, vp.buttonX, statY, {
      scale: 1,
      color: PALETTE.WHITE,
      align: 'center'
    });
    drawText(ctx, 'BEST: ' + this.highScore + (this.isNewRecord ? ' *NEW*' : ''), vp.buttonX, statY + 11, {
      scale: 1,
      color: this.isNewRecord ? PALETTE.LIME : PALETTE.GOLD,
      align: 'center'
    });
    drawText(
      ctx,
      'WAVE ' + this.waveDirector.wave + '  POP ' + this.kills + '  ' + formatTime(this.elapsed),
      vp.buttonX,
      statY + 23,
      {
        scale: 1,
        color: PALETTE.CYAN,
        align: 'center'
      }
    );

    var ready = this.gameOverTimer >= 0.55;
    this._drawActionButton(
      ctx,
      this.uiRects.retry,
      ready ? 'TRY AGAIN' : 'WAIT...',
      ready ? PALETTE.EMERALD : PALETTE.SLATE,
      PALETTE.WHITE
    );
  };

  var api = {
    Game: Game,
    formatTime: formatTime
  };

  NPB.game = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
