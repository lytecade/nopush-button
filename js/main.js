(function (root) {
  'use strict';

  var NPB = root.NPB;
  if (!NPB || !NPB.game || !NPB.viewport || !NPB.audio || !NPB.sprites) return;

  var canvas = document.getElementById('game-canvas');
  var probe = document.getElementById('safe-area-probe');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  function readSafeInsets() {
    if (!probe || typeof getComputedStyle !== 'function') {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    var st = getComputedStyle(probe);
    return {
      top: parseFloat(st.top) || 0,
      right: parseFloat(st.right) || 0,
      bottom: parseFloat(st.bottom) || 0,
      left: parseFloat(st.left) || 0
    };
  }

  function measureViewport() {
    var vv = window.visualViewport;
    var w = vv ? vv.width : window.innerWidth;
    var h = vv ? vv.height : window.innerHeight;
    return NPB.viewport.computeViewport(w, h, readSafeInsets());
  }

  var vp = measureViewport();
  canvas.width = vp.width;
  canvas.height = vp.height;

  var sprites = new NPB.sprites.SpriteCache();
  var audio = new NPB.audio.SoundEngine();
  var game = new NPB.game.Game({
    canvas: canvas,
    viewport: vp,
    sprites: sprites,
    audio: audio
  });

  var resizeTimer = null;
  function applyResize() {
    var nextVp = measureViewport();
    if (nextVp.width !== canvas.width || nextVp.height !== canvas.height) {
      canvas.width = nextVp.width;
      canvas.height = nextVp.height;
    }
    game.resize(nextVp);
  }

  function scheduleResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(applyResize, 60);
  }

  window.addEventListener('resize', scheduleResize);
  window.addEventListener('orientationchange', scheduleResize);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', scheduleResize);
  }

  // Multi-touch pointer input
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    var rect = canvas.getBoundingClientRect();
    var pt = NPB.viewport.clientToLogical(e.clientX, e.clientY, rect, game.vp);
    game.handleTap(pt.x, pt.y);
  }, { passive: false });

  // Prevent context menu on long-press mobile
  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  // Desktop keyboard shortcuts
  window.addEventListener('keydown', function (e) {
    var key = e.key || '';
    if (key === ' ' || key === 'Enter') {
      if (game.state === 'TITLE' || (game.state === 'GAME_OVER' && game.gameOverTimer >= 0.55)) {
        e.preventDefault();
        game.startGame();
      }
    } else if (key === 'p' || key === 'P' || key === 'Escape') {
      if (game.state === 'PLAYING' || game.state === 'PAUSED') {
        e.preventDefault();
        game.togglePause();
      }
    } else if (key === 'm' || key === 'M') {
      e.preventDefault();
      audio.unlock();
      audio.toggleBgm();
      audio.toggleSfx();
    }
  });

  // Auto-pause when tab is hidden
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      game.pauseIfPlaying();
    }
  });

  // Main RAF loop
  var lastTime = performance.now();
  function frame(now) {
    var dt = (now - lastTime) / 1000;
    lastTime = now;
    game.update(dt);
    game.render(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})(typeof globalThis !== 'undefined' ? globalThis : window);
