/* Lemon Interactive - Social Box
 * Mini Game 14: Ritim Nabzi (Zamanlama)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'ritim-nabzi';
  var GAME_NUMBER = '14';
  var GAME_TITLE = 'Ritim Nabz\u0131';
  var GAME_GENRE = 'Zamanlama';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = 'Daralan neon halka merkez \u00e7er\u00e7eveyle \u00e7ak\u0131\u015f\u0131nca dokun!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Rhythm ring & scoring constants
  var CORE_CX = 180;
  var CORE_CY = 244;
  var R_TARGET = 52;
  var R_BAND_HALF = 10;
  var R_START = 144;
  var PERFECT_WINDOW = 9;
  var GOOD_WINDOW = 22;
  var R_MISS_LIMIT = R_TARGET - GOOD_WINDOW; // 30px

  var SHRINK_DUR_START = 1.15;
  var SHRINK_DUR_END = 0.74;
  var GOLDEN_EVERY = 4;

  var PTS_PERFECT = 20;
  var PTS_GOOD = 10;
  var PTS_MISS = -5;

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 12;
  var TOP_Y = 10;
  var TOP_W = 336;
  var TOP_H = 64;

  var ARENA_X = 16;
  var ARENA_Y = 84;
  var ARENA_W = 328;
  var ARENA_H = 324;

  var BTN_X = 20;
  var BTN_Y = 416;
  var BTN_W = 320;
  var BTN_H = 88;

  var CARDS_Y = 514;
  var CARD_H = 112;
  var CARD_START_X = 11;
  var CARD_W = 80;
  var CARD_GAP = 6;

  // Bot difficulty accuracy profiles (per ring)
  var BOT_PROFILES = {
    easy: { perfect: 0.25, good: 0.50, miss: 0.25 },
    normal: { perfect: 0.46, good: 0.40, miss: 0.14 },
    hard: { perfect: 0.66, good: 0.27, miss: 0.07 }
  };

  var PLAYER_FALLBACK_COLORS = ['#B366FF', '#00F0FF', '#00FF9D', '#FF9933'];

  // 6 Distinct Morphing Center Shapes
  var SHAPES = [
    { key: 'circle',   label: 'HALKA',           icon: '\u25cf', color: '#B366FF', innerColor: '#F0DCFF' },
    { key: 'diamond',  label: 'ELMAS',           icon: '\u25c6', color: '#00F0FF', innerColor: '#D6FCFF' },
    { key: 'hexagon',  label: 'ALTIGEN',         icon: '\u2b21', color: '#00FF9D', innerColor: '#CCFFEB' },
    { key: 'triangle', label: '\u00dc\u00c7GEN', icon: '\u25b2', color: '#FF9933', innerColor: '#FFE4C4' },
    { key: 'square',   label: 'KARE',            icon: '\u25a0', color: '#FFE600', innerColor: '#FFFCE0' },
    { key: 'star',     label: 'YILDIZ',          icon: '\u2605', color: '#FF3366', innerColor: '#FFD1DC' }
  ];

  var SHAPE_MAP = {};
  for (var si = 0; si < SHAPES.length; si++) {
    SHAPE_MAP[SHAPES[si].key] = SHAPES[si];
  }

  // 5 Distinct Pulse Rhythm Curves
  var PULSE_STYLES = [
    { key: 'standard',  label: 'KLAS\u0130K NABIZ',                    durMult: 1.00 },
    { key: 'turbo',     label: '\u26a1 HIZLI NABIZ',                   durMult: 0.68 },
    { key: 'heavy',     label: '\ud83d\udd0a A\u011eIR BAS',           durMult: 1.38 },
    { key: 'surge',     label: '\ud83c\udf0a \u0130VMEL\u0130 DALGA',  durMult: 1.05 },
    { key: 'heartbeat', label: '\ud83d\udc93 KALP ATI\u015eI',         durMult: 1.12 }
  ];

  var PULSE_STYLE_MAP = {};
  for (var pi = 0; pi < PULSE_STYLES.length; pi++) {
    PULSE_STYLE_MAP[PULSE_STYLES[pi].key] = PULSE_STYLES[pi];
  }

  // 12x12 Pixel Art: Neon Synth Music Note Core
  var SPRITE_NOTE = {
    palette: {
      K: '#0B0C18',
      P: '#B366FF',
      C: '#00F0FF',
      H: '#FFFFFF',
      D: '#5A28A8'
    },
    rows: [
      '.....KKKKKK.',
      '....KCHHHHCK',
      '....KCPPPPCK',
      '....KPKKKPPK',
      '....KPK..KPK',
      '....KPK..KPK',
      '..KKKPK.KKPK',
      '.KCHPPKKCHPK',
      'KCHPPPKCHPPK',
      'KCPDDPKCPDDK',
      '.KKKKK..KKK.',
      '............'
    ]
  };

  // 12x12 Pixel Art: Golden Pulse Note Core
  var SPRITE_NOTE_GOLD = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      O: '#FF9933',
      H: '#FFFCE0',
      D: '#B86200'
    },
    rows: [
      '.....KKKKKK.',
      '....KYHHHHYK',
      '....KYYYYYYK',
      '....KYKKKYYK',
      '....KYK..KYK',
      '....KYK..KYK',
      '..KKKYK.KKYK',
      '.KHYOOKKHYOK',
      'KHYOOOKHYOOK',
      'KYODDDKYODDK',
      '.KKKKK..KKK.',
      '............'
    ]
  };

  // 7x5 Pixel Art: Mini Crown for Rank #1
  var SPRITE_CROWN = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF9B0',
      O: '#FF9933'
    },
    rows: [
      'K..K..K',
      'KY.KY.K',
      'KYYHYOK',
      'KYYYYOK',
      '.KKKKK.'
    ]
  };

  // 7x7 Pixel Art: Golden Sparkle Star
  var SPRITE_STAR = {
    palette: {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFFFFF',
      O: '#FF9933'
    },
    rows: [
      '...K...',
      '..KYK..',
      '.KYHYK.',
      'KYHHHYK',
      '.KOYOK.',
      '..KOK..',
      '...K...'
    ]
  };

  // 7x8 Pixel Art: Combo Streak Flame
  var SPRITE_FLAME = {
    palette: {
      K: '#0B0C18',
      R: '#FF3366',
      O: '#FF9933',
      Y: '#FFE600',
      H: '#FFFFFF'
    },
    rows: [
      '...K...',
      '..KRK..',
      '.KROOK.',
      'KROYYRK',
      'KOYHYOK',
      'KOYHYOK',
      '.KOYYK.',
      '..KKK..'
    ]
  };

  // Safe PixelArt / LemonBox drawing wrappers with fallbacks
  function paEnforceCrisp(ctx) {
    if (!ctx) return;
    if (window.PixelArt && typeof window.PixelArt.enforceCrisp === 'function') {
      window.PixelArt.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function paFillDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (window.PixelArt && typeof window.PixelArt.fillDitherBand === 'function') {
      window.PixelArt.fillDitherBand(ctx, rx, ry, rw, rh, topCol, botCol);
      return;
    }
    var halfH = Math.round(rh * 0.5);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, halfH);
    ctx.fillStyle = botCol;
    ctx.fillRect(rx, ry + halfH, rw, rh - halfH);
  }

  function paFillDitherRadial(ctx, cx, cy, r, col, density) {
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(2, Math.round(r));
    if (window.PixelArt && typeof window.PixelArt.fillDitherRadial === 'function') {
      window.PixelArt.fillDitherRadial(ctx, rx, ry, rr, col, density);
      return;
    }
    var ps = 2;
    ctx.save();
    ctx.globalAlpha = Math.min(0.4, (density || 0.25) * 0.65);
    ctx.fillStyle = col;
    for (var dy = -rr; dy <= rr; dy += ps * 2) {
      var span = Math.round(Math.sqrt(Math.max(0, rr * rr - dy * dy)));
      ctx.fillRect(rx - span, ry + dy, span * 2, ps);
    }
    ctx.restore();
  }

  function paFillTileTexture(ctx, x, y, w, h, tileName) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (window.PixelArt && typeof window.PixelArt.fillTileTexture === 'function') {
      window.PixelArt.fillTileTexture(ctx, rx, ry, rw, rh, tileName);
      return;
    }
    ctx.fillStyle = '#1B1936';
    ctx.fillRect(rx, ry, rw, rh);
  }

  function paDrawContactShadow(ctx, cx, cy, rx, ry) {
    var ix = Math.round(cx);
    var iy = Math.round(cy);
    var irx = Math.max(4, Math.round(rx));
    var iry = Math.max(2, Math.round(ry));
    if (window.PixelArt && typeof window.PixelArt.drawContactShadow === 'function') {
      window.PixelArt.drawContactShadow(ctx, ix, iy, irx, iry);
      return;
    }
    ctx.fillStyle = '#1B1936';
    ctx.fillRect(ix - irx, iy - iry, irx * 2, iry * 2);
    ctx.fillStyle = '#121024';
    ctx.fillRect(ix - Math.max(2, irx - 4), iy - Math.max(1, iry - 1), Math.max(4, (irx - 4) * 2), Math.max(2, (iry - 1) * 2));
  }

  function paFillPixelCircle(ctx, cx, cy, r, fillCol, outlineCol, rimCol) {
    var ix = Math.round(cx);
    var iy = Math.round(cy);
    var ir = Math.max(1, Math.round(r));
    if (window.PixelArt && typeof window.PixelArt.fillPixelCircle === 'function') {
      window.PixelArt.fillPixelCircle(ctx, ix, iy, ir, fillCol, outlineCol, rimCol);
      return;
    }
    var s = 2;
    var gx = Math.round(ix / s);
    var gy = Math.round(iy / s);
    var gr = Math.max(1, Math.round(ir / s));
    var r2 = gr * gr + Math.floor(gr * 0.45);
    ctx.fillStyle = fillCol;
    for (var dy = -gr; dy <= gr; dy++) {
      var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      ctx.fillRect((gx - maxDx) * s, (gy + dy) * s, (maxDx * 2 + 1) * s, s);
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.PixelArt && typeof window.PixelArt.drawNotchedBox === 'function') {
      window.PixelArt.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow, 2);
      return;
    }
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 3, rw, rh);
    }
    ctx.fillStyle = fill || '#1B1936';
    ctx.fillRect(rx, ry, rw, rh);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + Math.round(size) + 'px monospace';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    var tx = Math.round(x);
    var ty = Math.round(y);
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      ctx.fillText(text, tx - 1, ty);
      ctx.fillText(text, tx + 1, ty);
      ctx.fillText(text, tx, ty - 1);
      ctx.fillText(text, tx, ty + 1);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(text, tx, ty);
    ctx.restore();
  }

  function drawSprite(ctx, sprite, x, y, scale) {
    var s = scale || 2;
    var rows = sprite.rows;
    var pal = sprite.palette;
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function getMultiplier(streak) {
    if (streak >= 10) return 4;
    if (streak >= 6) return 3;
    if (streak >= 3) return 2;
    return 1;
  }

  function getMultiplierColor(mult) {
    if (mult >= 4) return '#FF3366';
    if (mult === 3) return '#FFE600';
    if (mult === 2) return '#00FF9D';
    return '#00F0FF';
  }

  function getShortName(name, fallback) {
    var raw = (name && String(name).trim()) || fallback || 'OYUNCU';
    if (raw.length > 7) return raw.slice(0, 7);
    return raw;
  }

  function getPlayerColor(pl, idx) {
    if (pl && pl.color) return pl.color;
    return PLAYER_FALLBACK_COLORS[idx % PLAYER_FALLBACK_COLORS.length];
  }

  // Crisp 32-bit symmetric pixel-stepped circle renderer (delegates to PixelArt.strokePixelCircle with fallback)
  function drawPixelCircle(ctx, cx, cy, radius, blockSize, color) {
    var r = Math.round(radius);
    if (r <= 1) return;
    var icx = Math.round(cx);
    var icy = Math.round(cy);
    var b = Math.max(2, Math.round(blockSize || 4));
    if (window.PixelArt && typeof window.PixelArt.strokePixelCircle === 'function') {
      window.PixelArt.strokePixelCircle(ctx, icx, icy, r, color, b);
      return;
    }
    var step = 2;
    var rGrid = Math.max(1, Math.round(r / step));
    var halfB = Math.floor(b / 2);

    ctx.fillStyle = color;
    var x = 0;
    var y = rGrid;
    var d = 1 - rGrid;

    while (x <= y) {
      var px = x * step;
      var py = y * step;
      ctx.fillRect(icx + px - halfB, icy + py - halfB, b, b);
      ctx.fillRect(icx - px - halfB, icy + py - halfB, b, b);
      ctx.fillRect(icx + px - halfB, icy - py - halfB, b, b);
      ctx.fillRect(icx - px - halfB, icy - py - halfB, b, b);
      if (x !== y) {
        ctx.fillRect(icx + py - halfB, icy + px - halfB, b, b);
        ctx.fillRect(icx - py - halfB, icy + px - halfB, b, b);
        ctx.fillRect(icx + py - halfB, icy - px - halfB, b, b);
        ctx.fillRect(icx - py - halfB, icy - px - halfB, b, b);
      }
      x += 1;
      if (d < 0) {
        d += 2 * x + 1;
      } else {
        y -= 1;
        d += 2 * (x - y) + 1;
      }
    }
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '#B366FF').replace('#', '');
    if (clean.length === 3) {
      clean = clean.charAt(0) + clean.charAt(0) + clean.charAt(1) + clean.charAt(1) + clean.charAt(2) + clean.charAt(2);
    }
    var num = parseInt(clean, 16);
    var r = (num >> 16) & 255;
    var g = (num >> 8) & 255;
    var b = num & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function getShapeObj(shapeType) {
    return SHAPE_MAP[shapeType] || SHAPES[0];
  }

  function getPulseStyleObj(pulseStyle) {
    return PULSE_STYLE_MAP[pulseStyle] || PULSE_STYLES[0];
  }

  // Evaluate normalized shrink curve so progress = 0 -> 0 and progress = 1.0 -> 1.0 EXACTLY
  function evalPulseCurve(pulseStyle, progress) {
    var p = progress < 0 ? 0 : progress;
    if (pulseStyle === 'surge') {
      return Math.pow(p, 1.85);
    }
    if (pulseStyle === 'heartbeat') {
      if (p <= 1.0) {
        return p + 0.08 * Math.sin(p * 4 * Math.PI);
      }
      return 1.0 + (p - 1.0) * 1.25;
    }
    return p;
  }

  function getShapeVertices(shapeType, cx, cy, radius, rotOffset) {
    var rot = rotOffset || 0;
    var r = Math.max(1, radius);
    var verts = [];
    var i, ang, rad;

    if (shapeType === 'diamond') {
      for (i = 0; i < 4; i++) {
        ang = -Math.PI / 2 + rot + i * (Math.PI / 2);
        verts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
    } else if (shapeType === 'hexagon') {
      for (i = 0; i < 6; i++) {
        ang = -Math.PI / 2 + rot + i * (Math.PI / 3);
        verts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
    } else if (shapeType === 'triangle') {
      for (i = 0; i < 3; i++) {
        ang = -Math.PI / 2 + rot + i * ((Math.PI * 2) / 3);
        verts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
    } else if (shapeType === 'square') {
      for (i = 0; i < 4; i++) {
        ang = -Math.PI / 4 + rot + i * (Math.PI / 2);
        verts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
      }
    } else if (shapeType === 'star') {
      for (i = 0; i < 10; i++) {
        ang = -Math.PI / 2 + rot + i * (Math.PI / 5);
        rad = (i % 2 === 0) ? r : r * 0.48;
        verts.push({ x: cx + Math.cos(ang) * rad, y: cy + Math.sin(ang) * rad });
      }
    }
    return verts;
  }

  function getPolyScanSpans(verts, scanY) {
    var xs = [];
    var n = verts.length;
    for (var i = 0; i < n; i++) {
      var a = verts[i];
      var b = verts[(i + 1) % n];
      if ((a.y <= scanY && b.y > scanY) || (b.y <= scanY && a.y > scanY)) {
        var t = (scanY - a.y) / (b.y - a.y);
        xs.push(a.x + t * (b.x - a.x));
      }
    }
    xs.sort(function (u, v) { return u - v; });
    var spans = [];
    for (var k = 0; k + 1 < xs.length; k += 2) {
      spans.push([xs[k], xs[k + 1]]);
    }
    return spans;
  }

  function subtractSpans(outerSpans, innerSpans) {
    var rem = outerSpans;
    for (var i = 0; i < innerSpans.length; i++) {
      var ix0 = innerSpans[i][0];
      var ix1 = innerSpans[i][1];
      var next = [];
      for (var j = 0; j < rem.length; j++) {
        var ox0 = rem[j][0];
        var ox1 = rem[j][1];
        if (ix1 <= ox0 || ix0 >= ox1) {
          next.push([ox0, ox1]);
        } else {
          if (ox0 < ix0) next.push([ox0, ix0]);
          if (ix1 < ox1) next.push([ix1, ox1]);
        }
      }
      rem = next;
    }
    return rem;
  }

  // Pixel-grid filled shape renderer (zero ctx.arc / zero anti-aliased vector fills)
  function fillPixelShape(ctx, shapeType, cx, cy, radius, color, rotOffset) {
    var r = Math.max(1, Math.round(radius));
    var icx = Math.round(cx);
    var icy = Math.round(cy);
    if (!shapeType || shapeType === 'circle') {
      paFillPixelCircle(ctx, icx, icy, r, color);
      return;
    }
    var verts = getShapeVertices(shapeType, icx, icy, r, rotOffset || 0);
    if (verts.length < 3) {
      paFillPixelCircle(ctx, icx, icy, r, color);
      return;
    }
    var s = (window.PixelArt && window.PixelArt.PIXEL_SCALE) || 2;
    var minY = Math.floor((icy - r) / s);
    var maxY = Math.ceil((icy + r) / s);
    ctx.fillStyle = color;
    for (var gy = minY; gy <= maxY; gy++) {
      var spans = getPolyScanSpans(verts, gy * s + s * 0.5);
      for (var k = 0; k < spans.length; k++) {
        var gx0 = Math.round(spans[k][0] / s);
        var gx1 = Math.round(spans[k][1] / s);
        if (gx1 > gx0) {
          ctx.fillRect(gx0 * s, gy * s, (gx1 - gx0) * s, s);
        }
      }
    }
  }

  // Pixel-grid hollow band between rInner and rOuter (zero overlap, crisp for all 6 shapes)
  function fillPixelShapeBand(ctx, shapeType, cx, cy, rInner, rOuter, color, rotOffset) {
    var icx = Math.round(cx);
    var icy = Math.round(cy);
    var rIn = Math.max(1, Math.round(rInner));
    var rOut = Math.max(rIn + 2, Math.round(rOuter));
    if (!shapeType || shapeType === 'circle') {
      var midR = Math.round((rIn + rOut) * 0.5);
      drawPixelCircle(ctx, icx, icy, midR, rOut - rIn, color);
      return;
    }
    var outerVerts = getShapeVertices(shapeType, icx, icy, rOut, rotOffset || 0);
    var innerVerts = getShapeVertices(shapeType, icx, icy, rIn, rotOffset || 0);
    if (outerVerts.length < 3) {
      var midFallback = Math.round((rIn + rOut) * 0.5);
      drawPixelCircle(ctx, icx, icy, midFallback, rOut - rIn, color);
      return;
    }
    var s = (window.PixelArt && window.PixelArt.PIXEL_SCALE) || 2;
    var minY = Math.floor((icy - rOut) / s);
    var maxY = Math.ceil((icy + rOut) / s);
    ctx.fillStyle = color;
    for (var gy = minY; gy <= maxY; gy++) {
      var scanY = gy * s + s * 0.5;
      var outSpans = getPolyScanSpans(outerVerts, scanY);
      if (outSpans.length === 0) continue;
      var inSpans = getPolyScanSpans(innerVerts, scanY);
      var diffSpans = inSpans.length > 0 ? subtractSpans(outSpans, inSpans) : outSpans;
      for (var k = 0; k < diffSpans.length; k++) {
        var gx0 = Math.round(diffSpans[k][0] / s);
        var gx1 = Math.round(diffSpans[k][1] / s);
        if (gx1 > gx0) {
          ctx.fillRect(gx0 * s, gy * s, (gx1 - gx0) * s, s);
        }
      }
    }
  }

  function drawPixelSegment(ctx, x0, y0, x1, y1, blockSize, color) {
    var b = Math.max(2, Math.round(blockSize || 4));
    if (window.PixelArt && typeof window.PixelArt.drawPixelLine === 'function') {
      window.PixelArt.drawPixelLine(ctx, Math.round(x0), Math.round(y0), Math.round(x1), Math.round(y1), color || ctx.fillStyle, b);
      return;
    }
    var step = 2;
    var halfB = Math.floor(b / 2);
    var gx0 = Math.round(x0 / step);
    var gy0 = Math.round(y0 / step);
    var gx1 = Math.round(x1 / step);
    var gy1 = Math.round(y1 / step);

    var dx = Math.abs(gx1 - gx0);
    var dy = Math.abs(gy1 - gy0);
    var sx = gx0 < gx1 ? 1 : -1;
    var sy = gy0 < gy1 ? 1 : -1;
    var err = dx - dy;

    if (color) ctx.fillStyle = color;
    while (true) {
      ctx.fillRect(gx0 * step - halfB, gy0 * step - halfB, b, b);
      if (gx0 === gx1 && gy0 === gy1) break;
      var e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        gx0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        gy0 += sy;
      }
    }
  }

  // Crisp pixel-stepped polygon helper for all 6 morphing shapes
  function drawPixelShape(ctx, shapeType, cx, cy, radius, blockSize, color, rotOffset) {
    var r = Math.round(radius);
    if (r <= 1) return;
    if (!shapeType || shapeType === 'circle') {
      drawPixelCircle(ctx, cx, cy, r, blockSize, color);
      return;
    }
    var verts = getShapeVertices(shapeType, cx, cy, r, rotOffset || 0);
    if (verts.length < 2) {
      drawPixelCircle(ctx, cx, cy, r, blockSize, color);
      return;
    }
    ctx.fillStyle = color;
    for (var i = 0; i < verts.length; i++) {
      var a = verts[i];
      var b = verts[(i + 1) % verts.length];
      drawPixelSegment(ctx, a.x, a.y, b.x, b.y, blockSize, color);
    }
  }

  function createInstance(api) {
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = !!api.isHost;
    var duration = typeof api.duration === 'number' && api.duration > 0 ? api.duration : GAME_DURATION;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var destroyed = false;
    var started = false;
    var elapsed = 0;
    var animTime = 0;
    var currentTimeLeft = duration;
    var lastLocalInputTime = -1;

    // Local active rhythm ring state
    var localRingCount = 0;
    var activeRing = null;
    var lastShapeKey = null;
    var lastPulseKey = null;

    // Visual feedback state
    var lastGrade = 'ready'; // 'ready' | 'perfect' | 'good' | 'miss'
    var lastGradeText = 'HAZIR!';
    var lastGradeSub = 'DOKUN & YAKALA';
    var lastGradeColor = '#00F0FF';
    var gradeFlash = 0;

    var screenFlash = 0;
    var screenFlashColor = '#FF3366';
    var corePulse = 0;
    var coreFlashColor = '#B366FF';
    var buttonPress = 0;
    var calloutText = '';
    var calloutColor = '#00FF9D';
    var calloutTimer = 0;
    var calloutMax = 0.55;

    // Stage particles, shockwaves & live EQ
    var shockRings = [];
    var sparks = [];
    var bgStars = [];
    var eqBars = [];
    var EQ_COUNT = 16;

    for (var s = 0; s < 26; s++) {
      bgStars.push({
        x: Math.floor(rng() * LOGICAL_W),
        y: Math.floor(rng() * LOGICAL_H),
        size: rng() > 0.72 ? 3 : 2,
        speed: 10 + rng() * 20,
        phase: rng() * Math.PI * 2,
        color: s % 3 === 0 ? '#B366FF' : (s % 3 === 1 ? '#00F0FF' : '#FFE600')
      });
    }

    for (var e = 0; e < EQ_COUNT; e++) {
      eqBars.push({
        level: 0.18 + rng() * 0.25,
        peak: 0.25,
        phase: e * 0.48
      });
    }

    // Per-player state map
    var states = {};

    function getShrinkDuration(t) {
      var progress = clamp((t || 0) / duration, 0, 1);
      return SHRINK_DUR_START - (SHRINK_DUR_START - SHRINK_DUR_END) * progress;
    }

    function createPlayerState(pl, idx) {
      var diffKey = (pl && pl.difficulty && BOT_PROFILES[pl.difficulty]) ? pl.difficulty : 'normal';
      return {
        id: pl.id,
        slotIndex: idx,
        isBot: !!pl.isBot,
        difficulty: diffKey,
        score: Number(pl.score) || 0,
        lastSeenApiScore: Number(pl.score) || 0,
        streak: 0,
        bestStreak: 0,
        mult: 1,
        ringCount: 0,
        perfects: 0,
        goods: 0,
        misses: 0,
        hitFlash: 0,
        hitFlashColor: '#00FF9D',
        scoreFlash: 0,
        scoreFlashColor: '#00FF9D',
        eqEnergy: 0.25,
        miniEq: [0.25, 0.4, 0.3, 0.45, 0.2],
        botTimer: 0.65 + rng() * 0.55
      };
    }

    function ensureState(playerId) {
      if (!playerId) return null;
      if (states[playerId]) return states[playerId];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          states[playerId] = createPlayerState(players[i], i);
          return states[playerId];
        }
      }
      return null;
    }

    function getLocalState() {
      var st = ensureState(localId);
      if (!st && players.length > 0) {
        st = ensureState(players[0].id);
      }
      return st;
    }

    function pickRandomExcluding(list, prevKey) {
      var candidates = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].key !== prevKey) {
          candidates.push(list[i]);
        }
      }
      if (candidates.length === 0) candidates = list;
      var idx = Math.floor(rng() * candidates.length);
      if (idx >= candidates.length) idx = candidates.length - 1;
      return candidates[idx];
    }

    function spawnNextRing() {
      localRingCount += 1;
      var isGolden = (localRingCount % GOLDEN_EVERY === 0);
      var shapeObj = pickRandomExcluding(SHAPES, lastShapeKey);
      var pulseObj = pickRandomExcluding(PULSE_STYLES, lastPulseKey);
      lastShapeKey = shapeObj.key;
      lastPulseKey = pulseObj.key;

      var baseDur = getShrinkDuration(elapsed);
      var shrinkDur = baseDur * pulseObj.durMult;
      activeRing = {
        index: localRingCount,
        r: R_START,
        prevR: R_START,
        progress: 0,
        maxCurved: 0,
        shrinkDur: shrinkDur,
        shapeType: shapeObj.key,
        pulseStyle: pulseObj.key,
        isGolden: isGolden,
        colorIndex: localRingCount % 2,
        age: 0
      };
    }

    function spawnShockRing(rStart, rEnd, color, thick, dur, shapeType) {
      shockRings.push({
        r: rStart,
        rStart: rStart,
        rEnd: rEnd,
        color: color,
        thick: thick || 4,
        life: dur || 0.36,
        maxLife: dur || 0.36,
        shapeType: shapeType || 'circle'
      });
      if (shockRings.length > 10) shockRings.shift();
    }

    function spawnRingSparks(radius, color, count) {
      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count + rng() * 0.35;
        var spd = 48 + rng() * 110;
        sparks.push({
          x: CORE_CX + Math.cos(ang) * radius,
          y: CORE_CY + Math.sin(ang) * radius,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: rng() > 0.45 ? 4 : 3,
          color: color,
          life: 0.24 + rng() * 0.24,
          maxLife: 0.48
        });
      }
      if (sparks.length > 70) {
        sparks.splice(0, sparks.length - 70);
      }
    }

    function boostEqualizer(strength, isMiss) {
      for (var i = 0; i < eqBars.length; i++) {
        var centerDist = Math.abs(i - (EQ_COUNT - 1) / 2) / ((EQ_COUNT - 1) / 2);
        var boost = strength * (1.0 - centerDist * 0.45) + rng() * 0.28;
        if (isMiss) {
          eqBars[i].level = Math.max(0.08, eqBars[i].level * 0.35);
        } else {
          eqBars[i].level = clamp(Math.max(eqBars[i].level, boost), 0.12, 1.0);
          if (eqBars[i].level > eqBars[i].peak) {
            eqBars[i].peak = eqBars[i].level;
          }
        }
      }
    }

    function syncPlayerScoreFromApi(playerId, st) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) {
          st.score = Number(players[i].score) || 0;
          st.lastSeenApiScore = st.score;
          return;
        }
      }
    }

    function triggerLocalBeatFeedback(grade, pts, isGolden, st, hitRadius, shapeType) {
      var popText = '';
      var popColor = '#00FF9D';
      var beatShape = shapeType || 'circle';

      if (grade === 'perfect') {
        lastGrade = 'perfect';
        lastGradeText = 'KUSURSUZ!';
        lastGradeColor = isGolden ? '#FFE600' : '#00FF9D';
        lastGradeSub = '+' + pts + (isGolden ? ' ALTIN!' : ' PUAN');
        gradeFlash = 1.0;

        corePulse = 1.0;
        coreFlashColor = lastGradeColor;
        calloutText = isGolden ? 'ALTIN KUSURSUZ!' : 'KUSURSUZ!';
        calloutColor = lastGradeColor;
        calloutTimer = calloutMax;

        screenFlash = isGolden ? 0.55 : 0.26;
        screenFlashColor = lastGradeColor;

        spawnShockRing(R_TARGET, R_TARGET + 66, lastGradeColor, 6, 0.38, beatShape);
        if (isGolden) {
          spawnShockRing(R_TARGET - 6, R_TARGET + 96, '#FF9933', 4, 0.48, beatShape);
        }
        spawnRingSparks(R_TARGET, lastGradeColor, isGolden ? 20 : 14);
        boostEqualizer(isGolden ? 1.0 : 0.88, false);

        popText = '+' + pts;
        popColor = lastGradeColor;

        if (typeof api.burst === 'function') {
          api.burst(CORE_CX, CORE_CY, lastGradeColor, isGolden ? 18 : 12);
        }
        if (typeof api.shake === 'function') {
          api.shake(isGolden ? 3.5 : 2.0);
        }
        if (api.sfx && typeof api.sfx.combo === 'function') {
          api.sfx.combo(Math.max(1, st.streak));
        }
      } else if (grade === 'good') {
        lastGrade = 'good';
        lastGradeText = '\u0130Y\u0130!';
        lastGradeColor = isGolden ? '#FFE600' : '#00F0FF';
        lastGradeSub = '+' + pts + (isGolden ? ' ALTIN!' : ' PUAN');
        gradeFlash = 0.85;

        corePulse = 0.78;
        coreFlashColor = lastGradeColor;
        calloutText = isGolden ? 'ALTIN \u0130Y\u0130!' : '\u0130Y\u0130!';
        calloutColor = lastGradeColor;
        calloutTimer = calloutMax;

        screenFlash = 0.16;
        screenFlashColor = lastGradeColor;

        spawnShockRing(hitRadius || R_TARGET, (hitRadius || R_TARGET) + 46, lastGradeColor, 4, 0.32, beatShape);
        spawnRingSparks(hitRadius || R_TARGET, lastGradeColor, isGolden ? 14 : 9);
        boostEqualizer(0.72, false);

        popText = '+' + pts;
        popColor = lastGradeColor;

        if (typeof api.burst === 'function') {
          api.burst(CORE_CX, CORE_CY, lastGradeColor, 8);
        }
        if (api.sfx && typeof api.sfx.good === 'function') {
          api.sfx.good();
        }
      } else {
        lastGrade = 'miss';
        lastGradeText = 'KA\u00c7TI!';
        lastGradeColor = '#FF3366';
        lastGradeSub = '-5 PUAN';
        gradeFlash = 1.0;

        corePulse = 0.65;
        coreFlashColor = '#FF3366';
        calloutText = 'KA\u00c7TI!';
        calloutColor = '#FF3366';
        calloutTimer = calloutMax;

        screenFlash = 0.65;
        screenFlashColor = '#FF3366';

        spawnShockRing(Math.max(24, hitRadius || R_TARGET), Math.max(10, (hitRadius || R_TARGET) - 18), '#FF3366', 4, 0.28, beatShape);
        spawnRingSparks(Math.max(28, hitRadius || R_TARGET), '#FF3366', 8);
        boostEqualizer(0.2, true);

        popText = '-5';
        popColor = '#FF3366';

        if (typeof api.shake === 'function') {
          api.shake(5);
        }
        if (api.sfx && typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
      }

      if (typeof api.popup === 'function' && popText) {
        api.popup(CORE_CX, CORE_CY - 44, popText, popColor);
      }
    }

    function applyPlayerCardFX(st, grade, isGolden) {
      if (!st) return;
      if (grade === 'perfect') {
        st.hitFlash = 0.34;
        st.hitFlashColor = isGolden ? '#FFE600' : '#00FF9D';
        st.scoreFlash = 0.34;
        st.scoreFlashColor = st.hitFlashColor;
        st.eqEnergy = 1.0;
      } else if (grade === 'good') {
        st.hitFlash = 0.26;
        st.hitFlashColor = isGolden ? '#FFE600' : '#00F0FF';
        st.scoreFlash = 0.26;
        st.scoreFlashColor = st.hitFlashColor;
        st.eqEnergy = 0.78;
      } else {
        st.hitFlash = 0.34;
        st.hitFlashColor = '#FF3366';
        st.scoreFlash = 0.34;
        st.scoreFlashColor = '#FF3366';
        st.eqEnergy = 0.14;
      }
    }

    function resolveLocalBeat(grade, isGolden, hitRadius) {
      var st = getLocalState();
      if (!st) return;

      st.ringCount += 1;
      var pts = 0;

      if (grade === 'perfect') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.perfects += 1;
        pts = PTS_PERFECT * st.mult * (isGolden ? 2 : 1);
      } else if (grade === 'good') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.goods += 1;
        pts = PTS_GOOD * st.mult * (isGolden ? 2 : 1);
      } else {
        st.streak = 0;
        st.mult = 1;
        st.misses += 1;
        pts = PTS_MISS;
      }

      var hitShape = activeRing ? activeRing.shapeType : 'circle';
      applyPlayerCardFX(st, grade, isGolden);
      triggerLocalBeatFeedback(grade, pts, isGolden, st, hitRadius, hitShape);

      if (isHost) {
        if (typeof api.addScore === 'function') {
          api.addScore(localId, pts);
        }
        syncPlayerScoreFromApi(localId, st);
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'beat', grade: grade, pts: pts });
        }
      } else {
        // Guest: report beat result to Host for authoritative scoring
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: 'beat', grade: grade, pts: pts });
        }
      }

      // Immediately spawn the next shrinking ring
      spawnNextRing();
    }

    function handleLocalTap() {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!activeRing) return;
      // Guard against duplicate hardware pointer/touch events within 70ms
      if (elapsed - lastLocalInputTime < 0.07) return;
      lastLocalInputTime = elapsed;

      buttonPress = 1.0;

      var r = activeRing.r;
      var dist = Math.abs(r - R_TARGET);
      var isGolden = activeRing.isGolden;

      if (dist <= PERFECT_WINDOW) {
        resolveLocalBeat('perfect', isGolden, r);
      } else if (dist <= GOOD_WINDOW) {
        resolveLocalBeat('good', isGolden, r);
      } else {
        // Too early tap -> -5 KACTI!
        resolveLocalBeat('miss', isGolden, r);
      }
    }

    function stepBotBeat(pl, st) {
      st.ringCount += 1;
      var isGolden = (st.ringCount % GOLDEN_EVERY === 0);
      var cfg = BOT_PROFILES[st.difficulty] || BOT_PROFILES.normal;
      var roll = rng();

      var grade = 'miss';
      var pts = PTS_MISS;

      if (roll < cfg.perfect) {
        grade = 'perfect';
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.perfects += 1;
        pts = PTS_PERFECT * st.mult * (isGolden ? 2 : 1);
      } else if (roll < cfg.perfect + cfg.good) {
        grade = 'good';
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.goods += 1;
        pts = PTS_GOOD * st.mult * (isGolden ? 2 : 1);
      } else {
        grade = 'miss';
        st.streak = 0;
        st.mult = 1;
        st.misses += 1;
        pts = PTS_MISS;
      }

      if (typeof api.addScore === 'function') {
        api.addScore(pl.id, pts);
      }
      syncPlayerScoreFromApi(pl.id, st);
      applyPlayerCardFX(st, grade, isGolden);
    }

    function isInsideTouchZone(x, y) {
      return x >= 10 && x <= 350 && y >= 80 && y <= 508;
    }

    // ==================== LIFECYCLE ====================

    function start() {
      started = true;
      elapsed = 0;
      currentTimeLeft = duration;
      lastLocalInputTime = -1;
      localRingCount = 0;
      lastShapeKey = null;
      lastPulseKey = null;
      lastGrade = 'ready';
      lastGradeText = 'HAZIR!';
      lastGradeSub = 'DOKUN & YAKALA';
      lastGradeColor = '#00F0FF';
      gradeFlash = 0;
      screenFlash = 0;
      corePulse = 0;
      buttonPress = 0;
      calloutTimer = 0;
      shockRings = [];
      sparks = [];

      for (var i = 0; i < players.length; i++) {
        states[players[i].id] = createPlayerState(players[i], i);
      }

      spawnNextRing();
    }

    function update(dt, timeLeft) {
      if (destroyed) return;
      var safeDt = Math.min(0.05, Math.max(0, dt || 0));
      animTime += safeDt;

      // Ambient pixel stars
      for (var b = 0; b < bgStars.length; b++) {
        var star = bgStars[b];
        star.y -= star.speed * safeDt;
        if (star.y < -4) {
          star.y = LOGICAL_H + 4;
          star.x = Math.floor(rng() * LOGICAL_W);
        }
      }

      if (!started) return;

      elapsed += safeDt;
      if (typeof timeLeft === 'number') {
        currentTimeLeft = clamp(timeLeft, 0, duration);
      } else {
        currentTimeLeft = Math.max(0, duration - elapsed);
      }

      // Decay visual timers
      if (buttonPress > 0) buttonPress = Math.max(0, buttonPress - safeDt * 7.2);
      if (gradeFlash > 0) gradeFlash = Math.max(0, gradeFlash - safeDt * 2.6);
      if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - safeDt * 2.2);
      if (corePulse > 0) corePulse = Math.max(0, corePulse - safeDt * 3.4);
      if (calloutTimer > 0) calloutTimer = Math.max(0, calloutTimer - safeDt);

      // Update active shrinking pulse using its rhythm curve (progress 0 -> 1.35, 1.0 == R_TARGET)
      if (currentTimeLeft > 0 && activeRing) {
        activeRing.prevR = activeRing.r;
        activeRing.age += safeDt;
        activeRing.progress += safeDt / activeRing.shrinkDur;

        var rawCurved = evalPulseCurve(activeRing.pulseStyle, activeRing.progress);
        if (activeRing.pulseStyle === 'heartbeat') {
          if (rawCurved < activeRing.maxCurved) {
            rawCurved = activeRing.maxCurved;
          } else {
            activeRing.maxCurved = rawCurved;
          }
        }
        activeRing.r = R_START - (R_START - R_TARGET) * rawCurved;

        // Passed through center target window without tap -> miss
        if (activeRing.r < R_MISS_LIMIT || activeRing.progress >= 1.35) {
          resolveLocalBeat('miss', activeRing.isGolden, activeRing.r);
        }
      }

      // Update equalizer bars
      var beatOsc = 0.5 + 0.5 * Math.sin(animTime * 8.5);
      for (var e = 0; e < eqBars.length; e++) {
        var bar = eqBars[e];
        var idleTarget = 0.14 + 0.18 * (0.5 + 0.5 * Math.sin(animTime * 5.2 + bar.phase)) * (0.7 + 0.3 * beatOsc);
        if (bar.level > idleTarget) {
          bar.level = Math.max(idleTarget, bar.level - safeDt * 1.9);
        } else {
          bar.level += (idleTarget - bar.level) * Math.min(1, safeDt * 10);
        }
        if (bar.peak > bar.level) {
          bar.peak = Math.max(bar.level, bar.peak - safeDt * 0.75);
        } else {
          bar.peak = bar.level;
        }
      }

      // Update expanding shock rings
      for (var r = shockRings.length - 1; r >= 0; r--) {
        var sr = shockRings[r];
        sr.life -= safeDt;
        var prog = 1 - Math.max(0, sr.life / sr.maxLife);
        sr.r = sr.rStart + (sr.rEnd - sr.rStart) * prog;
        if (sr.life <= 0) shockRings.splice(r, 1);
      }

      // Update sparks
      for (var sp = sparks.length - 1; sp >= 0; sp--) {
        var pt = sparks[sp];
        pt.life -= safeDt;
        pt.x += pt.vx * safeDt;
        pt.y += pt.vy * safeDt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        if (pt.life <= 0) sparks.splice(sp, 1);
      }

      // Update all players (score sync, mini-EQ animation, bot AI on Host)
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        if (!st) continue;
        st.slotIndex = i;

        // Reconcile score from authoritative api.players
        var apiScore = Number(pl.score) || 0;
        if (apiScore !== st.lastSeenApiScore) {
          var diff = apiScore - st.lastSeenApiScore;
          st.score = apiScore;
          if (!isHost && pl.id !== localId) {
            if (diff > 0) {
              if (st.hitFlash <= 0.05) {
                st.streak += 1;
                if (st.streak > st.bestStreak) st.bestStreak = st.streak;
                st.mult = getMultiplier(st.streak);
                applyPlayerCardFX(st, diff >= 20 ? 'perfect' : 'good', diff >= 40);
              }
            } else if (diff < 0) {
              st.streak = 0;
              st.mult = 1;
              applyPlayerCardFX(st, 'miss', false);
            }
          }
          st.lastSeenApiScore = apiScore;
        }

        // Decay card flashes & animate mini-EQ bars
        if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - safeDt);
        if (st.scoreFlash > 0) st.scoreFlash = Math.max(0, st.scoreFlash - safeDt);
        if (st.eqEnergy > 0.22) {
          st.eqEnergy = Math.max(0.22, st.eqEnergy - safeDt * 1.65);
        }
        for (var m = 0; m < st.miniEq.length; m++) {
          var wave = 0.5 + 0.5 * Math.sin(animTime * (7 + m * 1.3) + i * 1.7 + m);
          var targetMini = clamp(st.eqEnergy * (0.45 + 0.55 * wave), 0.12, 1.0);
          st.miniEq[m] += (targetMini - st.miniEq[m]) * Math.min(1, safeDt * 14);
        }

        // Bot AI execution (Host authoritative)
        if (isHost && pl.isBot && currentTimeLeft > 0) {
          st.botTimer -= safeDt;
          if (st.botTimer <= 0) {
            stepBotBeat(pl, st);
            var cycle = getShrinkDuration(elapsed);
            st.botTimer += cycle + (rng() * 0.10 - 0.03);
            if (st.botTimer < 0.35) st.botTimer = cycle;
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (playerId && playerId !== localId) return;
      if (isInsideTouchZone(x, y)) {
        handleLocalTap();
      }
    }

    function onRemoteAction(playerId, action) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (!action || action.type !== 'beat') return;
      if (!playerId || playerId === localId) return;

      var st = ensureState(playerId);
      if (!st) return;

      var grade = action.grade === 'perfect'
        ? 'perfect'
        : (action.grade === 'good' ? 'good' : 'miss');

      st.ringCount += 1;
      var isGolden = (st.ringCount % GOLDEN_EVERY === 0);

      if (grade === 'perfect') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.perfects += 1;
      } else if (grade === 'good') {
        st.streak += 1;
        if (st.streak > st.bestStreak) st.bestStreak = st.streak;
        st.mult = getMultiplier(st.streak);
        st.goods += 1;
      } else {
        st.streak = 0;
        st.mult = 1;
        st.misses += 1;
      }

      applyPlayerCardFX(st, grade, isGolden);

      if (isHost) {
        var pts;
        if (typeof action.pts === 'number' && isFinite(action.pts)) {
          pts = Math.round(clamp(action.pts, PTS_MISS, PTS_PERFECT * 4 * 2));
        } else if (grade === 'perfect') {
          pts = PTS_PERFECT * st.mult * (isGolden ? 2 : 1);
        } else if (grade === 'good') {
          pts = PTS_GOOD * st.mult * (isGolden ? 2 : 1);
        } else {
          pts = PTS_MISS;
        }

        if (typeof api.addScore === 'function') {
          api.addScore(playerId, pts);
        }
        syncPlayerScoreFromApi(playerId, st);
      }
    }

    function onKeyDown(key) {
      if (destroyed || !started || currentTimeLeft <= 0) return;
      if (key === ' ' || key === 'Space' || key === 'Spacebar' || key === 'Enter') {
        handleLocalTap();
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx, isGoldenActive) {
      // 4x4 Bayer dithered vertical backdrop (zero linear gradients)
      var topCol = isGoldenActive ? '#221736' : '#121024';
      var midCol = isGoldenActive ? '#251E42' : '#1B1936';
      var botCol = '#121024';
      paFillDitherBand(ctx, 0, 0, LOGICAL_W, 220, topCol, midCol);
      ctx.fillStyle = midCol;
      ctx.fillRect(0, 220, LOGICAL_W, 200);
      paFillDitherBand(ctx, 0, 420, LOGICAL_W, LOGICAL_H - 420, midCol, botCol);

      // Subtle tiled retro pixel grid texture
      ctx.save();
      ctx.globalAlpha = 0.22;
      paFillTileTexture(ctx, 0, 0, LOGICAL_W, LOGICAL_H, 'grid');
      ctx.restore();

      // Floating neon pixel stars
      for (var i = 0; i < bgStars.length; i++) {
        var st = bgStars[i];
        var alpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(animTime * 3.4 + st.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = st.color;
        ctx.fillRect(Math.round(st.x), Math.round(st.y), st.size, st.size);
        ctx.restore();
      }
    }

    function renderTopBand(ctx, localSt) {
      var mult = localSt ? localSt.mult : 1;
      var streak = localSt ? localSt.streak : 0;
      var multCol = getMultiplierColor(mult);

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#161932', '#3B4275', '#090A14');

      // Sub-panel 1: Multiplier (x1 -> x2 -> x3 -> x4)
      var mX = 18;
      var mY = 16;
      var mW = 94;
      var mH = 52;
      drawBox(ctx, mX, mY, mW, mH, '#101226', mult > 1 ? multCol : '#2E345E', null);
      drawText(ctx, '\u00c7ARPAN', mX + mW / 2, mY + 5, 9, '#9AA6D6', 'center', '#0B0C18');
      drawText(ctx, 'x' + mult, mX + mW / 2, mY + 18, 20, multCol, 'center', '#0B0C18');

      // Progress pips for next multiplier tier (3, 6, 10)
      var nextNeed = mult === 1 ? 3 : (mult === 2 ? 3 : (mult === 3 ? 4 : 4));
      var curInTier = mult === 1 ? streak : (mult === 2 ? streak - 3 : (mult === 3 ? streak - 6 : 4));
      var pipW = Math.floor((mW - 18 - (nextNeed - 1) * 4) / nextNeed);
      var pipStartX = mX + 9;
      for (var p = 0; p < nextNeed; p++) {
        var filled = mult >= 4 || p < curInTier;
        ctx.fillStyle = filled ? multCol : '#252B4D';
        ctx.fillRect(pipStartX + p * (pipW + 4), mY + 42, pipW, 5);
      }

      // Sub-panel 2: Last Hit Grade (KUSURSUZ! / IYI! / KACTI!)
      var gX = 118;
      var gY = 16;
      var gW = 124;
      var gH = 52;
      var gradeFill = gradeFlash > 0.25 ? '#231F44' : '#101226';
      var gradeBorder = lastGrade === 'ready' ? '#4C3E7A' : lastGradeColor;
      drawBox(ctx, gX, gY, gW, gH, gradeFill, gradeBorder, null);
      drawText(ctx, 'SON VURU\u015e', gX + gW / 2, gY + 5, 9, '#9AA6D6', 'center', '#0B0C18');

      var gSize = gradeFlash > 0.5 ? 14 : 13;
      drawText(ctx, lastGradeText, gX + gW / 2, gY + 19, gSize, lastGradeColor, 'center', '#0B0C18');
      drawText(ctx, lastGradeSub, gX + gW / 2, gY + 37, 9, '#D8E0FF', 'center', '#0B0C18');

      // Sub-panel 3: Streak (SERI)
      var sX = 248;
      var sY = 16;
      var sW = 94;
      var sH = 52;
      var streakCol = streak >= 10 ? '#FF3366' : (streak >= 6 ? '#FFE600' : (streak >= 3 ? '#00FF9D' : '#00F0FF'));
      drawBox(ctx, sX, sY, sW, sH, '#101226', streak >= 3 ? streakCol : '#2E345E', null);
      drawText(ctx, 'SER\u0130', sX + sW / 2, sY + 5, 9, '#9AA6D6', 'center', '#0B0C18');

      if (streak >= 3) {
        drawSprite(ctx, SPRITE_FLAME, sX + 10, sY + 19, 2);
      }
      drawText(
        ctx,
        String(streak),
        streak >= 3 ? sX + sW / 2 + 6 : sX + sW / 2,
        sY + 18,
        20,
        streakCol,
        'center',
        '#0B0C18'
      );
      var bestVal = localSt ? localSt.bestStreak : 0;
      drawText(ctx, 'EN \u0130Y\u0130:' + bestVal, sX + sW / 2, sY + 41, 8, '#8E99C7', 'center', '#0B0C18');
    }

    function renderEqualizer(ctx) {
      var barW = 14;
      var barGap = 6;
      var totalW = EQ_COUNT * barW + (EQ_COUNT - 1) * barGap;
      var startX = Math.round(CORE_CX - totalW / 2);
      var baseY = ARENA_Y + ARENA_H - 6;
      var maxH = 38;
      var segH = 4;
      var segGap = 2;

      for (var i = 0; i < EQ_COUNT; i++) {
        var bx = startX + i * (barW + barGap);
        var bar = eqBars[i];
        var hPx = Math.round(bar.level * maxH);
        var segCount = Math.max(1, Math.floor(hPx / (segH + segGap)));
        var maxSegs = Math.floor(maxH / (segH + segGap));

        for (var s = 0; s < segCount; s++) {
          var sy = baseY - (s + 1) * (segH + segGap);
          var ratio = s / Math.max(1, maxSegs - 1);
          var activeShapeCol = activeRing ? getShapeObj(activeRing.shapeType).color : '#B366FF';
          var segColor = activeShapeCol;
          if (screenFlash > 0.25 && screenFlashColor === '#FF3366') {
            segColor = '#FF3366';
          } else if (activeRing && activeRing.isGolden) {
            segColor = ratio > 0.65 ? '#FFFCE0' : (ratio > 0.35 ? '#FFE600' : '#FF9933');
          } else if (ratio > 0.7) {
            segColor = '#00FF9D';
          } else if (ratio > 0.35) {
            segColor = '#00F0FF';
          }
          ctx.fillStyle = segColor;
          ctx.fillRect(bx, sy, barW, segH);
        }

        // Peak pixel cap
        var peakSeg = Math.min(maxSegs, Math.floor((bar.peak * maxH) / (segH + segGap)));
        var peakY = baseY - (peakSeg + 1) * (segH + segGap);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(bx, peakY + 2, barW, 2);
      }
    }

    function renderTargetZone(ctx, inPerfect, inGood, isGolden, shapeObj) {
      var shapeType = shapeObj ? shapeObj.key : 'circle';
      var shapeCol = shapeObj ? shapeObj.color : '#B366FF';

      // Crosshair laser guide rails inside arena
      ctx.fillStyle = hexToRgba(isGolden ? '#FFE600' : shapeCol, 0.14);
      ctx.fillRect(CORE_CX - 1, ARENA_Y + 46, 2, ARENA_H - 94);
      ctx.fillRect(ARENA_X + 16, CORE_CY - 1, ARENA_W - 32, 2);

      // Subtle outer reference shape at R_START
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, R_START, 2, isGolden ? '#FFE600' : shapeCol, 0);
      ctx.restore();

      // 4x4 Bayer radial dither stage glow behind target zone
      paFillDitherRadial(
        ctx,
        CORE_CX,
        CORE_CY,
        R_TARGET + 26,
        isGolden ? '#FFE600' : (inPerfect ? '#00FF9D' : shapeCol),
        inPerfect ? 0.26 : 0.14
      );

      // +-10px bright neon target band around R_TARGET (42px .. 62px) in active shape
      var bandFillCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? (isGolden ? '#FF9933' : shapeCol) : (isGolden ? '#FFE600' : shapeCol));
      var bandAlpha = inPerfect ? 0.28 : (inGood ? 0.21 : 0.13);
      ctx.save();
      ctx.globalAlpha = bandAlpha;
      fillPixelShapeBand(ctx, shapeType, CORE_CX, CORE_CY, R_TARGET - R_BAND_HALF, R_TARGET + R_BAND_HALF, bandFillCol, 0);
      ctx.restore();

      // Outer and inner +-10px band borders (pixel-stepped polygons)
      var bandEdgeCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? '#00F0FF' : shapeCol);
      ctx.save();
      ctx.globalAlpha = inPerfect ? 0.88 : 0.45;
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, R_TARGET + R_BAND_HALF, 2, bandEdgeCol, 0);
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, R_TARGET - R_BAND_HALF, 2, bandEdgeCol, 0);
      ctx.restore();

      // Fixed crisp pixel target frame at R_TARGET = 52px
      var targetCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? '#00F0FF' : '#FFFFFF');
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, R_TARGET, 6, '#0B0C18', 0);
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, R_TARGET, 4, targetCol, 0);

      // 4 directional pixel alignment notches (Top, Bottom, Left, Right)
      var notchCol = inPerfect
        ? (isGolden ? '#FFE600' : '#00FF9D')
        : (inGood ? '#00F0FF' : shapeCol);

      // Top notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX - 6, CORE_CY - R_TARGET - 15, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX - 4, CORE_CY - R_TARGET - 13, 8, 4);
      ctx.fillRect(CORE_CX - 2, CORE_CY - R_TARGET - 9, 4, 4);

      // Bottom notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX - 6, CORE_CY + R_TARGET + 3, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX - 2, CORE_CY + R_TARGET + 5, 4, 4);
      ctx.fillRect(CORE_CX - 4, CORE_CY + R_TARGET + 9, 8, 4);

      // Left notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX - R_TARGET - 15, CORE_CY - 6, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX - R_TARGET - 13, CORE_CY - 4, 4, 8);
      ctx.fillRect(CORE_CX - R_TARGET - 9, CORE_CY - 2, 4, 4);

      // Right notch
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(CORE_CX + R_TARGET + 3, CORE_CY - 6, 12, 12);
      ctx.fillStyle = notchCol;
      ctx.fillRect(CORE_CX + R_TARGET + 5, CORE_CY - 2, 4, 4);
      ctx.fillRect(CORE_CX + R_TARGET + 9, CORE_CY - 4, 4, 8);
    }

    function renderCenterCore(ctx, isGolden, inPerfect, shapeObj) {
      var shapeType = shapeObj ? shapeObj.key : 'circle';
      var shapeCol = shapeObj ? shapeObj.color : '#B366FF';
      var beatScale = 1 + 0.08 * Math.sin(animTime * 8.5) + corePulse * 0.22;
      var coreR = Math.round(28 * beatScale);

      var borderCol = corePulse > 0.2
        ? coreFlashColor
        : (isGolden ? '#FFE600' : (inPerfect ? '#00FF9D' : shapeCol));
      var fillCol = isGolden ? '#2B2214' : '#161836';

      // Stepped deep purple-navy contact shadow under core emblem
      paDrawContactShadow(ctx, CORE_CX, CORE_CY + coreR + 3, Math.round(coreR * 0.72), 5);

      // Morphing geometric core emblem backing (pixel drop shadow + dark neon fill)
      fillPixelShape(ctx, shapeType, CORE_CX + 2, CORE_CY + 3, coreR + 2, '#121024', 0);
      fillPixelShape(ctx, shapeType, CORE_CX, CORE_CY, coreR, fillCol, 0);

      // Inner geometric emblem halo in the active shape
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, Math.round(coreR * 0.68), 2, isGolden ? '#FFE600' : shapeCol, 0);
      ctx.restore();

      // Crisp 32-bit pixel outline for the morphing core shape
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, coreR, 6, '#0B0C18', 0);
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, coreR, 4, borderCol, 0);

      // Music note sprite centered inside geometric core emblem
      var sprite = isGolden ? SPRITE_NOTE_GOLD : SPRITE_NOTE;
      var sprScale = 2;
      drawSprite(ctx, sprite, CORE_CX - 12, CORE_CY - 12, sprScale);
    }

    function renderShrinkingRing(ctx, shapeObj) {
      if (!activeRing) return;
      var r = activeRing.r;
      var isGolden = activeRing.isGolden;
      var shapeType = activeRing.shapeType || (shapeObj ? shapeObj.key : 'circle');
      var sObj = shapeObj || getShapeObj(shapeType);

      var mainColor = isGolden ? '#FFE600' : sObj.color;
      var innerColor = isGolden ? '#FFFCE0' : sObj.innerColor;

      // Faint trailing echo polygon just outside current radius for crisp motion clarity
      var trailR = Math.min(R_START, Math.max(r + 6, activeRing.prevR));
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, trailR, 4, mainColor, 0);
      ctx.restore();

      // Main dark pixel outline + neon polygon pulse + inner bright core
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, r, 10, '#0B0C18', 0);
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, r, 6, mainColor, 0);
      drawPixelShape(ctx, shapeType, CORE_CX, CORE_CY, r, 2, innerColor, 0);

      // Orbiting / vertex sparkles on Golden Pulse
      if (isGolden) {
        if (shapeType === 'circle') {
          for (var k = 0; k < 4; k++) {
            var ang = animTime * 3.6 + (Math.PI / 2) * k;
            var sx = Math.round(CORE_CX + Math.cos(ang) * r) - 7;
            var sy = Math.round(CORE_CY + Math.sin(ang) * r) - 7;
            drawSprite(ctx, SPRITE_STAR, sx, sy, 2);
          }
        } else {
          var verts = getShapeVertices(shapeType, CORE_CX, CORE_CY, r, 0);
          var stepV = shapeType === 'star' ? 2 : 1;
          for (var v = 0; v < verts.length; v += stepV) {
            drawSprite(ctx, SPRITE_STAR, Math.round(verts[v].x) - 7, Math.round(verts[v].y) - 7, 2);
          }
        }
      }
    }

    function renderBeatBadge(ctx, shapeObj, pulseObj, isGolden) {
      var badgeW = 256;
      var badgeH = 20;
      var badgeX = Math.round(CORE_CX - badgeW / 2);
      var badgeY = ARENA_Y + 23;
      var borderCol = isGolden ? '#FFE600' : shapeObj.color;
      var labelStr = shapeObj.icon + ' ' + shapeObj.label + '  \u2022  ' + pulseObj.label;

      drawBox(ctx, badgeX, badgeY, badgeW, badgeH, '#0D0F24', borderCol, '#070812');

      // Pixel side pips
      ctx.fillStyle = borderCol;
      ctx.fillRect(badgeX + 6, badgeY + 8, 4, 4);
      ctx.fillRect(badgeX + badgeW - 10, badgeY + 8, 4, 4);

      drawText(
        ctx,
        labelStr,
        CORE_CX,
        badgeY + 6,
        9,
        isGolden ? '#FFE600' : '#FFFFFF',
        'center',
        '#0B0C18'
      );
    }

    function renderArena(ctx) {
      var isGolden = !!(activeRing && activeRing.isGolden);
      var shapeObj = getShapeObj(activeRing ? activeRing.shapeType : 'circle');
      var pulseObj = getPulseStyleObj(activeRing ? activeRing.pulseStyle : 'standard');
      var dist = activeRing ? Math.abs(activeRing.r - R_TARGET) : 999;
      var inPerfect = dist <= PERFECT_WINDOW;
      var inGood = dist <= GOOD_WINDOW;

      var arenaBorder = isGolden
        ? '#FFE600'
        : (inPerfect ? '#00FF9D' : shapeObj.color);

      drawBox(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, '#13152B', arenaBorder, '#090A14');

      // Top status strip inside arena
      var ringNumStr = 'NABIZ #' + (activeRing ? activeRing.index : 1);
      drawText(ctx, ringNumStr, ARENA_X + 10, ARENA_Y + 8, 9, '#9AA6D6', 'left', '#0B0C18');

      if (isGolden) {
        var blink = Math.sin(animTime * 14) > -0.2;
        drawText(
          ctx,
          '\u2605 ALTIN NABIZ x2!',
          ARENA_X + ARENA_W - 10,
          ARENA_Y + 8,
          10,
          blink ? '#FFE600' : '#FF9933',
          'right',
          '#0B0C18'
        );
      } else {
        var toGold = GOLDEN_EVERY - (localRingCount % GOLDEN_EVERY);
        drawText(
          ctx,
          'ALTIN: ' + toGold,
          ARENA_X + ARENA_W - 10,
          ARENA_Y + 8,
          9,
          '#FFE600',
          'right',
          '#0B0C18'
        );
      }

      // Live pixel equalizer along arena floor (behind shrinking shape)
      renderEqualizer(ctx);

      // Fixed target frame, +-10px glow band & 4 alignment notches in active shape
      renderTargetZone(ctx, inPerfect, inGood, isGolden, shapeObj);

      // Expanding hit shockwaves in their beat's shape
      for (var i = 0; i < shockRings.length; i++) {
        var sr = shockRings[i];
        var alpha = clamp(sr.life / sr.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha * 0.9;
        drawPixelShape(ctx, sr.shapeType || 'circle', CORE_CX, CORE_CY, sr.r, sr.thick, sr.color, 0);
        ctx.restore();
      }

      // Active shrinking neon pixel polygon pulse
      renderShrinkingRing(ctx, shapeObj);

      // Center 32-bit morphing geometric rhythm core
      renderCenterCore(ctx, isGolden, inPerfect, shapeObj);

      // Sleek active shape + pulse style badge above arena center
      renderBeatBadge(ctx, shapeObj, pulseObj, isGolden);

      // Pixel sparks
      for (var p = 0; p < sparks.length; p++) {
        var pt = sparks[p];
        var pAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = pAlpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size / 2), Math.round(pt.y - pt.size / 2), pt.size, pt.size);
        ctx.restore();
      }

      // Floating hit callout inside arena (well above numeric popup, below beat badge)
      if (calloutTimer > 0 && calloutText) {
        var prog = 1 - calloutTimer / calloutMax;
        var cy = Math.round(CORE_CY - 88 - prog * 12);
        ctx.save();
        ctx.globalAlpha = clamp(calloutTimer / (calloutMax * 0.45), 0, 1);
        drawText(ctx, calloutText, CORE_CX, cy, 13, calloutColor, 'center', '#0B0C18');
        ctx.restore();
      }
    }

    function renderActionButton(ctx) {
      var isGolden = !!(activeRing && activeRing.isGolden);
      var dist = activeRing ? Math.abs(activeRing.r - R_TARGET) : 999;
      var inPerfect = dist <= PERFECT_WINDOW;
      var inGood = dist <= GOOD_WINDOW;

      var pressOffset = Math.round(buttonPress * 5);

      var btnFill = '#2E1B5E';
      var btnBorder = '#B366FF';
      var btnHighlight = '#D6A6FF';
      var labelColor = '#FFFFFF';

      if (isGolden) {
        btnFill = inPerfect ? '#664B00' : '#4A3408';
        btnBorder = '#FFE600';
        btnHighlight = '#FFF8B0';
        labelColor = '#FFE600';
      } else if (inPerfect) {
        btnFill = '#0F4D3A';
        btnBorder = '#00FF9D';
        btnHighlight = '#A8FFE0';
        labelColor = '#00FF9D';
      } else if (inGood) {
        btnFill = '#123F58';
        btnBorder = '#00F0FF';
        btnHighlight = '#B8F9FF';
        labelColor = '#FFFFFF';
      }

      // Deep 3D pixel button shadow base
      drawBox(ctx, BTN_X, BTN_Y + 6, BTN_W, BTN_H - 6, '#090A14', '#1E2242', null);

      // Pressable button top face
      var faceY = BTN_Y + pressOffset;
      var faceH = BTN_H - 6;
      drawBox(ctx, BTN_X, faceY, BTN_W, faceH, btnFill, btnBorder, null);

      // Top pixel bevel highlight bar
      ctx.fillStyle = btnHighlight;
      ctx.fillRect(BTN_X + 6, faceY + 4, BTN_W - 12, 3);

      // Side pixel accent bars
      ctx.fillStyle = btnBorder;
      ctx.fillRect(BTN_X + 8, faceY + 18, 6, faceH - 36);
      ctx.fillRect(BTN_X + BTN_W - 14, faceY + 18, 6, faceH - 36);

      // Main CTA text
      drawText(
        ctx,
        '\u266a NABZI YAKALA!',
        BTN_X + BTN_W / 2,
        faceY + 20,
        18,
        labelColor,
        'center',
        '#0B0C18'
      );

      // Sub-prompt text
      var subLabel = isGolden
        ? '\u2605 ALTIN HALKA: 2 KAT PUAN! \u2605'
        : 'DOKUN  \u2022  BO\u015eLUK / ENTER';
      var subColor = isGolden ? '#FFE600' : '#B9C4F0';
      drawText(
        ctx,
        subLabel,
        BTN_X + BTN_W / 2,
        faceY + 51,
        10,
        subColor,
        'center',
        '#0B0C18'
      );
    }

    function renderPlayerCards(ctx) {
      // Compute rank ordering by live score
      var sortedIds = [];
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var st = ensureState(pl.id);
        sortedIds.push({
          id: pl.id,
          score: st ? st.score : (Number(pl.score) || 0),
          idx: i
        });
      }
      sortedIds.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.idx - b.idx;
      });
      var rankMap = {};
      for (var r = 0; r < sortedIds.length; r++) {
        rankMap[sortedIds[r].id] = r + 1;
      }

      var count = Math.min(4, players.length);
      for (var c = 0; c < count; c++) {
        var p = players[c];
        var pst = ensureState(p.id);
        if (!pst) continue;

        var cx = CARD_START_X + c * (CARD_W + CARD_GAP);
        var cy = CARDS_Y;
        var centerX = cx + CARD_W / 2;
        var isLocal = p.id === localId;
        var rank = rankMap[p.id] || (c + 1);
        var multCol = getMultiplierColor(pst.mult);
        var pCol = getPlayerColor(p, c);

        var cardBorder = pst.hitFlash > 0
          ? pst.hitFlashColor
          : (isLocal ? '#FFE600' : '#353C6E');
        var cardFill = isLocal ? '#1D1E42' : '#151830';

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardFill, cardBorder, '#090A14');

        // Top row: Rank / Crown on left + Multiplier pill on right
        if (rank === 1 && pst.score > 0) {
          drawSprite(ctx, SPRITE_CROWN, cx + 6, cy + 5, 1.5);
        } else {
          drawText(ctx, '#' + rank, cx + 7, cy + 11, 9, '#9AA6D6', 'left', '#0B0C18');
        }

        // Multiplier badge pill (x1..x4)
        var pillX = cx + CARD_W - 28;
        var pillY = cy + 5;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(pillX, pillY, 23, 13);
        ctx.fillStyle = multCol;
        ctx.fillRect(pillX + 1, pillY + 1, 21, 11);
        drawText(ctx, 'x' + pst.mult, pillX + 12, pillY + 7, 9, '#0B0C18', 'center', null);

        // Player Avatar
        var avSize = 28;
        var avX = Math.round(centerX - avSize / 2);
        var avY = cy + 21;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, typeof p.avatarId === 'number' ? p.avatarId : c, avX, avY, avSize);
        } else {
          ctx.fillStyle = pCol;
          ctx.fillRect(avX, avY, avSize, avSize);
        }

        // Player name
        var displayName = getShortName(p.name, isLocal ? 'SEN' : ('BOT' + (c + 1)));
        drawText(
          ctx,
          displayName,
          centerX,
          cy + 53,
          9,
          isLocal ? '#FFE600' : '#E2E8FF',
          'center',
          '#0B0C18'
        );

        // Mini pixel equalizer bar (5 columns)
        var miniBaseY = cy + 82;
        var miniMaxH = 14;
        var miniBarW = 8;
        var miniGap = 3;
        var miniStartX = Math.round(centerX - (5 * miniBarW + 4 * miniGap) / 2);
        ctx.fillStyle = '#0D0F22';
        ctx.fillRect(miniStartX - 2, miniBaseY - miniMaxH - 2, 5 * miniBarW + 4 * miniGap + 4, miniMaxH + 4);

        for (var m = 0; m < 5; m++) {
          var mh = Math.max(2, Math.round(pst.miniEq[m] * miniMaxH));
          var mx = miniStartX + m * (miniBarW + miniGap);
          var barCol = pst.hitFlash > 0 ? pst.hitFlashColor : (m === 2 ? multCol : pCol);
          ctx.fillStyle = barCol;
          ctx.fillRect(mx, miniBaseY - mh, miniBarW, mh);
        }

        // Live Score
        var scoreColor = pst.scoreFlash > 0 ? pst.scoreFlashColor : '#FFFFFF';
        drawText(
          ctx,
          String(pst.score),
          centerX,
          cy + 89,
          14,
          scoreColor,
          'center',
          '#0B0C18'
        );
      }
    }

    function render(ctx) {
      if (destroyed || !ctx) return;
      paEnforceCrisp(ctx);

      var localSt = getLocalState();
      var isGoldenActive = !!(activeRing && activeRing.isGolden);

      renderBackground(ctx, isGoldenActive);
      renderTopBand(ctx, localSt);
      renderArena(ctx);
      renderActionButton(ctx);
      renderPlayerCards(ctx);

      // Full-screen subtle neon/red flash overlay on hits & misses
      if (screenFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = screenFlash * 0.24;
        ctx.fillStyle = screenFlashColor;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
        ctx.restore();
      }
    }

    function destroy() {
      destroyed = true;
      activeRing = null;
      shockRings = [];
      sparks = [];
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onRemoteAction: onRemoteAction,
      onKeyDown: onKeyDown,
      destroy: destroy
    };
  }

  if (window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: GAME_ID,
      number: GAME_NUMBER,
      title: GAME_TITLE,
      genre: GAME_GENRE,
      duration: GAME_DURATION,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
