(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});
  if (!NPB.palette && typeof require === 'function') require('./palette.js');
  if (!NPB.viewport && typeof require === 'function') require('./viewport.js');

  var PALETTE = NPB.palette.PALETTE;
  var rayDistanceToEdge = NPB.viewport.rayDistanceToEdge;

  var ENEMY_TYPES = {
    slime: {
      hp: 1,
      speed: 34,
      points: 100,
      tapRadius: 15,
      contactRadius: 7,
      sprite: 'slime',
      colors: [PALETTE.LIME, PALETTE.EMERALD, PALETTE.WHITE],
      decalColor: PALETTE.EMERALD,
      label: 'SLIME',
      isAlien: false
    },
    dart: {
      hp: 1,
      speed: 66,
      points: 160,
      tapRadius: 15,
      contactRadius: 7,
      warnTime: 0.45,
      sprite: 'dart',
      colors: [PALETTE.CORAL, PALETTE.GOLD, PALETTE.CYAN],
      decalColor: PALETTE.CORAL,
      label: 'DART',
      isAlien: true
    },
    ufo: {
      hp: 1,
      speed: 44,
      points: 200,
      tapRadius: 16,
      contactRadius: 8,
      weaveAmp: 18,
      weaveFreq: 4.5,
      sprite: 'ufo',
      colors: [PALETTE.CYAN, PALETTE.AZURE, PALETTE.GOLD],
      decalColor: PALETTE.AZURE,
      label: 'UFO',
      isAlien: true
    },
    splitter: {
      hp: 1,
      speed: 27,
      points: 150,
      tapRadius: 18,
      contactRadius: 10,
      sprite: 'splitter',
      colors: [PALETTE.PLUM, PALETTE.CRIMSON, PALETTE.CYAN],
      decalColor: PALETTE.PLUM,
      label: 'SPLIT-SLIME',
      isAlien: false
    },
    mini: {
      hp: 1,
      speed: 52,
      points: 75,
      tapRadius: 14,
      contactRadius: 6,
      sprite: 'mini',
      colors: [PALETTE.LIME, PALETTE.CYAN, PALETTE.EMERALD],
      decalColor: PALETTE.LIME,
      label: 'MINI',
      isAlien: false
    },
    tank: {
      hp: 2,
      speed: 24,
      points: 300,
      tapRadius: 18,
      contactRadius: 10,
      sprite: 'tank',
      colors: [PALETTE.COBALT, PALETTE.AZURE, PALETTE.SILVER, PALETTE.CORAL],
      decalColor: PALETTE.COBALT,
      label: 'HEAVY ALIEN',
      isAlien: true
    }
  };

  var nextEnemyId = 1;

  function createEnemy(type, x, y, vp, wave) {
    var cfg = ENEMY_TYPES[type] || ENEMY_TYPES.slime;
    var w = wave || 1;
    var speedMult = Math.min(1.42, 1 + (w - 1) * 0.055);
    var hp = type === 'tank' && w >= 8 ? 3 : cfg.hp;
    var dirAngle = Math.atan2(vp.buttonY - y, vp.buttonX - x);

    return {
      id: nextEnemyId++,
      type: type,
      x: x,
      y: y,
      baseX: x,
      baseY: y,
      hp: hp,
      maxHp: hp,
      speed: cfg.speed * speedMult,
      points: cfg.points,
      tapRadius: cfg.tapRadius,
      contactRadius: cfg.contactRadius,
      sprite: cfg.sprite,
      colors: cfg.colors,
      decalColor: cfg.decalColor,
      isAlien: cfg.isAlien,
      dirAngle: dirAngle,
      animTime: Math.random() * 10,
      hitFlash: 0,
      warningTimer: cfg.warnTime || 0,
      scatterTimer: 0,
      scatterVx: 0,
      scatterVy: 0,
      weavePhase: Math.random() * Math.PI * 2,
      dead: false
    };
  }

  function spawnEdgeEnemy(type, vp, wave, rng, existingEnemies) {
    var rand = rng || Math.random;
    var bestAngle = rand() * Math.PI * 2;
    var bestScore = -1;
    var list = existingEnemies || [];

    // Sample candidate angles and pick one spaced away from nearby active enemies
    for (var attempt = 0; attempt < 6; attempt++) {
      var cand = rand() * Math.PI * 2;
      var edge = rayDistanceToEdge(vp.buttonX, vp.buttonY, cand, vp);
      var cx = vp.buttonX + Math.cos(cand) * (edge + 12);
      var cy = vp.buttonY + Math.sin(cand) * (edge + 12);
      var minD = 999;
      for (var i = 0; i < list.length; i++) {
        var d = Math.hypot(cx - list[i].x, cy - list[i].y);
        if (d < minD) minD = d;
      }
      if (minD > bestScore) {
        bestScore = minD;
        bestAngle = cand;
      }
    }

    var edgeDist = rayDistanceToEdge(vp.buttonX, vp.buttonY, bestAngle, vp);
    var spawnDist = edgeDist + 12;
    var sx = vp.buttonX + Math.cos(bestAngle) * spawnDist;
    var sy = vp.buttonY + Math.sin(bestAngle) * spawnDist;
    return createEnemy(type, sx, sy, vp, wave);
  }

  function createSplitMinis(parent, vp) {
    var outAngle = Math.atan2(parent.y - vp.buttonY, parent.x - vp.buttonX);
    var offsets = [-0.65, 0.65];
    var result = [];
    for (var i = 0; i < offsets.length; i++) {
      var a = outAngle + offsets[i];
      var nx = parent.x + Math.cos(a) * 16;
      var ny = parent.y + Math.sin(a) * 16;
      // Clamp cleanly inside playable area
      nx = Math.max(vp.playLeft + 10, Math.min(vp.playRight - 10, nx));
      ny = Math.max(vp.playTop + 10, Math.min(vp.playBottom - 10, ny));
      var mini = createEnemy('mini', nx, ny, vp, 1);
      mini.scatterTimer = 0.24;
      mini.scatterVx = Math.cos(a) * 44;
      mini.scatterVy = Math.sin(a) * 44;
      result.push(mini);
    }
    return result;
  }

  function updateEnemy(e, dt, vp, particles) {
    if (!e || e.dead) return;
    e.animTime += dt;
    if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

    if (e.warningTimer > 0) {
      e.warningTimer = Math.max(0, e.warningTimer - dt);
      return;
    }

    if (e.scatterTimer > 0) {
      e.scatterTimer = Math.max(0, e.scatterTimer - dt);
      e.x += e.scatterVx * dt;
      e.y += e.scatterVy * dt;
      e.x = Math.max(vp.playLeft + 8, Math.min(vp.playRight - 8, e.x));
      e.y = Math.max(vp.playTop + 8, Math.min(vp.playBottom - 8, e.y));
      e.baseX = e.x;
      e.baseY = e.y;
      return;
    }

    var toX = vp.buttonX - e.baseX;
    var toY = vp.buttonY - e.baseY;
    var dist = Math.hypot(toX, toY);
    if (dist > 0.001) {
      var step = e.speed * dt;
      e.baseX += (toX / dist) * step;
      e.baseY += (toY / dist) * step;
      e.dirAngle = Math.atan2(toY, toX);
    }

    if (e.type === 'ufo') {
      var cfg = ENEMY_TYPES.ufo;
      var damp = Math.min(1, Math.max(0, (dist - 24) / 48));
      var perpX = -Math.sin(e.dirAngle);
      var perpY = Math.cos(e.dirAngle);
      var offset = Math.sin(e.animTime * cfg.weaveFreq + e.weavePhase) * cfg.weaveAmp * damp;
      e.x = e.baseX + perpX * offset;
      e.y = e.baseY + perpY * offset;
    } else {
      e.x = e.baseX;
      e.y = e.baseY;
    }

    if (e.type === 'dart' && particles && Math.random() < dt * 18) {
      particles.spawnSpark(
        e.x - Math.cos(e.dirAngle) * 7,
        e.y - Math.sin(e.dirAngle) * 7,
        Math.random() < 0.5 ? PALETTE.CYAN : PALETTE.GOLD
      );
    }
  }

  function getUnlockedTypes(wave) {
    var types = ['slime'];
    if (wave >= 2) types.push('dart');
    if (wave >= 3) types.push('ufo');
    if (wave >= 4) types.push('splitter');
    if (wave >= 5) types.push('tank');
    return types;
  }

  function WaveDirector() {
    this.WAVE_DURATION = 16;
    this.reset();
  }

  WaveDirector.prototype.reset = function () {
    this.wave = 1;
    this.waveTimer = 0;
    this.spawnTimer = 0.65;
  };

  WaveDirector.prototype.getSpawnInterval = function (wave) {
    return Math.max(0.48, 1.55 - (wave - 1) * 0.13);
  };

  WaveDirector.prototype.update = function (dt, vp, enemies, rng) {
    var rand = rng || Math.random;
    this.waveTimer += dt;
    var waveChanged = false;
    var newType = null;

    if (this.waveTimer >= this.WAVE_DURATION) {
      this.waveTimer -= this.WAVE_DURATION;
      this.wave += 1;
      waveChanged = true;
      if (this.wave === 2) newType = 'DART ALIEN';
      else if (this.wave === 3) newType = 'PLASMA UFO';
      else if (this.wave === 4) newType = 'SPLIT-SLIME';
      else if (this.wave === 5) newType = 'HEAVY ALIEN';
    }

    var spawned = [];
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      var pool = getUnlockedTypes(this.wave);
      var pick = pool[Math.floor(rand() * pool.length)];
      spawned.push(spawnEdgeEnemy(pick, vp, this.wave, rand, enemies));

      // Occasional pincer pair on Wave 5+
      if (this.wave >= 5 && rand() < 0.22 && enemies.length < 18) {
        var secondPick = pool[Math.floor(rand() * pool.length)];
        spawned.push(spawnEdgeEnemy(secondPick, vp, this.wave, rand, enemies.concat(spawned)));
      }

      this.spawnTimer = this.getSpawnInterval(this.wave);
    }

    return { waveChanged: waveChanged, wave: this.wave, newType: newType, spawned: spawned };
  };

  var api = {
    ENEMY_TYPES: ENEMY_TYPES,
    createEnemy: createEnemy,
    spawnEdgeEnemy: spawnEdgeEnemy,
    createSplitMinis: createSplitMinis,
    updateEnemy: updateEnemy,
    getUnlockedTypes: getUnlockedTypes,
    WaveDirector: WaveDirector
  };

  NPB.enemies = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
