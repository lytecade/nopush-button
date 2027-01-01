(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});

  function computeViewport(cssWidth, cssHeight, insets) {
    var ins = insets || {};
    var wCss = Math.max(200, cssWidth || 320);
    var hCss = Math.max(200, cssHeight || 480);

    var cssMin = Math.min(wCss, hCss);
    var cssMax = Math.max(wCss, hCss);
    var targetShort = cssMin < 520 ? 224 : 240;

    var scale = cssMin / targetShort;
    if (cssMax / scale > 460) {
      scale = cssMax / 460;
    }

    var width = Math.max(190, Math.round(wCss / scale));
    var height = Math.max(190, Math.round(hCss / scale));

    var safeTop = Math.max(0, Math.ceil((ins.top || 0) / scale));
    var safeRight = Math.max(0, Math.ceil((ins.right || 0) / scale));
    var safeBottom = Math.max(0, Math.ceil((ins.bottom || 0) / scale));
    var safeLeft = Math.max(0, Math.ceil((ins.left || 0) / scale));

    var isNarrow = width < 280;
    var hudHeight = isNarrow ? 34 : 22;

    var playLeft = safeLeft;
    var playRight = width - safeRight;
    var playTop = safeTop + hudHeight;
    var playBottom = height - safeBottom;

    var buttonX = Math.round((playLeft + playRight) / 2);
    var buttonY = Math.round((playTop + playBottom) / 2);

    return {
      width: width,
      height: height,
      scale: scale,
      cssWidth: wCss,
      cssHeight: hCss,
      safeTop: safeTop,
      safeRight: safeRight,
      safeBottom: safeBottom,
      safeLeft: safeLeft,
      isNarrow: isNarrow,
      hudHeight: hudHeight,
      playLeft: playLeft,
      playRight: playRight,
      playTop: playTop,
      playBottom: playBottom,
      buttonX: buttonX,
      buttonY: buttonY,
      pedestalSize: 48,
      buttonDomeRadius: 15,
      buttonDangerRadius: 56
    };
  }

  function clientToLogical(clientX, clientY, rect, vp) {
    if (!rect || !rect.width || !rect.height) {
      return { x: clientX, y: clientY };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * vp.width,
      y: ((clientY - rect.top) / rect.height) * vp.height
    };
  }

  function rayDistanceToEdge(cx, cy, angle, vp) {
    var dx = Math.cos(angle);
    var dy = Math.sin(angle);
    var tMin = Infinity;

    if (dx > 1e-6) {
      tMin = Math.min(tMin, (vp.playRight - cx) / dx);
    } else if (dx < -1e-6) {
      tMin = Math.min(tMin, (vp.playLeft - cx) / dx);
    }

    if (dy > 1e-6) {
      tMin = Math.min(tMin, (vp.playBottom - cy) / dy);
    } else if (dy < -1e-6) {
      tMin = Math.min(tMin, (vp.playTop - cy) / dy);
    }

    if (!isFinite(tMin) || tMin < 0) return 0;
    return tMin;
  }

  function remapEntitiesOnResize(enemies, oldVp, newVp) {
    if (!enemies || !oldVp || !newVp) return;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e || e.dead) continue;
      var rx = e.x - oldVp.buttonX;
      var ry = e.y - oldVp.buttonY;
      var oldDist = Math.hypot(rx, ry);
      var angle = oldDist > 1e-3 ? Math.atan2(ry, rx) : (i * 2.39996);

      var oldEdge = rayDistanceToEdge(oldVp.buttonX, oldVp.buttonY, angle, oldVp);
      var newEdge = rayDistanceToEdge(newVp.buttonX, newVp.buttonY, angle, newVp);
      var ratio = oldEdge > 1 ? oldDist / oldEdge : 1;
      var scaledDist = ratio * newEdge;
      var safeMin = newVp.buttonDomeRadius + (e.contactRadius || 8) + 18;
      var newDist = Math.min(newEdge + 16, Math.max(scaledDist, safeMin));

      e.x = newVp.buttonX + Math.cos(angle) * newDist;
      e.y = newVp.buttonY + Math.sin(angle) * newDist;
      e.baseX = e.x;
      e.baseY = e.y;
      e.dirAngle = Math.atan2(newVp.buttonY - e.y, newVp.buttonX - e.x);
    }
  }

  var api = {
    computeViewport: computeViewport,
    clientToLogical: clientToLogical,
    rayDistanceToEdge: rayDistanceToEdge,
    remapEntitiesOnResize: remapEntitiesOnResize
  };

  NPB.viewport = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
