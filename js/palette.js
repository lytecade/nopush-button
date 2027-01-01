(function (root) {
  'use strict';

  var NPB = (root.NPB = root.NPB || {});

  var PALETTE = {
    VOID: '#1a1c2c',
    PLUM: '#5d275d',
    CRIMSON: '#b13e53',
    CORAL: '#ef7d57',
    GOLD: '#ffcd75',
    LIME: '#a7f070',
    EMERALD: '#38b764',
    TEAL: '#257179',
    NAVY: '#29366f',
    COBALT: '#3b5dc9',
    AZURE: '#41a6f6',
    CYAN: '#73eff7',
    WHITE: '#f4f4f4',
    SILVER: '#94b0c2',
    SLATE: '#566c86',
    CHARCOAL: '#333c57'
  };

  var PALETTE_LIST = [
    PALETTE.VOID,     // 0
    PALETTE.PLUM,     // 1
    PALETTE.CRIMSON,  // 2
    PALETTE.CORAL,    // 3
    PALETTE.GOLD,     // 4
    PALETTE.LIME,     // 5
    PALETTE.EMERALD,  // 6
    PALETTE.TEAL,     // 7
    PALETTE.NAVY,     // 8
    PALETTE.COBALT,   // 9
    PALETTE.AZURE,    // a
    PALETTE.CYAN,     // b
    PALETTE.WHITE,    // c
    PALETTE.SILVER,   // d
    PALETTE.SLATE,    // e
    PALETTE.CHARCOAL  // f
  ];

  var CHAR_TO_COLOR = {
    '0': PALETTE.VOID,
    '1': PALETTE.PLUM,
    '2': PALETTE.CRIMSON,
    '3': PALETTE.CORAL,
    '4': PALETTE.GOLD,
    '5': PALETTE.LIME,
    '6': PALETTE.EMERALD,
    '7': PALETTE.TEAL,
    '8': PALETTE.NAVY,
    '9': PALETTE.COBALT,
    'a': PALETTE.AZURE,
    'b': PALETTE.CYAN,
    'c': PALETTE.WHITE,
    'd': PALETTE.SILVER,
    'e': PALETTE.SLATE,
    'f': PALETTE.CHARCOAL
  };

  var HEX_SET = Object.create(null);
  for (var i = 0; i < PALETTE_LIST.length; i++) {
    HEX_SET[PALETTE_LIST[i].toLowerCase()] = true;
  }

  function isSweetie16(hex) {
    if (typeof hex !== 'string') return false;
    return !!HEX_SET[hex.trim().toLowerCase()];
  }

  var api = {
    PALETTE: PALETTE,
    PALETTE_LIST: PALETTE_LIST,
    CHAR_TO_COLOR: CHAR_TO_COLOR,
    isSweetie16: isSweetie16
  };

  NPB.palette = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
