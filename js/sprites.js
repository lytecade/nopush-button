(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});
  if (!NPB.palette && typeof require === 'function') {
    require('./palette.js');
  }
  var PALETTE = NPB.palette.PALETTE;
  var CHAR_TO_COLOR = NPB.palette.CHAR_TO_COLOR;

  // Classic SNES-style ASCII pixel-art matrices ('.' = transparent, '0'-'f' = Sweetie 16)
  var SPRITE_MATRICES = {
    slime: [
      [
        '................',
        '................',
        '......0000......',
        '....00555500....',
        '...0555cc5550...',
        '..055c55555650..',
        '..055555555660..',
        '.05500555500660.',
        '.0550c55550c660.',
        '.05555555556670.',
        '.06555000066670.',
        '..066666666670..',
        '..076667766770..',
        '...0077777700...',
        '.....000000.....',
        '................'
      ],
      [
        '................',
        '................',
        '................',
        '.....000000.....',
        '...0055555500...',
        '..0555cc555550..',
        '.055c5555556650.',
        '.05555555556660.',
        '0550055555006660',
        '0550c555550c6670',
        '0655550000666770',
        '0666666666667770',
        '.07667777667770.',
        '..000777777000..',
        '.....000000.....',
        '................'
      ]
    ],

    mini: [
      [
        '............',
        '............',
        '....0000....',
        '..00555500..',
        '.055c556650.',
        '.050b550b60.',
        '.0555556660.',
        '.0665566670.',
        '..07666670..',
        '...000000...',
        '............',
        '............'
      ],
      [
        '............',
        '............',
        '............',
        '...000000...',
        '.0055c55500.',
        '0550b550b650',
        '055555566660',
        '066655666770',
        '.0766666770.',
        '..00000000..',
        '............',
        '............'
      ]
    ],

    dart: [
      [
        '.......00.......',
        '......0440......',
        '.....043340.....',
        '....033cc330....',
        '...0333333330...',
        '..03230bb03230..',
        '.032230bb032230.',
        '0322333333332230',
        '0220322332230220',
        '.00.02200220.00.',
        '.....0b00b0.....',
        '.....0b44b0.....',
        '......0440......',
        '......0bb0......',
        '.......00.......',
        '................'
      ],
      [
        '.......00.......',
        '......0440......',
        '.....043340.....',
        '....033cc330....',
        '...0333333330...',
        '..03230bb03230..',
        '.032230bb032230.',
        '0322333333332230',
        '0220322332230220',
        '.00.02200220.00.',
        '.....040040.....',
        '.....0bb4b0.....',
        '......0bb0......',
        '.......040......',
        '................',
        '................'
      ]
    ],

    ufo: [
      [
        '.......000000.......',
        '.....00bbbbbb00.....',
        '....0bbccbbbbab0....',
        '...0bbcbbbbbbbab0...',
        '...0bbbaaaaaabab0...',
        '..0000000000000000..',
        '.0d9999aaaaaaa999d0.',
        '0d9409509409509409d0',
        '08999999999999999980',
        '.008888999999888800.',
        '...00088bbbb88000...',
        '......00000000......',
        '....................',
        '....................',
        '....................',
        '....................'
      ],
      [
        '.......000000.......',
        '.....00bbbbbb00.....',
        '....0bbccbbbbab0....',
        '...0bbcbbbbbbbab0...',
        '...0bbbaaaaaabab0...',
        '..0000000000000000..',
        '.0d9999aaaaaaa999d0.',
        '0d9309409b09309409d0',
        '08999999999999999980',
        '.008888999999888800.',
        '...00088aaaa88000...',
        '......000bb000......',
        '.........00.........',
        '....................',
        '....................',
        '....................'
      ]
    ],

    splitter: [
      [
        '......................',
        '........000000........',
        '......0022222200......',
        '....00222c22221100....',
        '...0222c22222211110...',
        '..0222222bbbb2211110..',
        '.0222222bccccb2211110.',
        '.0210022bcbbcb2200110.',
        '02210b222bbbb2220b1110',
        '0221112222222222111110',
        '0111112220000222111110',
        '0111111111111111111110',
        '.01112211111111221110.',
        '.00111111100111111100.',
        '..000111110011111000..',
        '....000000..000000....',
        '......................',
        '......................',
        '......................',
        '......................'
      ],
      [
        '......................',
        '......................',
        '.......00000000.......',
        '.....002222222200.....',
        '...00222c2222221100...',
        '..0222c22bbbb2221110..',
        '.0222222bccccb2211110.',
        '02210022bcbbcb22001110',
        '02210b222bbbb2220b1110',
        '0221112222222222111110',
        '0111112200000022111110',
        '0111111111111111111110',
        '0111122111111112211110',
        '.00111111100111111100.',
        '...0001111001111000...',
        '.....00000..00000.....',
        '......................',
        '......................',
        '......................',
        '......................'
      ]
    ],

    tank: [
      [
        '......0000000000......',
        '....00dddddddddd00....',
        '...0dd9999999999dd0...',
        '..0d99aaaaaaaaaa99d0..',
        '.0d99aa00000000aa99d0.',
        '.0d99a0334444330a99d0.',
        '0d999a034cccc430a999d0',
        '0e999aa00000000aa999e0',
        '0e999999999999999999e0',
        '0e89999dddddddd99998e0',
        '0e8999d99999999d9998e0',
        '0e8999d9a4444a9d9998e0',
        '0e8999d99999999d9998e0',
        '.0e8889dddddddd9888e0.',
        '.00ee888888888888ee00.',
        '..0e88000000000088e0..',
        '..0e880..0000..088e0..',
        '..0eee0........0eee0..',
        '...000..........000...',
        '......................',
        '......................',
        '......................'
      ],
      [
        '......0000000000......',
        '....00dddddddddd00....',
        '...0dd9999999999dd0...',
        '..0d99aaaaaaaaaa99d0..',
        '.0d99aa00000000aa99d0.',
        '.0d99a0334444330a99d0.',
        '0d999a043cccc340a999d0',
        '0e999aa00000000aa999e0',
        '0e999999999999999999e0',
        '0e89999dddddddd99998e0',
        '0e8999d99999999d9998e0',
        '0e8999d9a3333a9d9998e0',
        '0e8999d99999999d9998e0',
        '.0e8889dddddddd9888e0.',
        '.00ee888888888888ee00.',
        '..0e88000000000088e0..',
        '...0e80..0000..08e0...',
        '...0ee0........0ee0...',
        '....00..........00....',
        '......................',
        '......................',
        '......................'
      ]
    ],

    tank_cracked: [
      [
        '......0000000000......',
        '....00dddd0ddddd00....',
        '...0dd9990409999dd0...',
        '..0d99aaa0340aaa99d0..',
        '.0d99aa00000000aa99d0.',
        '.0d99a0334444330a99d0.',
        '0d999a034cccc430a999d0',
        '0e999aa00043000aa999e0',
        '0e99999043bb34099999e0',
        '0e8999034b44b4309998e0',
        '0e8999d043bb340d9998e0',
        '0e8999d90433409d9998e0',
        '0e8999d99900999d9998e0',
        '.0e8889dddddddd9888e0.',
        '.00ee888888888888ee00.',
        '..0e88000000000088e0..',
        '..0e880..0000..088e0..',
        '..0eee0........0eee0..',
        '...000..........000...',
        '......................',
        '......................',
        '......................'
      ],
      [
        '......0000000000......',
        '....00dddd0ddddd00....',
        '...0dd9990b09999dd0...',
        '..0d99aaa04b0aaa99d0..',
        '.0d99aa00000000aa99d0.',
        '.0d99a0443333440a99d0.',
        '0d999a043cccc340a999d0',
        '0e999aa00034000aa999e0',
        '0e99999034cc43099999e0',
        '0e8999043b44b3409998e0',
        '0e8999d034cc430d9998e0',
        '0e8999d90344309d9998e0',
        '0e8999d99900999d9998e0',
        '.0e8889dddddddd9888e0.',
        '.00ee888888888888ee00.',
        '..0e88000000000088e0..',
        '...0e80..0000..08e0...',
        '...0ee0........0ee0...',
        '....00..........00....',
        '......................',
        '......................',
        '......................'
      ]
    ]
  };

  function generateButtonPedestal() {
    var size = 48;
    var rows = [];
    for (var y = 0; y < size; y++) {
      var line = '';
      for (var x = 0; x < size; x++) {
        var dx = x - 23.5;
        var dy = y - 23.5;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var corner = (x < 3 && y < 3) || (x > 44 && y < 3) || (x < 3 && y > 44) || (x > 44 && y > 44);
        if (corner && ((x === 0 || x === 47) || (y === 0 || y === 47))) {
          line += '.';
        } else if (x === 0 || y === 0 || x === 47 || y === 47) {
          line += '0';
        } else if (x === 1 || y === 1 || x === 46 || y === 46) {
          line += (x === 1 || y === 1) ? 'd' : 'e';
        } else if (dist < 16.5) {
          line += '0';
        } else if (dist < 19.5) {
          // Hazard stripe collar around the button dome
          var stripe = (Math.floor((x + y) / 4) % 2) === 0;
          line += stripe ? '4' : '0';
        } else if (dist < 20.5) {
          line += '0';
        } else if (dist < 22.0) {
          line += (dx + dy < 0) ? 'd' : 'e';
        } else {
          // Metallic plate with corner rivets
          var rivet =
            ((x === 5 || x === 42) && (y === 5 || y === 42)) ||
            ((x === 6 || x === 41) && (y === 5 || y === 42)) ||
            ((x === 5 || x === 42) && (y === 6 || y === 41));
          if (rivet) {
            line += (x === 5 || y === 5 || x === 41 || y === 41) ? 'd' : '0';
          } else if (x < 3 || y < 3) {
            line += 'e';
          } else if (x > 44 || y > 44) {
            line += '8';
          } else {
            line += 'f';
          }
        }
      }
      rows.push(line);
    }
    return rows;
  }

  function generateButtonDome(pressed) {
    var size = 32;
    var rows = [];
    var rOuter = pressed ? 13.8 : 14.5;
    for (var y = 0; y < size; y++) {
      var line = '';
      for (var x = 0; x < size; x++) {
        var dx = x - 15.5;
        var dy = y - 15.5 + (pressed ? -0.5 : 0);
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > rOuter + 1.0) {
          line += '.';
        } else if (dist > rOuter) {
          line += '0';
        } else if (pressed) {
          if (dy < -7 && dist > 9) line += '0';
          else if (dx * dx * 0.8 + (dy + 4) * (dy + 4) < 12) line += '2';
          else if (dy > 6) line += '1';
          else line += '2';
        } else {
          // Glossy 3D red dome
          var shineDist = Math.sqrt((dx + 5.2) * (dx + 5.2) + (dy + 5.4) * (dy + 5.4));
          var innerShine = Math.sqrt((dx + 3.0) * (dx + 3.0) + (dy + 8.0) * (dy + 8.0));
          if (shineDist < 3.1 || innerShine < 1.9) {
            line += 'c';
          } else if (dy < -4 && dx < 6 && dist < 12.2) {
            line += '3';
          } else if (dy > 5.5 || dx > 7.5 || dist > 12.6) {
            line += '1';
          } else {
            line += '2';
          }
        }
      }
      rows.push(line);
    }
    return rows;
  }

  SPRITE_MATRICES.button_pedestal = [generateButtonPedestal()];
  SPRITE_MATRICES.button_dome_up = [generateButtonDome(false)];
  SPRITE_MATRICES.button_dome_down = [generateButtonDome(true)];

  function canUseOffscreenCanvas() {
    return typeof document !== 'undefined' && typeof document.createElement === 'function';
  }

  function compileFrame(matrix, flash) {
    var h = matrix.length;
    var w = matrix[0].length;
    if (!canUseOffscreenCanvas()) {
      return { matrix: matrix, width: w, height: h, flash: !!flash, canvas: null };
    }
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var g = c.getContext('2d');
    for (var y = 0; y < h; y++) {
      var row = matrix[y];
      for (var x = 0; x < w; x++) {
        var ch = row[x];
        if (ch === '.') continue;
        g.fillStyle = flash ? PALETTE.WHITE : CHAR_TO_COLOR[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
    return { matrix: matrix, width: w, height: h, flash: !!flash, canvas: c };
  }

  function SpriteCache() {
    this.frames = Object.create(null);
    this.flashFrames = Object.create(null);
    this.floorCanvas = null;
    this.floorKey = '';
    this._init();
  }

  SpriteCache.prototype._init = function () {
    var keys = Object.keys(SPRITE_MATRICES);
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var list = SPRITE_MATRICES[key];
      this.frames[key] = [];
      this.flashFrames[key] = [];
      for (var f = 0; f < list.length; f++) {
        this.frames[key].push(compileFrame(list[f], false));
        this.flashFrames[key].push(compileFrame(list[f], true));
      }
    }
  };

  SpriteCache.prototype.drawSprite = function (ctx, key, frameIndex, cx, cy, flash) {
    var set = flash ? this.flashFrames[key] : this.frames[key];
    if (!set || !set.length) return;
    var entry = set[frameIndex % set.length];
    var dx = Math.round(cx - entry.width / 2);
    var dy = Math.round(cy - entry.height / 2);
    if (entry.canvas) {
      ctx.drawImage(entry.canvas, dx, dy);
    } else {
      // Headless fallback
      var m = entry.matrix;
      for (var y = 0; y < m.length; y++) {
        var row = m[y];
        for (var x = 0; x < row.length; x++) {
          var ch = row[x];
          if (ch === '.') continue;
          ctx.fillStyle = entry.flash ? PALETTE.WHITE : CHAR_TO_COLOR[ch];
          ctx.fillRect(dx + x, dy + y, 1, 1);
        }
      }
    }
  };

  SpriteCache.prototype.getFloor = function (vp) {
    var key = vp.width + 'x' + vp.height + ':' + vp.buttonX + ',' + vp.buttonY;
    if (this.floorCanvas && this.floorKey === key) return this.floorCanvas;
    if (!canUseOffscreenCanvas()) return null;

    var c = document.createElement('canvas');
    c.width = vp.width;
    c.height = vp.height;
    var g = c.getContext('2d');

    // Base lab floor fill
    g.fillStyle = PALETTE.CHARCOAL;
    g.fillRect(0, 0, vp.width, vp.height);

    // Recessed metal floor tiles (16x16 grid aligned to button center)
    var tile = 16;
    var ox = ((vp.buttonX % tile) + tile) % tile;
    var oy = ((vp.buttonY % tile) + tile) % tile;
    for (var ty = oy - tile; ty < vp.height + tile; ty += tile) {
      for (var tx = ox - tile; tx < vp.width + tile; tx += tile) {
        var checker = (Math.floor((tx - ox) / tile) + Math.floor((ty - oy) / tile)) % 2 === 0;
        g.fillStyle = checker ? PALETTE.CHARCOAL : PALETTE.NAVY;
        g.fillRect(tx, ty, tile, tile);

        // Tile bevel border
        g.fillStyle = PALETTE.SLATE;
        g.fillRect(tx, ty, tile, 1);
        g.fillRect(tx, ty, 1, tile);

        g.fillStyle = PALETTE.VOID;
        g.fillRect(tx, ty + tile - 1, tile, 1);
        g.fillRect(tx + tile - 1, ty, 1, tile);

        // Corner rivets
        g.fillStyle = PALETTE.SLATE;
        g.fillRect(tx + 2, ty + 2, 1, 1);
        g.fillRect(tx + tile - 3, ty + 2, 1, 1);
        g.fillRect(tx + 2, ty + tile - 3, 1, 1);
        g.fillRect(tx + tile - 3, ty + tile - 3, 1, 1);
      }
    }

    // Symmetrical N/S/E/W power conduits feeding into the center button
    var bx = vp.buttonX;
    var by = vp.buttonY;
    // Horizontal conduit
    g.fillStyle = PALETTE.VOID;
    g.fillRect(0, by - 4, vp.width, 8);
    g.fillStyle = PALETTE.COBALT;
    g.fillRect(0, by - 2, vp.width, 4);
    g.fillStyle = PALETTE.TEAL;
    g.fillRect(0, by - 1, vp.width, 2);

    // Vertical conduit
    g.fillStyle = PALETTE.VOID;
    g.fillRect(bx - 4, 0, 8, vp.height);
    g.fillStyle = PALETTE.COBALT;
    g.fillRect(bx - 2, 0, 4, vp.height);
    g.fillStyle = PALETTE.TEAL;
    g.fillRect(bx - 1, 0, 2, vp.height);

    // Outer danger framing border around playable region
    g.fillStyle = PALETTE.VOID;
    g.fillRect(0, 0, vp.width, 1);
    g.fillRect(0, vp.height - 1, vp.width, 1);
    g.fillRect(0, 0, 1, vp.height);
    g.fillRect(vp.width - 1, 0, 1, vp.height);

    this.floorCanvas = c;
    this.floorKey = key;
    return c;
  };

  var api = {
    SPRITE_MATRICES: SPRITE_MATRICES,
    SpriteCache: SpriteCache
  };

  NPB.sprites = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
