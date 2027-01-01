(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});
  if (!NPB.palette && typeof require === 'function') require('./palette.js');
  if (!NPB.font && typeof require === 'function') require('./font.js');

  var PALETTE = NPB.palette.PALETTE;
  var drawText = NPB.font.drawText;

  function ParticleSystem() {
    this.particles = [];
    this.decals = [];
    this.popups = [];
    this.ripples = [];
    this.shockwaves = [];
  }

  ParticleSystem.prototype.clear = function () {
    this.particles.length = 0;
    this.decals.length = 0;
    this.popups.length = 0;
    this.ripples.length = 0;
    this.shockwaves.length = 0;
  };

  ParticleSystem.prototype.spawnExplosion = function (x, y, colors, count) {
    var palette = colors && colors.length ? colors : [PALETTE.WHITE, PALETTE.GOLD, PALETTE.CORAL];
    var total = Math.min(count || 14, 28);
    // White flash core particle
    if (this.particles.length < 220) {
      this.particles.push({
        x: x,
        y: y,
        vx: 0,
        vy: 0,
        life: 0.08,
        maxLife: 0.08,
        size: 6,
        color: PALETTE.WHITE
      });
    }
    for (var i = 0; i < total; i++) {
      if (this.particles.length >= 220) this.particles.shift();
      var ang = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.4;
      var spd = 28 + Math.random() * 78;
      var life = 0.25 + Math.random() * 0.3;
      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: life,
        maxLife: life,
        size: Math.random() < 0.45 ? 3 : 2,
        color: palette[i % palette.length]
      });
    }
  };

  ParticleSystem.prototype.spawnSpark = function (x, y, color) {
    if (this.particles.length >= 220) return;
    this.particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.5) * 18,
      life: 0.18,
      maxLife: 0.18,
      size: 2,
      color: color || PALETTE.GOLD
    });
  };

  ParticleSystem.prototype.spawnDecal = function (x, y, color) {
    if (this.decals.length >= 45) this.decals.shift();
    var blobs = [];
    for (var i = 0; i < 4; i++) {
      blobs.push({
        ox: Math.round((Math.random() - 0.5) * 10),
        oy: Math.round((Math.random() - 0.5) * 8),
        sz: i === 0 ? 4 : 2 + Math.floor(Math.random() * 2)
      });
    }
    this.decals.push({
      x: x,
      y: y,
      color: color || PALETTE.EMERALD,
      life: 3.5,
      maxLife: 3.5,
      blobs: blobs
    });
  };

  ParticleSystem.prototype.spawnPopup = function (x, y, text, color) {
    if (this.popups.length >= 24) this.popups.shift();
    this.popups.push({
      x: x,
      y: y,
      text: String(text),
      color: color || PALETTE.WHITE,
      life: 0.72,
      maxLife: 0.72
    });
  };

  ParticleSystem.prototype.spawnRipple = function (x, y, color) {
    if (this.ripples.length >= 16) this.ripples.shift();
    this.ripples.push({
      x: x,
      y: y,
      color: color || PALETTE.CYAN,
      life: 0.24,
      maxLife: 0.24,
      maxR: 11
    });
  };

  ParticleSystem.prototype.spawnShockwave = function (x, y) {
    var colors = [PALETTE.WHITE, PALETTE.GOLD, PALETTE.CORAL, PALETTE.CRIMSON];
    for (var i = 0; i < colors.length; i++) {
      if (this.shockwaves.length >= 8) this.shockwaves.shift();
      this.shockwaves.push({
        x: x,
        y: y,
        color: colors[i],
        delay: i * 0.08,
        life: 0.65,
        maxLife: 0.65,
        maxR: 130 + i * 24
      });
    }
    this.spawnExplosion(x, y, [PALETTE.WHITE, PALETTE.GOLD, PALETTE.CORAL, PALETTE.CRIMSON], 26);
  };

  ParticleSystem.prototype.update = function (dt) {
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.92;
        p.vy *= 0.92;
      }
    }
    for (i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].life -= dt;
      if (this.decals[i].life <= 0) this.decals.splice(i, 1);
    }
    for (i = this.popups.length - 1; i >= 0; i--) {
      var pop = this.popups[i];
      pop.life -= dt;
      pop.y -= 20 * dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
    for (i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].life -= dt;
      if (this.ripples[i].life <= 0) this.ripples.splice(i, 1);
    }
    for (i = this.shockwaves.length - 1; i >= 0; i--) {
      var sw = this.shockwaves[i];
      if (sw.delay > 0) {
        sw.delay -= dt;
      } else {
        sw.life -= dt;
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }
    }
  };

  ParticleSystem.prototype.renderDecals = function (ctx) {
    for (var i = 0; i < this.decals.length; i++) {
      var d = this.decals[i];
      var ratio = d.life / d.maxLife;
      var scale = ratio < 0.3 ? 0.5 : 1;
      ctx.globalAlpha = ratio < 0.4 ? 0.35 : 0.65;
      ctx.fillStyle = d.color;
      for (var b = 0; b < d.blobs.length; b++) {
        var bl = d.blobs[b];
        var sz = Math.max(1, Math.round(bl.sz * scale));
        ctx.fillRect(Math.round(d.x + bl.ox - sz / 2), Math.round(d.y + bl.oy - sz / 2), sz, sz);
      }
    }
    ctx.globalAlpha = 1;
  };

  ParticleSystem.prototype.renderForeground = function (ctx) {
    var i;
    // Tap ripples (pixel diamond/ring)
    for (i = 0; i < this.ripples.length; i++) {
      var rp = this.ripples[i];
      var progress = 1 - rp.life / rp.maxLife;
      var r = Math.round(2 + progress * rp.maxR);
      ctx.globalAlpha = Math.max(0.2, 1 - progress);
      ctx.fillStyle = rp.color;
      ctx.fillRect(Math.round(rp.x - r), Math.round(rp.y), 2, 1);
      ctx.fillRect(Math.round(rp.x + r - 1), Math.round(rp.y), 2, 1);
      ctx.fillRect(Math.round(rp.x), Math.round(rp.y - r), 1, 2);
      ctx.fillRect(Math.round(rp.x), Math.round(rp.y + r - 1), 1, 2);
    }
    ctx.globalAlpha = 1;

    // Shockwaves (concentric pixel arcs)
    for (i = 0; i < this.shockwaves.length; i++) {
      var sw = this.shockwaves[i];
      if (sw.delay > 0) continue;
      var p = 1 - sw.life / sw.maxLife;
      var rad = 6 + p * sw.maxR;
      var steps = Math.max(16, Math.round(rad * 1.1));
      ctx.fillStyle = sw.color;
      for (var s = 0; s < steps; s++) {
        var a = (Math.PI * 2 * s) / steps;
        ctx.fillRect(Math.round(sw.x + Math.cos(a) * rad), Math.round(sw.y + Math.sin(a) * rad), 2, 2);
      }
    }

    // Particles
    for (i = 0; i < this.particles.length; i++) {
      var pt = this.particles[i];
      var ratio = pt.life / pt.maxLife;
      var sz = ratio < 0.35 ? Math.max(1, pt.size - 1) : pt.size;
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x - sz / 2), Math.round(pt.y - sz / 2), sz, sz);
    }

    // Floating pixel popups
    for (i = 0; i < this.popups.length; i++) {
      var pop = this.popups[i];
      drawText(ctx, pop.text, Math.round(pop.x), Math.round(pop.y), {
        scale: 1,
        color: pop.color,
        shadowColor: PALETTE.VOID,
        align: 'center'
      });
    }
  };

  var api = {
    ParticleSystem: ParticleSystem
  };

  NPB.particles = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
