(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});
  if (!NPB.palette && typeof require === 'function') {
    require('./palette.js');
  }
  var PALETTE = NPB.palette.PALETTE;

  // 5x7 pixel bitmap glyphs (1 = filled pixel, 0 = empty)
  var GLYPHS = {
    ' ': ['000', '000', '000', '000', '000', '000', '000'],
    'A': ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    'B': ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    'C': ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    'D': ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    'E': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    'F': ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    'G': ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
    'H': ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    'I': ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    'J': ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    'K': ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    'L': ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    'M': ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    'N': ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    'O': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    'P': ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    'Q': ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    'R': ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    'S': ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    'T': ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    'U': ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    'V': ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    'W': ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    'X': ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    'Y': ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    'Z': ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
    '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
    ':': ['000', '010', '010', '000', '010', '010', '000'],
    '!': ['010', '010', '010', '010', '010', '000', '010'],
    '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
    '.': ['000', '000', '000', '000', '000', '010', '010'],
    ',': ['000', '000', '000', '000', '010', '010', '100'],
    '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    "'": ['010', '010', '100', '000', '000', '000', '000'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
    '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
    '(': ['0010', '0100', '1000', '1000', '1000', '0100', '0010'],
    ')': ['0100', '0010', '0001', '0001', '0001', '0010', '0100'],
    '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
    '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111']
  };

  // 8x8 pixel icons for HUD & overlays
  var ICONS = {
    sfxOn: [
      '00010010',
      '00110001',
      '11110101',
      '11110010',
      '11110010',
      '11110101',
      '00110001',
      '00010010'
    ],
    sfxOff: [
      '00010000',
      '00110101',
      '11110010',
      '11110101',
      '11110010',
      '11110101',
      '00110000',
      '00010000'
    ],
    bgmOn: [
      '00011111',
      '00010001',
      '00011111',
      '00010001',
      '00010001',
      '01110111',
      '11111111',
      '01100110'
    ],
    bgmOff: [
      '10011111',
      '01010001',
      '00111111',
      '00010001',
      '00011001',
      '01110111',
      '11111111',
      '01100110'
    ],
    pause: [
      '01100110',
      '01100110',
      '01100110',
      '01100110',
      '01100110',
      '01100110',
      '01100110',
      '00000000'
    ],
    play: [
      '01000000',
      '01110000',
      '01111100',
      '01111110',
      '01111110',
      '01111100',
      '01110000',
      '01000000'
    ],
    trophy: [
      '11111111',
      '10111101',
      '10111101',
      '01111110',
      '00111100',
      '00011000',
      '00111100',
      '01111110'
    ],
    skull: [
      '01111110',
      '11111111',
      '10011001',
      '10011001',
      '11100111',
      '01111110',
      '01010101',
      '00101010'
    ],
    warn: [
      '00011000',
      '00111100',
      '00100100',
      '01100110',
      '01100110',
      '11111111',
      '11100111',
      '11111111'
    ]
  };

  function getGlyph(ch) {
    var up = ch.toUpperCase();
    return GLYPHS[up] || GLYPHS[' '];
  }

  function measureText(text, scale) {
    var s = scale || 1;
    var str = String(text == null ? '' : text);
    if (!str.length) return { width: 0, height: 7 * s };
    var w = 0;
    for (var i = 0; i < str.length; i++) {
      var g = getGlyph(str[i]);
      w += g[0].length * s;
      if (i < str.length - 1) w += s;
    }
    return { width: w, height: 7 * s };
  }

  function drawText(ctx, text, x, y, opts) {
    var o = opts || {};
    var s = o.scale || 1;
    var color = o.color || PALETTE.WHITE;
    var shadow = o.shadowColor === undefined ? PALETTE.VOID : o.shadowColor;
    var align = o.align || 'left';
    var str = String(text == null ? '' : text);
    if (!str.length) return;

    var size = measureText(str, s);
    var startX = Math.round(x);
    if (align === 'center') startX = Math.round(x - size.width / 2);
    else if (align === 'right') startX = Math.round(x - size.width);
    var startY = Math.round(y);

    var cursorX = startX;
    if (shadow) {
      ctx.fillStyle = shadow;
      for (var si = 0; si < str.length; si++) {
        var sg = getGlyph(str[si]);
        var sgw = sg[0].length;
        for (var sr = 0; sr < sg.length; sr++) {
          var srow = sg[sr];
          for (var sc = 0; sc < sgw; sc++) {
            if (srow[sc] === '1') {
              ctx.fillRect(cursorX + sc * s + s, startY + sr * s + s, s, s);
            }
          }
        }
        cursorX += (sgw + 1) * s;
      }
    }

    cursorX = startX;
    ctx.fillStyle = color;
    for (var i = 0; i < str.length; i++) {
      var g = getGlyph(str[i]);
      var gw = g[0].length;
      for (var r = 0; r < g.length; r++) {
        var row = g[r];
        for (var c = 0; c < gw; c++) {
          if (row[c] === '1') {
            ctx.fillRect(cursorX + c * s, startY + r * s, s, s);
          }
        }
      }
      cursorX += (gw + 1) * s;
    }
  }

  function drawIcon(ctx, name, x, y, scale, color, shadowColor) {
    var grid = ICONS[name];
    if (!grid) return;
    var s = scale || 1;
    var sx = Math.round(x);
    var sy = Math.round(y);
    var col = color || PALETTE.WHITE;
    var sh = shadowColor === undefined ? PALETTE.VOID : shadowColor;

    if (sh) {
      ctx.fillStyle = sh;
      for (var sr = 0; sr < grid.length; sr++) {
        for (var sc = 0; sc < grid[sr].length; sc++) {
          if (grid[sr][sc] === '1') {
            ctx.fillRect(sx + sc * s + 1, sy + sr * s + 1, s, s);
          }
        }
      }
    }

    ctx.fillStyle = col;
    for (var r = 0; r < grid.length; r++) {
      for (var c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === '1') {
          ctx.fillRect(sx + c * s, sy + r * s, s, s);
        }
      }
    }
  }

  function drawPanel(ctx, x, y, w, h, opts) {
    var o = opts || {};
    var px = Math.round(x);
    var py = Math.round(y);
    var pw = Math.round(w);
    var ph = Math.round(h);
    var fill = o.fill || PALETTE.CHARCOAL;
    var border = o.border || PALETTE.VOID;
    var hi = o.highlight || PALETTE.SILVER;
    var lo = o.shadow || PALETTE.SLATE;

    // Outer border
    ctx.fillStyle = border;
    ctx.fillRect(px, py, pw, ph);

    // Main fill
    ctx.fillStyle = fill;
    ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);

    // Bevel highlight (top/left)
    ctx.fillStyle = hi;
    ctx.fillRect(px + 1, py + 1, pw - 2, 1);
    ctx.fillRect(px + 1, py + 1, 1, ph - 2);

    // Bevel shadow (bottom/right)
    ctx.fillStyle = lo;
    ctx.fillRect(px + 1, py + ph - 2, pw - 2, 1);
    ctx.fillRect(px + pw - 2, py + 1, 1, ph - 2);
  }

  var api = {
    GLYPHS: GLYPHS,
    ICONS: ICONS,
    measureText: measureText,
    drawText: drawText,
    drawIcon: drawIcon,
    drawPanel: drawPanel
  };

  NPB.font = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
