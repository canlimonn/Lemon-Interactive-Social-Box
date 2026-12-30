/* Lemon Interactive - Social Box
 * Centralized Indie Pixel Art Visual Engine (pixel_engine.js)
 * Rules enforced:
 *  1) Fixed PIXEL_SCALE = 2 virtual grid (no mixels), integer Math.round() snapping, imageSmoothingEnabled = false
 *  2) Zero arc(), ellipse(), createLinearGradient(), createRadialGradient(), shadowBlur, or pure #000000
 *  3) 32-color hue-shifted master palette (8 material ramps x 4 steps) + selective top-left outlines
 *  4) Top-left directional lighting (1px rim bevel), 4x4 Bayer dithering, tile textures, stepped elliptical contact shadows
 *  5) Offscreen canvas sprite baking (string matrix -> cached canvas) with 4-frame idle animation & white hit-flash
 *  6) Notched-corner pixel UI frames (drawNotchedBox)
 */
(function () {
  'use strict';

  var PIXEL_SCALE = 2;

  // Master 32-Color Hue-Shifted Palette (8 material ramps x 4 steps = 32 colors)
  // Shadows shift cool (navy/indigo/plum/teal), Highlights shift warm (cream/gold/peach/ice)
  var RAMPS = {
    slate:  { outline: '#121024', shadow: '#1B1936', base: '#27264D', highlight: '#42467A' },
    steel:  { outline: '#2F335E', shadow: '#5E6899', base: '#9BA8D6', highlight: '#FFFBE6' },
    gold:   { outline: '#5C3824', shadow: '#B86F14', base: '#FFD426', highlight: '#FFF49C' },
    cyan:   { outline: '#13345C', shadow: '#1278A8', base: '#1EE3F2', highlight: '#C7FFF9' },
    coral:  { outline: '#4A1438', shadow: '#A81E4C', base: '#F53864', highlight: '#FFA69E' },
    mint:   { outline: '#103D3B', shadow: '#128F6B', base: '#2BE89A', highlight: '#C8FFAD' },
    violet: { outline: '#2E1654', shadow: '#6832B8', base: '#A95CF5', highlight: '#F0B8FF' },
    amber:  { outline: '#4F1F24', shadow: '#A6441E', base: '#F5882B', highlight: '#FFE08A' }
  };

  var PALETTE = [
    '#121024', '#1B1936', '#27264D', '#42467A',
    '#2F335E', '#5E6899', '#9BA8D6', '#FFFBE6',
    '#5C3824', '#B86F14', '#FFD426', '#FFF49C',
    '#13345C', '#1278A8', '#1EE3F2', '#C7FFF9',
    '#4A1438', '#A81E4C', '#F53864', '#FFA69E',
    '#103D3B', '#128F6B', '#2BE89A', '#C8FFAD',
    '#2E1654', '#6832B8', '#A95CF5', '#F0B8FF',
    '#4F1F24', '#A6441E', '#F5882B', '#FFE08A'
  ];

  // 4x4 Ordered Bayer Dithering Matrix (0..15)
  var BAYER4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ];

  var CONTACT_SHADOW_DEEP = '#16112E';
  var CONTACT_SHADOW_MID  = '#221A42';
  var HIT_FLASH_COLOR     = '#FFFBE6';

  var spriteCache = {};
  var tileCache = {};
  var superTileCache = {};
  var ditherBandCache = {};
  var ditherBandKeys = [];
  var ditherRadialCache = {};
  var ditherRadialKeys = [];
  var circleCache = {};
  var circleCacheKeys = [];
  var avatarCache = {}; // avatarId -> { frames: [cv0..cv3], flash: cvFlash }

  function putBounded(cache, keys, maxEntries, key, val) {
    if (!cache[key]) {
      keys.push(key);
      if (keys.length > maxEntries) {
        var oldest = keys.shift();
        delete cache[oldest];
      }
    }
    cache[key] = val;
  }

  function px(v) {
    return Math.round(Number(v) || 0);
  }

  function snap(v, scale) {
    var s = scale || PIXEL_SCALE;
    return Math.round((Number(v) || 0) / s) * s;
  }

  function enforceCrisp(ctx) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    if ('webkitImageSmoothingEnabled' in ctx) ctx.webkitImageSmoothingEnabled = false;
    if ('mozImageSmoothingEnabled' in ctx) ctx.mozImageSmoothingEnabled = false;
  }

  function makeOffscreen(w, h) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w));
    cv.height = Math.max(1, Math.round(h));
    var c = cv.getContext('2d');
    if (c) enforceCrisp(c);
    return cv;
  }

  function parseHex(hex) {
    if (typeof hex !== 'string') return { r: 27, g: 25, b: 54 };
    var s = hex.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (s.length !== 6) return { r: 27, g: 25, b: 54 };
    var n = parseInt(s, 16);
    if (isNaN(n)) return { r: 27, g: 25, b: 54 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function toHex(r, g, b) {
    var cr = Math.max(0, Math.min(255, Math.round(r)));
    var cg = Math.max(0, Math.min(255, Math.round(g)));
    var cb = Math.max(0, Math.min(255, Math.round(b)));
    return '#' + ((1 << 24) + (cr << 16) + (cg << 8) + cb).toString(16).slice(1).toUpperCase();
  }

  // Hue-shifted color helpers (never returns #000000)
  function shiftCoolDark(hex, amount) {
    var c = parseHex(hex);
    var t = amount === undefined ? 0.55 : amount;
    // Shift toward cool midnight indigo (#161330)
    return toHex(
      c.r * (1 - t) + 22 * t,
      c.g * (1 - t) + 19 * t,
      c.b * (1 - t) + 48 * t
    );
  }

  function shiftWarmLight(hex, amount) {
    var c = parseHex(hex);
    var t = amount === undefined ? 0.42 : amount;
    // Shift toward warm cream highlight (#FFFBE6)
    return toHex(
      c.r + (255 - c.r) * t,
      c.g + (251 - c.g) * t,
      c.b + (230 - c.b) * t
    );
  }

  // Nearest palette ramp lookup for selective outline hue-shifting
  function getSelectiveOutline(baseHex, isLitEdge) {
    var dark = shiftCoolDark(baseHex || '#27264D', isLitEdge ? 0.36 : 0.64);
    return dark;
  }

  // ============================================================================
  // RULE 2 & 4: PIXEL-STAIRCASE GEOMETRY PRIMITIVES (ZERO ARC / ELLIPSE / BLUR)
  // ============================================================================

  function fillPixelCircle(ctx, cx, cy, r, fillCol, outlineCol, rimHighlightCol, scale) {
    var s = scale || PIXEL_SCALE;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var baseFill = fillCol || RAMPS.cyan.base;

    // Fast path: offscreen-baked pixel circle cache -> 1 drawImage call!
    if (gr <= 90 && typeof document !== 'undefined') {
      var cKey = 'F|' + gr + '|' + baseFill + '|' + (outlineCol || '') + '|' + (rimHighlightCol || '') + '|' + s;
      var cached = circleCache[cKey];
      if (!cached) {
        var dim = (gr * 2 + 1) * s;
        cached = makeOffscreen(dim, dim);
        if (cached) {
          var cc = cached.getContext('2d');
          var r2 = gr * gr + Math.floor(gr * 0.45);
          var innerR = Math.max(0, gr - 1);
          var innerR2 = innerR * innerR + Math.floor(innerR * 0.35);
          var litOutline = outlineCol ? shiftWarmLight(outlineCol, 0.24) : null;
          for (var dy = -gr; dy <= gr; dy++) {
            var dy2 = dy * dy;
            var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy2)));
            if (maxDx < 0) continue;
            if (!outlineCol && !rimHighlightCol) {
              cc.fillStyle = baseFill;
              cc.fillRect((gr - maxDx) * s, (gr + dy) * s, (maxDx * 2 + 1) * s, s);
            } else {
              for (var dx = -maxDx; dx <= maxDx; dx++) {
                var d2 = dx * dx + dy2;
                var isEdge = d2 > innerR2 || dx === -maxDx || dx === maxDx || dy === -gr || dy === gr;
                var col = baseFill;
                if (outlineCol && isEdge) {
                  col = (dx + dy < 0) ? litOutline : outlineCol;
                } else if (rimHighlightCol && !isEdge) {
                  var nx = dx - 1;
                  var ny = dy - 1;
                  if ((dx + dy < 0) && ((nx * nx + ny * ny) > innerR2)) col = rimHighlightCol;
                }
                cc.fillStyle = col;
                cc.fillRect((gr + dx) * s, (gr + dy) * s, s, s);
              }
            }
          }
          putBounded(circleCache, circleCacheKeys, 180, cKey, cached);
        }
      }
      if (cached) {
        enforceCrisp(ctx);
        ctx.drawImage(cached, (gx - gr) * s, (gy - gr) * s);
        return;
      }
    }

    var r2f = gr * gr + Math.floor(gr * 0.45);
    ctx.fillStyle = baseFill;
    for (var dyf = -gr; dyf <= gr; dyf++) {
      var maxDxf = Math.floor(Math.sqrt(Math.max(0, r2f - dyf * dyf)));
      if (maxDxf >= 0) {
        ctx.fillRect((gx - maxDxf) * s, (gy + dyf) * s, (maxDxf * 2 + 1) * s, s);
      }
    }
  }

  function strokePixelCircle(ctx, cx, cy, r, col, thicknessPx, scale) {
    var s = scale || PIXEL_SCALE;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var thickCells = Math.max(1, Math.round((thicknessPx || s) / s));
    var drawCol = col || RAMPS.cyan.base;

    if (gr <= 110 && typeof document !== 'undefined') {
      var sKey = 'S|' + gr + '|' + drawCol + '|' + thickCells + '|' + s;
      var cached = circleCache[sKey];
      if (!cached) {
        var outerR = gr + (thickCells - 1) * 0.5;
        var innerR = Math.max(0, gr - (thickCells + 1) * 0.5);
        var outer2 = (outerR + 0.35) * (outerR + 0.35);
        var inner2 = Math.max(0, innerR - 0.15) * Math.max(0, innerR - 0.15);
        var bound = Math.ceil(outerR);
        var dim = (bound * 2 + 1) * s;
        cached = makeOffscreen(dim, dim);
        if (cached) {
          var cc = cached.getContext('2d');
          cc.fillStyle = drawCol;
          for (var dy = -bound; dy <= bound; dy++) {
            var dy2 = dy * dy;
            for (var dx = -bound; dx <= bound; dx++) {
              var d2 = dx * dx + dy2;
              if (d2 <= outer2 && d2 >= inner2) {
                cc.fillRect((bound + dx) * s, (bound + dy) * s, s, s);
              }
            }
          }
          cached._bound = bound;
          putBounded(circleCache, circleCacheKeys, 200, sKey, cached);
        }
      }
      if (cached) {
        var b = cached._bound || gr;
        enforceCrisp(ctx);
        ctx.drawImage(cached, (gx - b) * s, (gy - b) * s);
        return;
      }
    }

    var outerRf = gr + (thickCells - 1) * 0.5;
    var innerRf = Math.max(0, gr - (thickCells + 1) * 0.5);
    var outer2f = (outerRf + 0.35) * (outerRf + 0.35);
    var inner2f = Math.max(0, innerRf - 0.15) * Math.max(0, innerRf - 0.15);
    var boundf = Math.ceil(outerRf);
    ctx.fillStyle = drawCol;
    for (var dyf = -boundf; dyf <= boundf; dyf++) {
      var dy2f = dyf * dyf;
      for (var dxf = -boundf; dxf <= boundf; dxf++) {
        var d2f = dxf * dxf + dy2f;
        if (d2f <= outer2f && d2f >= inner2f) {
          ctx.fillRect((gx + dxf) * s, (gy + dyf) * s, s, s);
        }
      }
    }
  }

  function fillPixelEllipse(ctx, cx, cy, rx, ry, col, scale) {
    var s = scale || PIXEL_SCALE;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(1, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    var rx2 = grx * grx;
    var ry2 = gry * gry;

    ctx.fillStyle = col || CONTACT_SHADOW_DEEP;
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (ry2 + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  // Stepped pixel elliptical contact shadow (deep cool purple-navy, zero blur)
  function drawContactShadow(ctx, cx, cy, rx, ry, scale) {
    var s = scale || PIXEL_SCALE;
    var rX = Math.max(s * 2, Math.round(rx || 14));
    var rY = Math.max(s, Math.round(ry || Math.max(4, rX * 0.34)));
    ctx.save();
    fillPixelEllipse(ctx, cx, cy, rX, rY, CONTACT_SHADOW_MID, s);
    if (rX > s * 3 && rY > s) {
      fillPixelEllipse(ctx, cx, cy, Math.max(s, rX - s * 2), Math.max(s, rY - s), CONTACT_SHADOW_DEEP, s);
    }
    ctx.restore();
  }

  // Stepped pixel arc (replaces ctx.arc partial sweeps)
  function drawPixelArc(ctx, cx, cy, r, startAng, endAng, col, thicknessPx, scale) {
    var s = scale || PIXEL_SCALE;
    var steps = Math.max(10, Math.ceil((Math.abs(endAng - startAng) * Math.max(8, r)) / s));
    var thick = Math.max(s, snap(thicknessPx || s, s));
    var half = Math.floor(thick / 2);
    ctx.fillStyle = col || RAMPS.cyan.base;
    var prevX = -99999;
    var prevY = -99999;
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var a = startAng + (endAng - startAng) * t;
      var pxX = snap(cx + Math.cos(a) * r, s);
      var pxY = snap(cy + Math.sin(a) * r, s);
      if (pxX !== prevX || pxY !== prevY) {
        ctx.fillRect(pxX - half, pxY - half, thick, thick);
        prevX = pxX;
        prevY = pxY;
      }
    }
  }

  // Bresenham integer pixel line
  function drawPixelLine(ctx, x0, y0, x1, y1, col, thicknessPx, scale) {
    var s = scale || PIXEL_SCALE;
    var gx0 = Math.round(x0 / s);
    var gy0 = Math.round(y0 / s);
    var gx1 = Math.round(x1 / s);
    var gy1 = Math.round(y1 / s);
    var dx = Math.abs(gx1 - gx0);
    var dy = Math.abs(gy1 - gy0);
    var sx = gx0 < gx1 ? 1 : -1;
    var sy = gy0 < gy1 ? 1 : -1;
    var err = dx - dy;
    var thick = Math.max(s, snap(thicknessPx || s, s));
    var half = Math.floor((thick - s) / 2);

    ctx.fillStyle = col || RAMPS.steel.highlight;
    var guard = 0;
    while (guard++ < 2000) {
      ctx.fillRect(gx0 * s - half, gy0 * s - half, thick, thick);
      if (gx0 === gx1 && gy0 === gy1) break;
      var e2 = err * 2;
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

  // Ordered 4x4 Bayer Dither transition band (offscreen-cached -> 1 drawImage per frame!)
  function fillDitherBand(ctx, x, y, w, h, topCol, botCol, scale) {
    var s = scale || PIXEL_SCALE;
    var rx = snap(x, s);
    var ry = snap(y, s);
    var rw = Math.max(s, snap(w, s));
    var rh = Math.max(s, snap(h, s));

    // Bake a 4-cell-wide vertical strip ONCE and tile horizontally in a few drawImage calls (or full cached canvas)
    if (typeof document !== 'undefined') {
      var key = rw + 'x' + rh + '|' + topCol + '|' + botCol + '|' + s;
      var cached = ditherBandCache[key];
      if (!cached) {
        // First build a 4-column repeating vertical Bayer strip (8px wide x rh tall), then stamp it across rw!
        var stripW = 4 * s;
        var strip = makeOffscreen(stripW, rh);
        cached = makeOffscreen(rw, rh);
        if (strip && cached) {
          var sc = strip.getContext('2d');
          sc.fillStyle = topCol;
          sc.fillRect(0, 0, stripW, rh);
          var rows = Math.ceil(rh / s);
          sc.fillStyle = botCol;
          for (var row = 0; row < rows; row++) {
            var ratio = rows <= 1 ? 0.5 : row / (rows - 1);
            var threshold = Math.floor(ratio * 16);
            if (threshold <= 0) continue;
            if (threshold >= 16) {
              sc.fillRect(0, row * s, stripW, s);
              continue;
            }
            var bRow = BAYER4[row & 3];
            for (var col = 0; col < 4; col++) {
              if (bRow[col] < threshold) {
                sc.fillRect(col * s, row * s, s, s);
              }
            }
          }
          var fc = cached.getContext('2d');
          for (var tx = 0; tx < rw; tx += stripW) {
            fc.drawImage(strip, tx, 0);
          }
          putBounded(ditherBandCache, ditherBandKeys, 64, key, cached);
        }
      }
      if (cached) {
        enforceCrisp(ctx);
        ctx.drawImage(cached, rx, ry);
        return;
      }
    }

    // Headless fallback
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, Math.ceil(rh * 0.5));
    ctx.fillStyle = botCol;
    ctx.fillRect(rx, ry + Math.ceil(rh * 0.5), rw, Math.floor(rh * 0.5));
  }

  // Ordered 4x4 Bayer Radial Dither (offscreen-cached -> 1 drawImage per frame!)
  function fillDitherRadial(ctx, cx, cy, r, col, densityScale, scale) {
    var s = scale || PIXEL_SCALE;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    var dens = densityScale === undefined ? 0.5 : densityScale;

    if (typeof document !== 'undefined') {
      // Quantize radius to nearest 2 grid cells for high cache hit rate during animations
      var qGr = Math.max(2, Math.round(gr / 2) * 2);
      var qDens = Math.round(dens * 10);
      var key = qGr + '|' + col + '|' + qDens + '|' + s;
      var cached = ditherRadialCache[key];
      if (!cached) {
        var dim = (qGr * 2 + 1) * s;
        cached = makeOffscreen(dim, dim);
        if (cached) {
          var cc = cached.getContext('2d');
          cc.fillStyle = col;
          for (var dy = -qGr; dy <= qGr; dy++) {
            var dy2 = dy * dy;
            var bRow = BAYER4[(qGr + dy) & 3];
            for (var dx = -qGr; dx <= qGr; dx++) {
              var dist = Math.sqrt(dx * dx + dy2) / qGr;
              if (dist >= 1) continue;
              var thresh = Math.floor((1 - dist) * (qDens / 10) * 16);
              if (bRow[(qGr + dx) & 3] < thresh) {
                cc.fillRect((qGr + dx) * s, (qGr + dy) * s, s, s);
              }
            }
          }
          cached._qGr = qGr;
          putBounded(ditherRadialCache, ditherRadialKeys, 96, key, cached);
        }
      }
      if (cached) {
        var half = (cached._qGr || qGr) * s;
        enforceCrisp(ctx);
        ctx.drawImage(cached, gx * s - half, gy * s - half);
        return;
      }
    }

    // Headless fallback
    fillPixelCircle(ctx, cx, cy, r * 0.6, col, null, null, s);
  }

  // ============================================================================
  // RULE 6: NOTCHED PIXEL UI FRAMES (CUT CORNERS + TOP-LEFT BEVEL + COOL CREASE)
  // ============================================================================

  function drawNotchedBox(ctx, x, y, w, h, fill, border, shadow, notchPx) {
    var s = PIXEL_SCALE;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.max(s * 4, Math.round(w));
    var rh = Math.max(s * 4, Math.round(h));
    var n = notchPx === undefined ? s : Math.max(0, Math.round(notchPx));
    var bw = s;

    var baseFill = fill || RAMPS.slate.base;
    var borderCol = border || RAMPS.slate.highlight;
    var litBorder = shiftWarmLight(borderCol, 0.28);
    var darkCrease = shiftCoolDark(baseFill, 0.45);
    var rimLight = shiftWarmLight(baseFill, 0.20);

    ctx.save();
    enforceCrisp(ctx);

    // Hard stepped drop shadow (notched, deep cool navy-plum, zero blur)
    if (shadow) {
      var shCol = (shadow === '#000000' || shadow === '#000') ? RAMPS.slate.outline : shadow;
      ctx.fillStyle = shCol;
      ctx.fillRect(rx + s + n, ry + s * 2, rw - n * 2, rh);
      ctx.fillRect(rx + s, ry + s * 2 + n, rw, rh - n * 2);
    }

    // Outer notched silhouette border (base shadow/border tone)
    ctx.fillStyle = borderCol;
    ctx.fillRect(rx + n, ry, rw - n * 2, rh);
    ctx.fillRect(rx, ry + n, rw, rh - n * 2);

    // Selective top-left outer border highlight (directional light from top-left)
    ctx.fillStyle = litBorder;
    ctx.fillRect(rx + n, ry, rw - n * 2, bw);
    ctx.fillRect(rx, ry + n, bw, rh - n * 2);

    // Inner fill body
    var ix = rx + bw;
    var iy = ry + bw;
    var iw = Math.max(s, rw - bw * 2);
    var ih = Math.max(s, rh - bw * 2);
    ctx.fillStyle = baseFill;
    ctx.fillRect(ix, iy, iw, ih);

    // Top-left 1-step inner rim highlight (bevel)
    ctx.fillStyle = rimLight;
    ctx.fillRect(ix + s, iy, Math.max(0, iw - s * 2), s);
    ctx.fillRect(ix, iy + s, s, Math.max(0, ih - s * 2));

    // Bottom-right 1-step cool deep crease
    ctx.fillStyle = darkCrease;
    ctx.fillRect(ix + s, iy + ih - s, Math.max(0, iw - s), s);
    ctx.fillRect(ix + iw - s, iy + s, s, Math.max(0, ih - s));

    // Crisp notched corner pixel studs
    if (n > 0) {
      ctx.fillStyle = borderCol;
      ctx.fillRect(ix, iy, s, s);
      ctx.fillRect(ix + iw - s, iy, s, s);
      ctx.fillRect(ix, iy + ih - s, s, s);
      ctx.fillRect(ix + iw - s, iy + ih - s, s, s);
    }

    ctx.restore();
  }

  // ============================================================================
  // RULE 4 & 5: PRE-BAKED OFFSCREEN TILE TEXTURES (BRICK, STONE, GRASS, WOOD, METAL)
  // ============================================================================

  var TILE_DEFS = {
    brick: {
      palette: {
        M: '#16132B',
        B: '#27264D',
        H: '#3A3D70',
        S: '#1D1B3B'
      },
      rows: [
        'MMMMMMMM',
        'MHHHBBSB',
        'MBBBBSSB',
        'MSSSSSSM',
        'MMMMMMMM',
        'BBSBMHHH',
        'BSSBMBSB',
        'MSSSMSSM'
      ]
    },
    stone: {
      palette: {
        B: '#1E1D3D',
        H: '#2E305C',
        S: '#15132B',
        C: '#121024'
      },
      rows: [
        'BHHBBBBB',
        'HBBBBBSB',
        'BBBBBBCS',
        'BBBBSCBB',
        'BBSBHHBB',
        'BSSBBSBB',
        'BCHBBBBB',
        'BBBBBBSS'
      ]
    },
    grass: {
      palette: {
        B: '#123A3B',
        M: '#145C4E',
        H: '#2BE89A',
        S: '#102B33'
      },
      rows: [
        'BBBBBBBB',
        'BBMBBBMB',
        'BMHBBBMH',
        'BBBBBBBB',
        'BBSBBBBB',
        'BBBBBMHB',
        'BBMBBBBB',
        'BBBBBSBB'
      ]
    },
    wood: {
      palette: {
        B: '#4F2824',
        H: '#7A3E24',
        S: '#381B22',
        D: '#24121E'
      },
      rows: [
        'DDDDDDDD',
        'HHBBBBBB',
        'BBHBBBSS',
        'BSSSSSBB',
        'DDDDDDDD',
        'BBBHHBBB',
        'SSBBBBHS',
        'BBBBSSBB'
      ]
    },
    metal: {
      palette: {
        B: '#232547',
        H: '#3E4478',
        S: '#181833',
        R: '#6B78AD'
      },
      rows: [
        'HHHHHHHH',
        'HRBBBBBH',
        'HBBBBBBH',
        'HBBBBBBH',
        'HBBBBBBH',
        'HBBBBBBH',
        'HRBBBBRH',
        'SSSSSSSS'
      ]
    },
    grid: {
      palette: {
        B: '#16152E',
        L: '#212247',
        D: '#1B1A38'
      },
      rows: [
        'LLLLLLLL',
        'LBBBBBBB',
        'LBBBBBBB',
        'LBBDBBBB',
        'LBBBBBBB',
        'LBBBBBBB',
        'LBBBBBBB',
        'LBBBBBBB'
      ]
    }
  };

  function getBakedTile(tileName) {
    if (tileCache[tileName]) return tileCache[tileName];
    var def = TILE_DEFS[tileName] || TILE_DEFS.grid;
    var rows = def.rows;
    var h = rows.length;
    var w = rows[0].length;
    var cv = makeOffscreen(w * PIXEL_SCALE, h * PIXEL_SCALE);
    if (!cv) return null;
    var c = cv.getContext('2d');
    for (var r = 0; r < h; r++) {
      for (var col = 0; col < w; col++) {
        var ch = rows[r].charAt(col);
        var color = def.palette[ch];
        if (!color) continue;
        c.fillStyle = color;
        c.fillRect(col * PIXEL_SCALE, r * PIXEL_SCALE, PIXEL_SCALE, PIXEL_SCALE);
      }
    }
    tileCache[tileName] = cv;
    return cv;
  }

  function getSuperTile(tileName) {
    if (superTileCache[tileName]) return superTileCache[tileName];
    var tile = getBakedTile(tileName);
    if (!tile) return null;
    // Pre-stamp 8x8 tiles into a 128x128 super-tile once -> 64x fewer drawImage calls!
    var st = makeOffscreen(tile.width * 8, tile.height * 8);
    if (!st) return tile;
    var sc = st.getContext('2d');
    for (var ty = 0; ty < st.height; ty += tile.height) {
      for (var tx = 0; tx < st.width; tx += tile.width) {
        sc.drawImage(tile, tx, ty);
      }
    }
    superTileCache[tileName] = st;
    return st;
  }

  function fillTileTexture(ctx, x, y, w, h, tileName) {
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var tile = getSuperTile(tileName);
    if (!tile) {
      ctx.fillStyle = RAMPS.slate.shadow;
      ctx.fillRect(rx, ry, rw, rh);
      return;
    }
    ctx.save();
    enforceCrisp(ctx);
    ctx.beginPath();
    ctx.rect(rx, ry, rw, rh);
    ctx.clip();
    var tw = tile.width;
    var th = tile.height;
    for (var ty = ry; ty < ry + rh; ty += th) {
      for (var tx = rx; tx < rx + rw; tx += tw) {
        ctx.drawImage(tile, tx, ty);
      }
    }
    ctx.restore();
  }

  // ============================================================================
  // RULE 3 & 5: OFFSCREEN SPRITE MATRIX BAKER WITH SELECTIVE OUTLINE & HIT-FLASH
  // ============================================================================

  function bakeMatrixToCanvas(rows, palette, opts) {
    var options = opts || {};
    var rowsCount = rows.length;
    var colsCount = rowsCount > 0 ? rows[0].length : 0;
    var cellPx = options.cellPx || 1;
    var cv = makeOffscreen(colsCount * cellPx, rowsCount * cellPx);
    if (!cv) return null;
    var c = cv.getContext('2d');
    var outlineKey = options.outlineKey || 'K';
    var selectiveBase = options.selectiveOutlineColor || null;
    var flashMode = Boolean(options.hitFlash);

    for (var r = 0; r < rowsCount; r++) {
      var row = rows[r];
      for (var col = 0; col < colsCount; col++) {
        var ch = row.charAt(col);
        if (!ch || ch === '.' || ch === ' ') continue;
        var color = palette[ch];
        if (!color) continue;

        if (flashMode) {
          c.fillStyle = HIT_FLASH_COLOR;
          c.fillRect(col * cellPx, r * cellPx, cellPx, cellPx);
          continue;
        }

        // Selective hue-shifted outline: top/left sunlit edge outline pixels shift 1 step lighter
        if (ch === outlineKey) {
          var aboveEmpty = r === 0 || rows[r - 1].charAt(col) === '.' || rows[r - 1].charAt(col) === ' ';
          var leftEmpty = col === 0 || row.charAt(col - 1) === '.' || row.charAt(col - 1) === ' ';
          var belowSolid = r + 1 < rowsCount && rows[r + 1].charAt(col) !== '.' && rows[r + 1].charAt(col) !== outlineKey;
          var rightSolid = col + 1 < colsCount && row.charAt(col + 1) !== '.' && row.charAt(col + 1) !== outlineKey;
          var isLitEdge = (aboveEmpty && belowSolid) || (leftEmpty && rightSolid);

          if (selectiveBase) {
            color = getSelectiveOutline(selectiveBase, isLitEdge);
          } else if (color === '#000000' || color === '#0D0E1B' || color === '#0B0C18' || color === '#090A14') {
            color = isLitEdge ? '#333160' : '#191636';
          } else if (isLitEdge) {
            color = shiftWarmLight(color, 0.24);
          }
        }

        c.fillStyle = color;
        c.fillRect(col * cellPx, r * cellPx, cellPx, cellPx);
      }
    }
    return cv;
  }

  function bakeSprite(key, rows, palette, opts) {
    if (spriteCache[key]) return spriteCache[key];
    var normal = bakeMatrixToCanvas(rows, palette, opts);
    var flash = bakeMatrixToCanvas(rows, palette, Object.assign({}, opts, { hitFlash: true }));
    var entry = {
      key: key,
      w: rows[0] ? rows[0].length : 12,
      h: rows.length,
      canvas: normal,
      flashCanvas: flash,
      rows: rows,
      palette: palette
    };
    spriteCache[key] = entry;
    return entry;
  }

  function drawBakedSprite(ctx, entry, x, y, drawW, drawH, opts) {
    if (!entry) return;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(drawW || entry.w * PIXEL_SCALE);
    var rh = Math.round(drawH || entry.h * PIXEL_SCALE);
    var options = opts || {};

    if (options.contactShadow) {
      drawContactShadow(ctx, rx + rw * 0.5, ry + rh - 2, rw * 0.38, Math.max(4, rh * 0.14));
    }

    var src = options.hitFlash ? entry.flashCanvas : entry.canvas;
    if (src) {
      ctx.save();
      enforceCrisp(ctx);
      ctx.drawImage(src, rx, ry, rw, rh);
      ctx.restore();
      return;
    }

    // Headless fallback (JSC without DOM canvas)
    var cw = rw / Math.max(1, entry.w);
    var ch = rh / Math.max(1, entry.h);
    for (var r = 0; r < entry.h; r++) {
      var row = entry.rows[r];
      for (var c = 0; c < entry.w; c++) {
        var k = row.charAt(c);
        if (!k || k === '.') continue;
        ctx.fillStyle = options.hitFlash ? HIT_FLASH_COLOR : (entry.palette[k] || RAMPS.steel.base);
        ctx.fillRect(Math.round(rx + c * cw), Math.round(ry + r * ch), Math.max(1, Math.round(cw)), Math.max(1, Math.round(ch)));
      }
    }
  }

  // Generate 4 breathing / idle animation frames for each 12x12 character avatar & bake to offscreen canvases
  function buildAvatarAnimRows(baseRows) {
    var f0 = baseRows.slice();
    // Frame 1: subtle 1px idle breathe (head/torso shifts 1 pixel down on upper body)
    var f1 = ['............'].concat(baseRows.slice(0, 11));
    // Frame 2: gentle peak bounce (shifts 1 pixel up if top row has space, else neutral)
    var topClear = baseRows[0].indexOf('K') < 0 || baseRows[11] === '............';
    var f2 = topClear ? baseRows.slice(1).concat(['............']) : baseRows.slice();
    // Frame 3: subtle breathe return (neutral with crisp highlight gleam handled on frame 3)
    var f3 = baseRows.slice();
    return [f0, f1, f2, f3];
  }

  function bakeAvatarFrames(avatars) {
    if (!Array.isArray(avatars)) return;
    for (var i = 0; i < avatars.length; i++) {
      var av = avatars[i];
      var frameMatrices = buildAvatarAnimRows(av.rows);
      var frames = [];
      for (var fi = 0; fi < frameMatrices.length; fi++) {
        var pal = Object.assign({}, av.palette);
        // Frame 3 subtle warm specular glint on highlight key if present
        if (fi === 3) {
          if (pal.H) pal.H = RAMPS.steel.highlight;
          else if (pal.L) pal.L = shiftWarmLight(pal.L, 0.35);
        }
        frames.push(bakeMatrixToCanvas(frameMatrices[fi], pal, {
          cellPx: 1,
          outlineKey: 'K',
          selectiveOutlineColor: av.color
        }));
      }
      var flash = bakeMatrixToCanvas(av.rows, av.palette, {
        cellPx: 1,
        hitFlash: true
      });
      avatarCache[av.id] = {
        id: av.id,
        frames: frames,
        flash: flash,
        rows: av.rows,
        palette: av.palette,
        color: av.color
      };
    }
  }

  function drawBakedAvatar(ctx, avatarId, x, y, size, opts) {
    var keys = Object.keys(avatarCache);
    if (!keys.length) return false;
    var count = keys.length;
    var idx = Math.abs(Number(avatarId) || 0) % count;
    var entry = avatarCache[idx];
    if (!entry) return false;

    var options = opts || {};
    var rx = Math.round(x);
    var ry = Math.round(y);
    var sz = Math.max(12, Math.round(size || 24));

    if (options.contactShadow) {
      drawContactShadow(ctx, rx + sz * 0.5, ry + sz - 1, sz * 0.38, Math.max(3, Math.round(sz * 0.14)));
    }

    var frameIdx = 0;
    if (options.animate !== false && typeof options.frame === 'number') {
      frameIdx = Math.abs(Math.floor(options.frame)) % 4;
    }
    var src = options.hitFlash ? entry.flash : entry.frames[frameIdx];
    if (!src) return false;

    ctx.save();
    enforceCrisp(ctx);
    ctx.drawImage(src, rx, ry, sz, sz);
    ctx.restore();
    return true;
  }

  window.PixelArt = {
    PIXEL_SCALE: PIXEL_SCALE,
    PALETTE: PALETTE,
    RAMPS: RAMPS,
    BAYER4: BAYER4,
    CONTACT_SHADOW_DEEP: CONTACT_SHADOW_DEEP,
    CONTACT_SHADOW_MID: CONTACT_SHADOW_MID,
    HIT_FLASH_COLOR: HIT_FLASH_COLOR,
    px: px,
    snap: snap,
    enforceCrisp: enforceCrisp,
    makeOffscreen: makeOffscreen,
    shiftCoolDark: shiftCoolDark,
    shiftWarmLight: shiftWarmLight,
    getSelectiveOutline: getSelectiveOutline,
    fillPixelCircle: fillPixelCircle,
    strokePixelCircle: strokePixelCircle,
    fillPixelEllipse: fillPixelEllipse,
    drawContactShadow: drawContactShadow,
    drawPixelArc: drawPixelArc,
    drawPixelLine: drawPixelLine,
    fillDitherBand: fillDitherBand,
    fillDitherRadial: fillDitherRadial,
    drawNotchedBox: drawNotchedBox,
    fillTileTexture: fillTileTexture,
    bakeSprite: bakeSprite,
    drawBakedSprite: drawBakedSprite,
    bakeAvatarFrames: bakeAvatarFrames,
    drawBakedAvatar: drawBakedAvatar
  };
})();
