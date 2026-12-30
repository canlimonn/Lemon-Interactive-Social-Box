/* Lemon Interactive - Social Box
 * Elite 160x72 Pixel Art Cover Gallery (cover_art.js)
 * Pure PixelLab-grade indie pixel art:
 * - Unified 160x72 logical virtual grid (PIXEL_SCALE = 2 on 320x144 Hero -> ZERO mixels!)
 * - 32-color hue-shifted palette, 4x4 Bayer ordered dithering, selective top-left outlines, contact shadows
 * - Offscreen-baked & cached ONCE per cover -> 1 crisp drawImage() blit per frame
 * - ZERO text/digits inside cover art, ZERO arc()/ellipse()/gradient/shadowBlur/#000000
 */
(function () {
  'use strict';

  var CW = 160;
  var CH = 72;

  var R = {
    slate:  { o: '#121024', s: '#1B1936', b: '#27264D', h: '#42467A' },
    steel:  { o: '#2F335E', s: '#5E6899', b: '#9BA8D6', h: '#FFFBE6' },
    gold:   { o: '#5C3824', s: '#B86F14', b: '#FFD426', h: '#FFF49C' },
    cyan:   { o: '#13345C', s: '#1278A8', b: '#1EE3F2', h: '#C7FFF9' },
    coral:  { o: '#4A1438', s: '#A81E4C', b: '#F53864', h: '#FFA69E' },
    mint:   { o: '#103D3B', s: '#128F6B', b: '#2BE89A', h: '#C8FFAD' },
    violet: { o: '#2E1654', s: '#6832B8', b: '#A95CF5', h: '#F0B8FF' },
    amber:  { o: '#4F1F24', s: '#A6441E', b: '#F5882B', h: '#FFE08A' }
  };

  var BAYER4 = [
    [ 0,  8,  2, 10],
    [12,  4, 14,  6],
    [ 3, 11,  1,  9],
    [15,  7, 13,  5]
  ];

  var coverCache = {};

  function makeRng(seed) {
    var a = (seed >>> 0) || 1337;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeDSL(ctx) {
    ctx.imageSmoothingEnabled = false;

    function rect(x, y, w, h, col) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      if (rw <= 0 || rh <= 0) return;
      if (col) ctx.fillStyle = col;
      ctx.fillRect(rx, ry, rw, rh);
    }

    function dither(x, y, w, h, topCol, botCol) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.max(1, Math.round(w));
      var rh = Math.max(1, Math.round(h));
      ctx.fillStyle = topCol;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = botCol;
      for (var row = 0; row < rh; row++) {
        var ratio = rh <= 1 ? 0.5 : row / (rh - 1);
        var thresh = Math.floor(ratio * 16);
        if (thresh <= 0) continue;
        if (thresh >= 16) {
          ctx.fillRect(rx, ry + row, rw, 1);
          continue;
        }
        var bRow = BAYER4[(ry + row) & 3];
        for (var col = 0; col < rw; col++) {
          if (bRow[(rx + col) & 3] < thresh) {
            ctx.fillRect(rx + col, ry + row, 1, 1);
          }
        }
      }
    }

    function sky(topCol, midCol, botCol) {
      var m = Math.round(CH * 0.48);
      dither(0, 0, CW, m, topCol, midCol || topCol);
      dither(0, m, CW, CH - m, midCol || topCol, botCol || midCol || topCol);
    }

    function glow(cx, cy, r, col, density) {
      var icx = Math.round(cx);
      var icy = Math.round(cy);
      var ir = Math.max(2, Math.round(r));
      var dens = density === undefined ? 0.5 : density;
      ctx.fillStyle = col;
      for (var dy = -ir; dy <= ir; dy++) {
        var dy2 = dy * dy;
        var bRow = BAYER4[(icy + dy) & 3];
        for (var dx = -ir; dx <= ir; dx++) {
          var dist = Math.sqrt(dx * dx + dy2) / ir;
          if (dist >= 1) continue;
          var thresh = Math.floor((1 - dist) * dens * 16);
          if (bRow[(icx + dx) & 3] < thresh) {
            ctx.fillRect(icx + dx, icy + dy, 1, 1);
          }
        }
      }
    }

    function spark(cx, cy, r, col, coreCol) {
      var x = Math.round(cx);
      var y = Math.round(cy);
      var sr = Math.max(1, Math.round(r || 2));
      rect(x - sr, y, sr * 2 + 1, 1, col || R.gold.b);
      rect(x, y - sr, 1, sr * 2 + 1, col || R.gold.b);
      if (sr >= 3) {
        rect(x - 1, y - 1, 3, 3, col || R.gold.b);
      }
      rect(x, y, 1, 1, coreCol || R.steel.h);
    }

    function stars(seed, count, maxY, colA, colB) {
      var rng = makeRng(seed || 101);
      var limY = maxY || 44;
      for (var i = 0; i < (count || 20); i++) {
        var sx = 2 + Math.floor(rng() * (CW - 4));
        var sy = 2 + Math.floor(rng() * Math.max(4, limY - 4));
        var col = (i % 3 === 0) ? (colB || R.gold.h) : (colA || R.steel.b);
        if (i % 7 === 0) {
          spark(sx, sy, 2, col, R.steel.h);
        } else {
          rect(sx, sy, 1, 1, col);
        }
      }
    }

    function city(seed, horizonY, darkCol, midCol, winColA, winColB) {
      var rng = makeRng(seed || 303);
      var hy = Math.round(horizonY || 56);
      var x = 0;
      while (x < CW) {
        var bw = 10 + Math.floor(rng() * 14);
        var bh = 16 + Math.floor(rng() * 28);
        var by = hy - bh;
        rect(x, by, bw, bh, darkCol || R.slate.o);
        rect(x + 1, by + 1, bw - 2, bh - 1, midCol || R.slate.s);
        rect(x + 1, by, bw - 2, 1, R.slate.h);
        for (var wy = by + 4; wy < hy - 4; wy += 4) {
          for (var wx = x + 3; wx < x + bw - 3; wx += 4) {
            if (rng() > 0.42) {
              rect(wx, wy, 2, 2, rng() > 0.5 ? (winColA || R.cyan.b) : (winColB || R.gold.b));
            }
          }
        }
        x += bw - 1;
      }
    }

    function mountains(seed, horizonY, farCol, nearCol, rimCol) {
      var rng = makeRng(seed || 404);
      var hy = Math.round(horizonY || 54);
      // Far ridge
      for (var px = 0; px < CW; px++) {
        var h1 = Math.round(12 + Math.sin(px * 0.055 + seed) * 8 + Math.cos(px * 0.13) * 4);
        rect(px, hy - h1, 1, h1 + 6, farCol || R.slate.s);
      }
      // Near ridge with top-left rim light
      var prevH = 0;
      for (var nx = 0; nx < CW; nx++) {
        var h2 = Math.round(8 + Math.sin(nx * 0.08 + seed * 1.7) * 6 + Math.sin(nx * 0.21) * 3);
        rect(nx, hy - h2 + 4, 1, h2 + 8, nearCol || R.slate.b);
        if (rimCol && h2 >= prevH) {
          rect(nx, hy - h2 + 4, 1, 1, rimCol);
        }
        prevH = h2;
      }
      void rng;
    }

    function floor(y, h, baseCol, lineCol, accentCol) {
      var fy = Math.round(y);
      var fh = Math.round(h || (CH - fy));
      rect(0, fy, CW, fh, baseCol || R.slate.o);
      rect(0, fy, CW, 1, accentCol || R.cyan.b);
      for (var ry = fy + 3; ry < fy + fh; ry += 4) {
        rect(0, ry, CW, 1, lineCol || R.slate.b);
      }
      for (var gx = -4; gx <= 12; gx++) {
        var topX = CW / 2 + (gx - 4) * 14;
        var botX = CW / 2 + (gx - 4) * 26;
        line(topX, fy + 1, botX, fy + fh, lineCol || R.slate.b, 1);
      }
    }

    function checkerFloor(y, h, colA, colB, tileW) {
      var fy = Math.round(y);
      var fh = Math.round(h || (CH - fy));
      var tw = Math.max(4, Math.round(tileW || 10));
      var th = Math.max(3, Math.round(tw * 0.5));
      for (var ty = 0; ty < fh; ty += th) {
        var rowIdx = Math.floor(ty / th);
        for (var tx = 0; tx < CW; tx += tw) {
          var colIdx = Math.floor(tx / tw);
          rect(tx, fy + ty, tw, Math.min(th, fh - ty), ((rowIdx + colIdx) % 2 === 0) ? colA : colB);
        }
      }
      rect(0, fy, CW, 1, R.steel.s);
    }

    function water(y, h, deepCol, midCol, foamCol) {
      var wy = Math.round(y);
      var wh = Math.round(h || (CH - wy));
      dither(0, wy, CW, wh, midCol || R.cyan.s, deepCol || R.cyan.o);
      rect(0, wy, CW, 1, foamCol || R.cyan.h);
      for (var row = wy + 3; row < wy + wh - 1; row += 4) {
        for (var wx = (row * 7) % 18; wx < CW - 6; wx += 22) {
          rect(wx, row, 7, 1, foamCol || R.cyan.b);
          rect(wx + 2, row + 1, 3, 1, R.cyan.o);
        }
      }
    }

    function bricks(x, y, w, h, baseCol, mortarCol, hiCol) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      rect(rx, ry, rw, rh, mortarCol || R.slate.o);
      var bw = 12;
      var bh = 6;
      for (var by = 0; by < rh; by += bh) {
        var odd = (Math.floor(by / bh) % 2) === 1;
        var startX = odd ? -6 : 0;
        for (var bx = startX; bx < rw; bx += bw) {
          var bx0 = Math.max(rx, rx + bx + 1);
          var bx1 = Math.min(rx + rw, rx + bx + bw);
          var by0 = ry + by + 1;
          var by1 = Math.min(ry + rh, ry + by + bh);
          if (bx1 > bx0 && by1 > by0) {
            rect(bx0, by0, bx1 - bx0, by1 - by0, baseCol || R.slate.b);
            if (hiCol) rect(bx0, by0, bx1 - bx0, 1, hiCol);
          }
        }
      }
    }

    function box(x, y, w, h, fill, hi, sh, out) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.max(3, Math.round(w));
      var rh = Math.max(3, Math.round(h));
      if (out) {
        rect(rx + 1, ry, rw - 2, rh, out);
        rect(rx, ry + 1, rw, rh - 2, out);
        rect(rx + 1, ry + 1, rw - 2, rh - 2, fill);
        if (hi) {
          rect(rx + 1, ry + 1, rw - 2, 1, hi);
          rect(rx + 1, ry + 1, 1, rh - 2, hi);
        }
        if (sh) {
          rect(rx + 2, ry + rh - 2, rw - 3, 1, sh);
          rect(rx + rw - 2, ry + 2, 1, rh - 3, sh);
        }
      } else {
        rect(rx, ry, rw, rh, fill);
        if (hi) {
          rect(rx, ry, rw, 1, hi);
          rect(rx, ry, 1, rh, hi);
        }
        if (sh) {
          rect(rx + 1, ry + rh - 1, rw - 1, 1, sh);
          rect(rx + rw - 1, ry + 1, 1, rh - 1, sh);
        }
      }
    }

    function panel(x, y, w, h, fill, border, hi) {
      box(x, y, w, h, fill || R.slate.s, hi || R.slate.h, R.slate.o, border || R.steel.s);
    }

    function disc(cx, cy, r, fill, out, hi, sh) {
      var gx = Math.round(cx);
      var gy = Math.round(cy);
      var gr = Math.max(1, Math.round(r));
      var r2 = gr * gr + Math.floor(gr * 0.45);
      var inR = Math.max(0, gr - 1);
      var inR2 = inR * inR + Math.floor(inR * 0.35);
      for (var dy = -gr; dy <= gr; dy++) {
        var dy2 = dy * dy;
        var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy2)));
        for (var dx = -maxDx; dx <= maxDx; dx++) {
          var d2 = dx * dx + dy2;
          var isEdge = d2 > inR2 || dx === -maxDx || dx === maxDx || dy === -gr || dy === gr;
          var col = fill || R.gold.b;
          if (out && isEdge) {
            col = (hi && dx + dy < -gr * 0.6) ? (sh || out) : out;
          } else if (sh && (dx + dy > gr * 0.55)) {
            col = sh;
          } else if (hi && (dx + dy < -gr * 0.55) && d2 > (inR * 0.45) * (inR * 0.45)) {
            col = hi;
          }
          ctx.fillStyle = col;
          ctx.fillRect(gx + dx, gy + dy, 1, 1);
        }
      }
    }

    function ring(cx, cy, r, col, thick) {
      var gx = Math.round(cx);
      var gy = Math.round(cy);
      var gr = Math.max(1, Math.round(r));
      var th = Math.max(1, Math.round(thick || 1));
      var oR = gr + (th - 1) * 0.5;
      var iR = Math.max(0, gr - (th + 1) * 0.5);
      var o2 = (oR + 0.35) * (oR + 0.35);
      var i2 = Math.max(0, iR - 0.15) * Math.max(0, iR - 0.15);
      var b = Math.ceil(oR);
      ctx.fillStyle = col || R.cyan.b;
      for (var dy = -b; dy <= b; dy++) {
        var dy2 = dy * dy;
        for (var dx = -b; dx <= b; dx++) {
          var d2 = dx * dx + dy2;
          if (d2 <= o2 && d2 >= i2) ctx.fillRect(gx + dx, gy + dy, 1, 1);
        }
      }
    }

    function oval(cx, cy, rx, ry, col) {
      var gx = Math.round(cx);
      var gy = Math.round(cy);
      var grx = Math.max(1, Math.round(rx));
      var gry = Math.max(1, Math.round(ry));
      ctx.fillStyle = col || R.slate.o;
      for (var dy = -gry; dy <= gry; dy++) {
        var f = 1 - (dy * dy) / (gry * gry + 0.25);
        if (f < 0) continue;
        var span = Math.floor(grx * Math.sqrt(f));
        ctx.fillRect(gx - span, gy + dy, span * 2 + 1, 1);
      }
    }

    function shadow(cx, cy, rx, ry) {
      oval(cx, cy, rx || 10, ry || 3, '#221A42');
      if ((rx || 10) > 4 && (ry || 3) > 1) {
        oval(cx, cy, Math.max(2, (rx || 10) - 2), Math.max(1, (ry || 3) - 1), '#16112E');
      }
    }

    function line(x0, y0, x1, y1, col, thick) {
      var gx0 = Math.round(x0);
      var gy0 = Math.round(y0);
      var gx1 = Math.round(x1);
      var gy1 = Math.round(y1);
      var dx = Math.abs(gx1 - gx0);
      var dy = Math.abs(gy1 - gy0);
      var sx = gx0 < gx1 ? 1 : -1;
      var sy = gy0 < gy1 ? 1 : -1;
      var err = dx - dy;
      var th = Math.max(1, Math.round(thick || 1));
      var half = Math.floor((th - 1) / 2);
      ctx.fillStyle = col || R.steel.h;
      var guard = 0;
      while (guard++ < 400) {
        ctx.fillRect(gx0 - half, gy0 - half, th, th);
        if (gx0 === gx1 && gy0 === gy1) break;
        var e2 = err * 2;
        if (e2 > -dy) { err -= dy; gx0 += sx; }
        if (e2 < dx) { err += dx; gy0 += sy; }
      }
    }

    function sweep(cx, cy, r, a0, a1, col, thick) {
      var steps = Math.max(12, Math.ceil(Math.abs(a1 - a0) * Math.max(8, r) * 1.4));
      var th = Math.max(1, Math.round(thick || 1));
      var half = Math.floor((th - 1) / 2);
      ctx.fillStyle = col || R.cyan.b;
      for (var i = 0; i <= steps; i++) {
        var a = a0 + (a1 - a0) * (i / steps);
        var px = Math.round(cx + Math.cos(a) * r);
        var py = Math.round(cy + Math.sin(a) * r);
        ctx.fillRect(px - half, py - half, th, th);
      }
    }

    function poly(pts, col) {
      if (!pts || pts.length < 3) return;
      var minY = CH, maxY = 0;
      for (var i = 0; i < pts.length; i++) {
        if (pts[i][1] < minY) minY = pts[i][1];
        if (pts[i][1] > maxY) maxY = pts[i][1];
      }
      minY = Math.max(0, Math.floor(minY));
      maxY = Math.min(CH - 1, Math.ceil(maxY));
      ctx.fillStyle = col || R.gold.b;
      for (var y = minY; y <= maxY; y++) {
        var xs = [];
        for (var j = 0, k = pts.length - 1; j < pts.length; k = j++) {
          var yj = pts[j][1], yk = pts[k][1];
          if ((yj > y) !== (yk > y)) {
            xs.push(pts[j][0] + ((y - yj) * (pts[k][0] - pts[j][0])) / (yk - yj));
          }
        }
        xs.sort(function (a, b) { return a - b; });
        for (var m = 0; m + 1 < xs.length; m += 2) {
          var x0 = Math.round(xs[m]);
          var x1 = Math.round(xs[m + 1]);
          if (x1 >= x0) ctx.fillRect(x0, y, x1 - x0 + 1, 1);
        }
      }
    }

    function tri(x0, y0, x1, y1, x2, y2, col) {
      poly([[x0, y0], [x1, y1], [x2, y2]], col);
    }

    function sprite(rows, pal, x, y, scale) {
      var s = Math.max(1, Math.round(scale || 1));
      var ox = Math.round(x);
      var oy = Math.round(y);
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        for (var c = 0; c < row.length; c++) {
          var ch = row.charAt(c);
          if (!ch || ch === '.' || ch === ' ') continue;
          var col = pal[ch];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(ox + c * s, oy + r * s, s, s);
        }
      }
    }

    // Reusable Hand-Crafted Hero Props
    function lemon(cx, cy, scale, variant) {
      var s = Math.max(1, Math.round(scale || 2));
      var v = variant || 'gold';
      var rows = v === 'spiky' ? [
        'K....KK....K',
        '.KR.KRRK.RK.',
        '..KRRRRRRK..',
        '.KRHRRRHRDK.',
        'KRKERRRREKDK',
        'KRRWYRRWYRDK',
        'KRRRRRRRRDDK',
        '.KRREEEERDK.',
        '.KRRDDDDDDK.',
        '..KDDDDDDK..',
        '.KD.KDDK.DK.',
        'K....KK....K'
      ] : [
        '.....KKGGK..',
        '....KGGDGK..',
        '..KKKYYYYKK.',
        '.KYYHHHHYYSK',
        'KYHWYYYYYYYK',
        'KYYYYYYYYYYK',
        'KYYKYYYYKYYK',
        'KYYKYYYYKYYK',
        'KYRYYKKYYRYK',
        '.KYYSSSSSSK.',
        '..KKSSSSKK..',
        '....KKKK....'
      ];
      var pal = v === 'neon'
        ? { K: R.cyan.o, Y: R.cyan.b, H: R.cyan.h, W: R.steel.h, S: R.cyan.s, G: R.mint.b, D: R.mint.s, R: R.gold.b }
        : v === 'spiky'
        ? { K: R.coral.o, R: R.coral.b, H: R.coral.h, D: R.coral.s, W: R.steel.h, Y: R.gold.b, E: R.slate.o }
        : v === 'shadow'
        ? { K: R.violet.o, Y: R.violet.s, H: R.violet.b, W: R.violet.h, S: R.slate.b, G: R.steel.s, D: R.slate.s, R: R.coral.b }
        : v === 'mecha'
        ? { K: R.gold.o, Y: R.gold.b, H: R.gold.h, W: R.steel.h, S: R.steel.s, G: R.cyan.b, D: R.cyan.s, R: R.coral.b }
        : { K: R.gold.o, Y: R.gold.b, H: R.gold.h, W: R.steel.h, S: R.gold.s, G: R.mint.b, D: R.mint.s, R: R.coral.h };
      sprite(rows, pal, cx - 6 * s, cy - 6 * s, s);
    }

    function bomb(cx, cy, scale) {
      var s = Math.max(1, Math.round(scale || 2));
      var rows = [
        '.......YO...',
        '......KKY...',
        '.....KKO....',
        '...KKRRRRKK.',
        '..KRHRMMMRDK',
        '.KRHRMMMMMRK',
        '.KRMWRMMWRMK',
        '.KRMKRRKMRDK',
        '.KRRMRRMRRDK',
        '..KRRDDDDRK.',
        '...KKDDDDK..',
        '.....KKKK...'
      ];
      var pal = { K: R.coral.o, R: R.coral.b, D: R.coral.s, M: R.slate.b, H: R.coral.h, W: R.steel.h, Y: R.gold.h, O: R.amber.b };
      sprite(rows, pal, cx - 6 * s, cy - 6 * s, s);
    }

    function gem(cx, cy, r, ramp) {
      var rm = ramp || R.cyan;
      var sr = Math.max(4, Math.round(r || 8));
      poly([[cx, cy - sr], [cx + sr, cy], [cx, cy + sr], [cx - sr, cy]], rm.o);
      var ir = sr - 1;
      poly([[cx, cy - ir], [cx + ir, cy], [cx, cy + ir], [cx - ir, cy]], rm.b);
      tri(cx, cy - ir, cx - ir, cy, cx, cy, rm.h);
      tri(cx, cy, cx + ir, cy, cx, cy + ir, rm.s);
      rect(cx - 1, cy - Math.floor(ir * 0.5), 2, 2, R.steel.h);
    }

    function crown(cx, cy, scale) {
      var s = Math.max(1, Math.round(scale || 2));
      var rows = [
        'K...K...K',
        'KY.KYK.YK',
        'KYYKHYKYY',
        'KYRYYYYRK',
        'KYYYYYYYK',
        'KSSSSSSSK',
        '.KKKKKKK.'
      ];
      var pal = { K: R.gold.o, Y: R.gold.b, H: R.gold.h, S: R.gold.s, R: R.coral.b };
      sprite(rows, pal, cx - Math.round(4.5 * s), cy - Math.round(3.5 * s), s);
    }

    function skull(cx, cy, scale) {
      var s = Math.max(1, Math.round(scale || 2));
      var rows = [
        '..KKKKKK..',
        '.KWWWWWWK.',
        'KWHWWWWWSK',
        'KWWKWWKWWK',
        'KWWKWWKWWK',
        '.KWWKKWWK.',
        '..KWSWSK..',
        '..K.KK.K..'
      ];
      var pal = { K: R.violet.o, W: R.steel.b, H: R.steel.h, S: R.steel.s };
      sprite(rows, pal, cx - 5 * s, cy - 4 * s, s);
    }

    function heart(cx, cy, scale, col) {
      var s = Math.max(1, Math.round(scale || 2));
      var rows = [
        '.KK..KK.',
        'KHHKKRRK',
        'KHRRRRRK',
        'KRRRRSDK',
        '.KRRSDK.',
        '..KRDK..',
        '...KK...'
      ];
      var pal = { K: R.coral.o, R: col || R.coral.b, H: R.coral.h, S: R.coral.s, D: R.coral.s };
      sprite(rows, pal, cx - 4 * s, cy - Math.round(3.5 * s), s);
    }

    function hero(cx, cy, scale, cloakCol, visorCol) {
      var s = Math.max(1, Math.round(scale || 2));
      shadow(cx, cy + 5 * s, 5 * s, Math.max(2, Math.round(1.5 * s)));
      var rows = [
        '..KKKKKK..',
        '.KHHHHHHK.',
        'KCCCCCCCCK',
        'KCKVVVVKCK',
        'KCCCCCCCCK',
        '.KCCSSCCK.',
        '.KCCCCCCK.',
        '.KCK..KCK.',
        '..K....K..'
      ];
      var pal = { K: R.slate.o, C: cloakCol || R.cyan.b, H: R.steel.h, S: R.slate.b, V: visorCol || R.gold.h };
      sprite(rows, pal, cx - 5 * s, cy - Math.round(4.5 * s), s);
    }

    function flame(cx, cy, scale) {
      var s = Math.max(1, Math.round(scale || 2));
      var rows = [
        '...K...',
        '..KRK..',
        '.KROOK.',
        'KROYYRK',
        'KOYHYOK',
        'KOYHYOK',
        '.KOYYK.',
        '..KKK..'
      ];
      var pal = { K: R.amber.o, R: R.coral.b, O: R.amber.b, Y: R.gold.b, H: R.steel.h };
      sprite(rows, pal, cx - Math.round(3.5 * s), cy - 4 * s, s);
    }

    return {
      W: CW, H: CH, R: R,
      rect: rect, dither: dither, sky: sky, glow: glow, spark: spark,
      stars: stars, city: city, mountains: mountains,
      floor: floor, checkerFloor: checkerFloor, water: water, bricks: bricks,
      box: box, panel: panel, disc: disc, ring: ring, oval: oval, shadow: shadow,
      line: line, sweep: sweep, poly: poly, tri: tri, sprite: sprite,
      lemon: lemon, bomb: bomb, gem: gem, crown: crown, skull: skull,
      heart: heart, hero: hero, flame: flame
    };
  }

  var SCENES = {};

  // === part1 (01-10) ===
  (function () {
var SCENES_PART = {
  '01': function (d) {
    var R = d.R;
    // Layer 1: Midnight neon arcade room backdrop & perspective floor
    d.sky(R.slate.o, R.slate.s, R.violet.o);
    d.stars(101, 14, 22, R.violet.h, R.cyan.h);
    d.floor(47, 25, R.slate.o, R.violet.o, R.cyan.s);

    // Layer 2: Framing arcade pillars & diagonal stage spotlights
    d.glow(24, 10, 22, R.violet.s, 0.35);
    d.glow(136, 10, 22, R.cyan.s, 0.35);
    d.box(4, 0, 10, 52, R.slate.s, R.slate.h, R.slate.o, R.violet.o);
    d.rect(7, 4, 2, 42, R.cyan.b);
    d.rect(8, 4, 1, 42, R.cyan.h);
    d.box(146, 0, 10, 52, R.slate.s, R.slate.h, R.slate.o, R.violet.o);
    d.rect(151, 4, 2, 42, R.violet.b);
    d.rect(151, 4, 1, 42, R.violet.h);

    // Contact shadow & beveled 3x3 perspective arcade console table
    d.shadow(80, 67, 66, 4);
    // Extruded front chassis lip
    d.poly([[18, 60], [142, 60], [146, 66], [14, 66]], R.slate.o);
    d.poly([[20, 61], [140, 61], [143, 65], [17, 65]], R.steel.o);
    d.rect(22, 62, 116, 1, R.steel.s);
    // Decorative status LEDs along front lip
    for (var lx = 34; lx <= 126; lx += 12) {
      d.rect(lx, 63, 4, 1, (lx % 24 === 10) ? R.cyan.b : R.gold.b);
    }

    // Table top perspective surface
    d.poly([[36, 18], [124, 18], [144, 60], [16, 60]], R.steel.o);
    d.poly([[38, 19], [122, 19], [141, 59], [19, 59]], R.slate.s);
    d.line(38, 19, 122, 19, R.steel.b, 1);

    // Helper to project a perspective quad on the 3x3 pad table
    function padQuad(row, col, lift, ramp, bright) {
      var t0 = row / 3;
      var t1 = (row + 1) / 3;
      var yTop = Math.round(21 + t0 * 36) - lift;
      var yBot = Math.round(21 + t1 * 36) - 2 - lift;
      var wTop = 80 + t0 * 40;
      var wBot = 80 + t1 * 38;
      var xL0 = 80 - wTop * 0.5 + (col / 3) * wTop + 2;
      var xR0 = 80 - wTop * 0.5 + ((col + 1) / 3) * wTop - 2;
      var xL1 = 80 - wBot * 0.5 + (col / 3) * wBot + 2;
      var xR1 = 80 - wBot * 0.5 + ((col + 1) / 3) * wBot - 2;

      // Extruded side depth when popped
      if (lift > 0) {
        d.poly([[xL1, yBot], [xR1, yBot], [xR1, yBot + lift + 2], [xL1, yBot + lift + 2]], ramp.o);
        d.poly([[xL1 + 1, yBot], [xR1 - 1, yBot], [xR1 - 1, yBot + lift + 1], [xL1 + 1, yBot + lift + 1]], ramp.s);
      }
      // Outer rim
      d.poly([[xL0, yTop], [xR0, yTop], [xR1, yBot], [xL1, yBot]], ramp.o);
      // Main lit face
      d.poly([[xL0 + 1, yTop + 1], [xR0 - 1, yTop + 1], [xR1 - 1, yBot - 1], [xL1 + 1, yBot - 1]], bright ? ramp.b : ramp.s);
      // Top-left warm rim highlight
      d.line(xL0 + 1, yTop + 1, xR0 - 1, yTop + 1, bright ? ramp.h : ramp.b, 1);
      d.line(xL0 + 1, yTop + 1, xL1 + 1, yBot - 1, bright ? ramp.h : ramp.b, 1);
      if (bright) {
        d.poly([[xL0 + 4, yTop + 3], [xR0 - 4, yTop + 3], [xR1 - 5, yBot - 3], [xL1 + 5, yBot - 3]], ramp.h);
      }
    }

    // Draw back row (row 0): upper-right warns crimson!
    padQuad(0, 0, 0, R.slate, false);
    padQuad(0, 1, 0, R.slate, false);
    d.glow(110, 24, 18, R.coral.b, 0.55);
    padQuad(0, 2, 2, R.coral, true);

    // Draw middle row (row 1): center pad pops bright gold!
    padQuad(1, 0, 0, R.slate, false);
    padQuad(1, 2, 0, R.slate, false);
    d.glow(80, 36, 28, R.gold.b, 0.62);
    padQuad(1, 1, 5, R.gold, true);

    // Draw front row (row 2): bottom-left flashes electric cyan!
    d.glow(44, 51, 20, R.cyan.b, 0.58);
    padQuad(2, 0, 3, R.cyan, true);
    padQuad(2, 1, 0, R.slate, false);
    padQuad(2, 2, 0, R.slate, false);

    // Layer 3: Hero props on active pads
    // Upper-right crimson warning bomb + sparks
    d.shadow(110, 25, 7, 2);
    d.bomb(110, 19, 1);
    d.spark(117, 12, 3, R.amber.b, R.steel.h);
    d.spark(122, 17, 2, R.coral.h, R.steel.h);

    // Center hero pad: large detailed golden lemon mascot
    d.shadow(80, 37, 13, 3);
    d.lemon(80, 26, 2, 'gold');

    // Bottom-left neon cyan lemon mascot
    d.shadow(45, 53, 8, 2);
    d.lemon(45, 46, 1, 'neon');

    // Layer 4: Crackling electric arcs & sparks
    // Cyan-white lightning arc from center gold pad to bottom-left cyan pad
    d.line(66, 35, 58, 38, R.cyan.b, 2);
    d.line(58, 38, 61, 43, R.cyan.b, 2);
    d.line(61, 43, 52, 46, R.cyan.b, 2);
    d.line(66, 35, 58, 38, R.steel.h, 1);
    d.line(58, 38, 61, 43, R.steel.h, 1);
    d.line(61, 43, 52, 46, R.steel.h, 1);

    // Gold-coral electric arc crackling toward upper-right bomb pad
    d.line(92, 28, 98, 24, R.gold.b, 2);
    d.line(98, 24, 96, 19, R.coral.b, 2);
    d.line(96, 19, 103, 18, R.coral.h, 1);
    d.line(92, 28, 98, 24, R.steel.h, 1);

    // Ambient starburst accents
    d.spark(64, 17, 3, R.gold.h, R.steel.h);
    d.spark(95, 14, 2, R.gold.b, R.steel.h);
    d.spark(31, 44, 3, R.cyan.b, R.steel.h);
    d.spark(128, 40, 2, R.violet.h, R.steel.h);
  },

  '02': function (d) {
    var R = d.R;
    // Layer 1: High-tech cyber vault chamber backdrop
    d.sky(R.slate.o, R.cyan.o, R.slate.s);
    d.floor(58, 14, R.slate.o, R.cyan.o, R.mint.s);

    // Subtle cyber vault circuit lines on background wall
    d.line(10, 12, 28, 12, R.slate.b, 1);
    d.line(28, 12, 34, 18, R.slate.b, 1);
    d.line(150, 12, 132, 12, R.slate.b, 1);
    d.line(132, 12, 126, 18, R.slate.b, 1);
    d.line(12, 42, 36, 42, R.slate.b, 1);
    d.line(148, 42, 124, 42, R.slate.b, 1);
    d.rect(9, 11, 3, 3, R.cyan.s);
    d.rect(148, 11, 3, 3, R.cyan.s);
    d.rect(11, 41, 3, 3, R.mint.s);
    d.rect(146, 41, 3, 3, R.mint.s);

    // Central vault core aura
    d.glow(80, 44, 36, R.cyan.s, 0.45);
    d.glow(80, 32, 22, R.mint.b, 0.35);

    // Layer 2: Rising illuminated cyan/mint pixel lock tower beneath
    d.shadow(80, 66, 36, 4);
    // Heavy armored base plinth
    d.box(44, 59, 72, 9, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.rect(48, 62, 10, 3, R.cyan.b);
    d.rect(102, 62, 10, 3, R.cyan.b);
    d.rect(68, 61, 24, 5, R.slate.o);
    d.rect(70, 62, 20, 3, R.mint.b);
    d.rect(72, 62, 16, 1, R.mint.h);

    // Side hydraulic energy pistons flanking the lock tower
    d.box(48, 36, 7, 24, R.steel.o, R.steel.b, R.slate.o, R.slate.o);
    d.rect(50, 39, 3, 18, R.cyan.b);
    d.rect(50, 39, 1, 18, R.cyan.h);
    d.box(105, 36, 7, 24, R.steel.o, R.steel.b, R.slate.o, R.slate.o);
    d.rect(107, 39, 3, 18, R.cyan.b);
    d.rect(107, 39, 1, 18, R.cyan.h);

    // Rising tiered illuminated cyber lock segments (4 stacked tiers)
    var tiers = [
      { y: 52, w: 48, col: R.cyan },
      { y: 45, w: 44, col: R.mint },
      { y: 38, w: 40, col: R.cyan },
      { y: 31, w: 36, col: R.mint }
    ];
    for (var ti = 0; ti < tiers.length; ti++) {
      var tr = tiers[ti];
      var tx = Math.round(80 - tr.w / 2);
      d.box(tx, tr.y, tr.w, 8, R.slate.b, R.steel.b, R.slate.o, R.steel.o);
      // Glowing energy core windows inside each tier
      d.rect(tx + 4, tr.y + 2, tr.w - 8, 4, tr.col.s);
      d.rect(tx + 6, tr.y + 2, tr.w - 12, 3, tr.col.b);
      d.rect(tx + 8, tr.y + 2, tr.w - 16, 1, tr.col.h);
      // Side mechanical clamp notches
      d.rect(tx + 1, tr.y + 3, 2, 2, R.steel.h);
      d.rect(tx + tr.w - 3, tr.y + 3, 2, 2, R.steel.h);
    }

    // Glowing vertical keyhole energy channel down center of lock tower
    d.box(75, 33, 10, 26, R.slate.o, R.cyan.s, R.slate.o, R.steel.s);
    d.disc(80, 41, 4, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.rect(78, 44, 4, 12, R.cyan.b);
    d.rect(79, 44, 2, 12, R.steel.h);
    d.rect(79, 40, 2, 2, R.steel.h);

    // Layer 3: High-tech cyber vault timing bar with emerald-gold sweet-spot
    // Armored housing frame across upper center
    d.box(14, 11, 132, 17, R.steel.s, R.steel.h, R.steel.o, R.slate.o);
    d.box(18, 14, 124, 11, R.slate.o, R.slate.b, R.slate.o, R.steel.o);
    // Endcap bolts & neon accent pips
    d.rect(16, 13, 2, 2, R.cyan.b);
    d.rect(16, 24, 2, 2, R.cyan.b);
    d.rect(142, 13, 2, 2, R.cyan.b);
    d.rect(142, 24, 2, 2, R.cyan.b);

    // Recessed track tick marks
    for (var mx = 24; mx <= 136; mx += 8) {
      d.rect(mx, 15, 1, 2, R.slate.h);
      d.rect(mx, 22, 1, 2, R.slate.h);
    }

    // Emerald-mint sweet-spot outer band
    d.rect(48, 15, 64, 9, R.mint.o);
    d.rect(50, 16, 60, 7, R.mint.s);
    d.rect(58, 16, 44, 7, R.mint.b);
    d.rect(58, 16, 44, 1, R.mint.h);

    // Blazing gold precision core band
    d.rect(72, 15, 16, 9, R.gold.s);
    d.rect(74, 15, 12, 9, R.gold.b);
    d.rect(76, 15, 8, 9, R.gold.h);
    d.rect(79, 15, 2, 9, R.steel.h);

    // Gleaming steel pointer needle locking onto center gold core (x=80)
    // Upper pointer blade
    d.poly([[74, 4], [86, 4], [86, 9], [80, 16], [74, 9]], R.steel.o);
    d.poly([[75, 5], [85, 5], [85, 9], [80, 15], [75, 9]], R.steel.b);
    d.poly([[75, 5], [80, 5], [80, 15], [75, 9]], R.steel.h);
    // Lower pointer blade
    d.poly([[80, 23], [86, 29], [86, 33], [74, 33], [74, 29]], R.steel.o);
    d.poly([[80, 24], [85, 29], [85, 32], [75, 32], [75, 29]], R.steel.b);
    d.poly([[80, 24], [80, 32], [75, 32], [75, 29]], R.steel.h);
    // Crisp central vertical laser hairline
    d.rect(80, 14, 1, 11, R.steel.h);

    // Layer 4: Pixel star burst & energy action polish
    d.glow(80, 19, 18, R.gold.b, 0.55);
    d.line(69, 9, 75, 15, R.gold.h, 1);
    d.line(91, 9, 85, 15, R.gold.h, 1);
    d.line(69, 29, 75, 23, R.mint.h, 1);
    d.line(91, 29, 85, 23, R.mint.h, 1);
    d.spark(80, 19, 6, R.gold.b, R.steel.h);
    d.spark(64, 19, 3, R.mint.h, R.steel.h);
    d.spark(96, 19, 3, R.mint.h, R.steel.h);
    d.spark(44, 42, 2, R.cyan.h, R.steel.h);
    d.spark(116, 42, 2, R.cyan.h, R.steel.h);
    d.spark(80, 41, 3, R.mint.h, R.steel.h);
  },

  '03': function (d) {
    var R = d.R;
    // Layer 1: Synthwave musical arcade studio backdrop
    d.sky(R.slate.o, R.violet.o, R.slate.s);
    d.stars(303, 16, 32, R.violet.h, R.gold.h);
    d.floor(55, 17, R.slate.o, R.violet.o, R.violet.s);

    // Subtle background equalizer pillars flanking left and right
    var eqL = [14, 22, 18, 28, 16];
    for (var ei = 0; ei < eqL.length; ei++) {
      d.rect(4 + ei * 5, 54 - eqL[ei], 3, eqL[ei], R.slate.b);
      d.rect(4 + ei * 5, 54 - eqL[ei], 3, 2, (ei % 2 === 0) ? R.cyan.b : R.violet.b);
      d.rect(133 + ei * 5, 54 - eqL[4 - ei], 3, eqL[4 - ei], R.slate.b);
      d.rect(133 + ei * 5, 54 - eqL[4 - ei], 3, 2, (ei % 2 === 0) ? R.coral.b : R.mint.b);
    }

    // Blazing radiance from illuminated gold pad
    d.glow(61, 38, 34, R.gold.b, 0.58);
    d.glow(61, 38, 16, R.gold.h, 0.6);

    // Layer 2: Sleek 2x2 perspective arcade Simon-says console desk
    d.shadow(80, 67, 62, 4);
    // Thick dark console front apron
    d.poly([[18, 60], [142, 60], [145, 66], [15, 66]], R.slate.o);
    d.poly([[20, 61], [140, 61], [142, 65], [18, 65]], R.steel.o);
    d.rect(24, 62, 112, 1, R.steel.s);
    // Console deck body
    d.poly([[36, 30], [124, 30], [143, 60], [17, 60]], R.steel.o);
    d.poly([[38, 31], [122, 31], [140, 59], [20, 59]], R.slate.s);
    d.line(38, 31, 122, 31, R.steel.b, 1);

    // Layer 3: Thick 2x2 beveled arcade pads (Gold brightly lit, Cyan, Crimson, Mint)
    function simonPad(ptsTop, depth, ramp, lit) {
      var x0 = ptsTop[0][0], y0 = ptsTop[0][1];
      var x1 = ptsTop[1][0], y1 = ptsTop[1][1];
      var x2 = ptsTop[2][0], y2 = ptsTop[2][1];
      var x3 = ptsTop[3][0], y3 = ptsTop[3][1];
      // Extruded 3D side base
      d.poly([[x3, y3], [x2, y2], [x2, y2 + depth], [x3, y3 + depth]], ramp.o);
      d.poly([[x3 + 1, y3], [x2 - 1, y2], [x2 - 1, y2 + depth - 1], [x3 + 1, y3 + depth - 1]], ramp.s);
      // Pad top outline & fill
      d.poly([[x0, y0], [x1, y1], [x2, y2], [x3, y3]], ramp.o);
      d.poly([[x0 + 1, y0 + 1], [x1 - 1, y1 + 1], [x2 - 1, y2 - 1], [x3 + 1, y3 - 1]], lit ? ramp.h : ramp.b);
      // Bevel highlights
      d.line(x0 + 1, y0 + 1, x1 - 1, y1 + 1, lit ? R.steel.h : ramp.h, 1);
      d.line(x0 + 1, y0 + 1, x3 + 1, y3 - 1, lit ? R.steel.h : ramp.h, 1);
      d.line(x3 + 2, y3 - 1, x2 - 1, y2 - 1, lit ? ramp.b : ramp.s, 1);
      if (lit) {
        d.poly([[x0 + 5, y0 + 3], [x1 - 5, y1 + 3], [x2 - 6, y2 - 3], [x3 + 6, y3 - 3]], R.steel.h);
      } else {
        d.line(x0 + 4, y0 + 3, x1 - 6, y1 + 3, ramp.h, 1);
      }
    }

    // Back-left: GOLD pad (brightly illuminated & elevated!)
    simonPad([[40, 30], [77, 30], [77, 41], [32, 41]], 4, R.gold, true);
    // Back-right: CYAN pad
    simonPad([[83, 32], [120, 32], [128, 43], [83, 43]], 3, R.cyan, false);
    // Front-left: CRIMSON pad
    simonPad([[30, 46], [77, 46], [77, 56], [22, 56]], 3, R.coral, false);
    // Front-right: MINT pad
    simonPad([[83, 46], [130, 46], [138, 56], [83, 56]], 3, R.mint, false);

    // Sleek circular center hub between the 4 pads
    d.disc(80, 45, 7, R.slate.b, R.steel.o, R.steel.b, R.slate.o);
    d.disc(80, 45, 4, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.rect(79, 44, 2, 2, R.steel.h);

    // Layer 4: Expanding sound wave rings & floating colorful pixel musical notes
    d.sweep(59, 34, 15, -2.55, -0.55, R.gold.h, 1);
    d.sweep(59, 34, 22, -2.45, -0.65, R.gold.b, 1);
    d.sweep(59, 34, 29, -2.35, -0.75, R.cyan.b, 1);

    // Crisp pixel musical note sprites
    var noteSingle = [
      '...KKK..',
      '...KYHK.',
      '...KYYYK',
      '...KY.KK',
      '...KY...',
      '.KKKY...',
      'KHHYYK..',
      'KYYYYK..',
      '.KKKK...'
    ];
    var noteDouble = [
      '..KKKKKKKK.',
      '..KHHHHHHK.',
      '..KYKKKKYK.',
      '..KY....KY.',
      '..KY....KY.',
      'KKKY..KKKY.',
      'KHYK..KHYK.',
      'KYYK..KYYK.',
      '.KK....KK..'
    ];

    d.sprite(noteDouble, { K: R.gold.o, Y: R.gold.b, H: R.gold.h }, 50, 7, 1);
    d.sprite(noteSingle, { K: R.cyan.o, Y: R.cyan.b, H: R.cyan.h }, 86, 6, 1);
    d.sprite(noteSingle, { K: R.coral.o, Y: R.coral.b, H: R.coral.h }, 32, 14, 1);
    d.sprite(noteDouble, { K: R.mint.o, Y: R.mint.b, H: R.mint.h }, 106, 12, 1);
    d.sprite(noteSingle, { K: R.gold.o, Y: R.gold.h, H: R.steel.h }, 70, 15, 1);

    d.spark(46, 26, 3, R.gold.h, R.steel.h);
    d.spark(76, 12, 2, R.cyan.h, R.steel.h);
    d.spark(122, 20, 2, R.mint.h, R.steel.h);
    d.spark(26, 32, 2, R.coral.h, R.steel.h);
  },

  '04': function (d) {
    var R = d.R;
    // Layer 1: Twilight tactical arena sky & spotlights
    d.sky(R.slate.o, R.slate.s, R.violet.o);
    d.stars(404, 15, 22, R.steel.b, R.gold.h);
    d.floor(52, 20, R.slate.o, R.slate.b, R.violet.s);
    // Subtle corner arena floodlights
    d.glow(18, 6, 24, R.cyan.s, 0.35);
    d.glow(142, 6, 24, R.coral.s, 0.35);

    // Layer 2: Perspective 4x4 tactical strategy board
    d.shadow(80, 67, 68, 4);
    // Thick board side rim
    d.poly([[14, 62], [146, 62], [148, 66], [12, 66]], R.slate.o);
    d.poly([[16, 62], [144, 62], [145, 65], [15, 65]], R.steel.o);
    // Board slab outline
    d.poly([[34, 28], [126, 28], [146, 62], [14, 62]], R.steel.o);
    d.poly([[36, 29], [124, 29], [143, 61], [17, 61]], R.slate.o);

    // Render 4x4 perspective tile grid
    var tileTypes = [
      ['n', 'n', 'n', 'n'],
      ['c', 'g', 'g', 'r'],
      ['c', 'g', 'g', 'r'],
      ['m', 'n', 'n', 'r']
    ];
    for (var row = 0; row < 4; row++) {
      var t0 = row / 4;
      var t1 = (row + 1) / 4;
      var y0 = Math.round(30 + t0 * 30);
      var y1 = Math.round(30 + t1 * 30) - 1;
      var w0 = 86 + t0 * 38;
      var w1 = 86 + t1 * 38;
      for (var col = 0; col < 4; col++) {
        var xL0 = Math.round(80 - w0 * 0.5 + (col / 4) * w0) + 1;
        var xR0 = Math.round(80 - w0 * 0.5 + ((col + 1) / 4) * w0) - 1;
        var xL1 = Math.round(80 - w1 * 0.5 + (col / 4) * w1) + 1;
        var xR1 = Math.round(80 - w1 * 0.5 + ((col + 1) / 4) * w1) - 1;
        var code = tileTypes[row][col];
        var fill = R.slate.b;
        var hi = R.slate.h;
        var out = R.slate.o;
        if (code === 'c') { fill = R.cyan.s; hi = R.cyan.b; out = R.cyan.o; }
        else if (code === 'r') { fill = R.coral.s; hi = R.coral.b; out = R.coral.o; }
        else if (code === 'g') { fill = R.gold.b; hi = R.gold.h; out = R.gold.o; }
        else if (code === 'm') { fill = R.mint.b; hi = R.mint.h; out = R.mint.o; }
        d.poly([[xL0, y0], [xR0, y0], [xR1, y1], [xL1, y1]], out);
        d.poly([[xL0 + 1, y0 + 1], [xR0 - 1, y0 + 1], [xR1 - 1, y1 - 1], [xL1 + 1, y1 - 1]], fill);
        d.line(xL0 + 1, y0 + 1, xR0 - 1, y0 + 1, hi, 1);
      }
    }

    // Center golden prize glow + gleaming golden crown on center tile
    d.glow(80, 44, 22, R.gold.b, 0.55);
    d.shadow(80, 48, 11, 3);
    d.crown(80, 42, 2);

    // Mint side tile stealth glow + stealthy player claiming it!
    d.glow(33, 55, 16, R.mint.b, 0.52);
    d.hero(33, 49, 1, R.mint.b, R.mint.h);
    d.spark(23, 52, 2, R.mint.h, R.steel.h);
    d.spark(44, 57, 2, R.mint.b, R.steel.h);

    // Layer 3: Two rival pixel silhouettes leaping from opposite sides toward center crown!
    var leapRight = [
      '....KKKKK...',
      '...KHHHHHK..',
      '..KCCCCCCCK.',
      '..KCCKVVVVK.',
      '.KCCCCCCCCK.',
      'KCCCSSCCCK..',
      'KK.KCCCCK...',
      '...KCK.KCK..',
      '..KK....KK..'
    ];
    var leapLeft = [
      '...KKKKK....',
      '..KHHHHHK...',
      '.KCCCCCCCK..',
      '.KVVVKCCK...',
      '.KCCCCCCCCK.',
      '..KCCCSSCCCK',
      '...KCCCCK.KK',
      '..KCK.KCK...',
      '..KK....KK..'
    ];

    // Dynamic motion trails behind both leaping rivals
    d.line(34, 28, 52, 22, R.cyan.s, 2);
    d.line(38, 32, 54, 26, R.cyan.b, 1);
    d.line(126, 28, 108, 22, R.coral.s, 2);
    d.line(122, 32, 106, 26, R.coral.b, 1);

    // Ground shadows under mid-air rivals
    d.shadow(58, 43, 8, 2);
    d.shadow(102, 43, 8, 2);

    d.sprite(leapRight, { K: R.slate.o, H: R.cyan.h, C: R.cyan.b, S: R.cyan.s, V: R.gold.h }, 50, 14, 2);
    d.sprite(leapLeft, { K: R.slate.o, H: R.coral.h, C: R.coral.b, S: R.coral.s, V: R.gold.h }, 86, 14, 2);

    // Layer 4: Dramatic mid-air clash spark between rivals!
    d.glow(80, 21, 16, R.gold.h, 0.65);
    d.line(72, 13, 88, 29, R.gold.b, 2);
    d.line(88, 13, 72, 29, R.gold.b, 2);
    d.line(74, 15, 86, 27, R.steel.h, 1);
    d.line(86, 15, 74, 27, R.steel.h, 1);
    d.spark(80, 21, 6, R.gold.b, R.steel.h);
    d.spark(70, 10, 2, R.cyan.h, R.steel.h);
    d.spark(90, 10, 2, R.coral.h, R.steel.h);
    d.spark(80, 34, 3, R.gold.h, R.steel.h);
  },

  '05': function (d) {
    var R = d.R;
    // Layer 1: Armored stone-steel bank vault chamber brickwork
    d.bricks(0, 0, 160, 64, R.slate.s, R.slate.o, R.slate.b);
    d.rect(0, 64, 160, 8, R.slate.o);
    d.rect(0, 64, 160, 1, R.steel.s);
    d.glow(64, 34, 42, R.steel.s, 0.3);

    // Layer 2: Cracked vault seam on right spilling radiant golden treasure light!
    d.glow(106, 40, 28, R.gold.b, 0.62);
    // Dark interior cavity behind the cracked door seam
    d.rect(96, 8, 20, 56, R.gold.o);
    d.dither(98, 10, 16, 52, R.gold.b, R.amber.s);
    // Escaping golden light beams from crack
    d.tri(108, 18, 122, 12, 122, 28, R.gold.h);
    d.tri(108, 42, 122, 34, 122, 54, R.gold.b);

    // Gleaming stacked gold coins peeking through the cracked vault seam
    var coinYs = [58, 54, 50, 46, 42, 38, 56, 52, 48];
    var coinXs = [105, 106, 104, 107, 105, 106, 111, 110, 112];
    for (var ci = 0; ci < coinYs.length; ci++) {
      d.oval(coinXs[ci], coinYs[ci], 4, 2, R.gold.o);
      d.oval(coinXs[ci], coinYs[ci] - 1, 3, 1, R.gold.b);
      d.rect(coinXs[ci] - 1, coinYs[ci] - 2, 2, 1, R.gold.h);
    }

    // Massive armored steel bank vault wall frame & door slab (left/center)
    d.shadow(60, 67, 50, 4);
    d.box(12, 4, 92, 62, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(16, 8, 84, 54, R.slate.b, R.steel.b, R.slate.o, R.steel.o);

    // Heavy left armored vault hinges
    d.box(7, 14, 13, 10, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.box(7, 46, 13, 10, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(10, 17, 2, 4, R.slate.o);
    d.rect(10, 49, 2, 4, R.slate.o);

    // Protruding heavy steel locking bolts on right edge of door
    d.box(98, 17, 8, 5, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.box(98, 33, 8, 5, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.box(98, 49, 8, 5, R.steel.b, R.steel.h, R.steel.s, R.slate.o);

    // Layer 3: Huge circular vault plate & spinning brass combination dial wheel
    d.disc(58, 35, 25, R.steel.b, R.steel.o, R.steel.h, R.steel.s);
    d.disc(58, 35, 20, R.slate.b, R.slate.o, R.steel.s, R.slate.o);
    // Steel bolts around circular vault flange
    for (var bi = 0; bi < 8; bi++) {
      var ba = (bi * Math.PI) / 4;
      var bx = Math.round(58 + Math.cos(ba) * 22);
      var by = Math.round(35 + Math.sin(ba) * 22);
      d.rect(bx - 1, by - 1, 2, 2, R.steel.h);
      d.rect(bx, by, 1, 1, R.steel.o);
    }

    // Brass combination dial outer ring
    d.disc(58, 35, 14, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(58, 35, 10, R.slate.o, R.gold.o, R.slate.s, R.slate.o);
    // Crisp radial tick notches around brass dial (zero digits!)
    for (var ti = 0; ti < 12; ti++) {
      var ta = (ti * Math.PI) / 6;
      var tx0 = Math.round(58 + Math.cos(ta) * 11);
      var ty0 = Math.round(35 + Math.sin(ta) * 11);
      var tx1 = Math.round(58 + Math.cos(ta) * 13);
      var ty1 = Math.round(35 + Math.sin(ta) * 13);
      d.line(tx0, ty0, tx1, ty1, R.gold.o, 1);
    }
    // Red pointer triangle at top of vault dial
    d.tri(58, 22, 55, 17, 61, 17, R.coral.b);
    d.rect(57, 18, 2, 1, R.coral.h);

    // Spinning 3-spoke brass vault wheel handle
    var spokes = [-0.4, 1.7, 3.8];
    for (var si = 0; si < spokes.length; si++) {
      var sa = spokes[si];
      var sx = Math.round(58 + Math.cos(sa) * 9);
      var sy = Math.round(35 + Math.sin(sa) * 9);
      d.line(58, 35, sx, sy, R.gold.b, 2);
      d.line(58, 35, sx, sy, R.gold.h, 1);
      d.disc(sx, sy, 2, R.gold.h, R.gold.o, R.steel.h, R.gold.s);
    }
    d.disc(58, 35, 4, R.gold.b, R.gold.o, R.steel.h, R.gold.s);

    // Motion spin arcs around the turning dial
    d.sweep(58, 35, 17, -1.1, -0.2, R.gold.h, 1);
    d.sweep(58, 35, 17, 2.0, 2.9, R.gold.b, 1);

    // Layer 4: Red/Cyan Hot-and-Cold Temperature Indicator Bar on right!
    d.panel(125, 7, 26, 58, R.slate.o, R.steel.s, R.steel.b);
    // Vertical temperature bar housing
    d.box(133, 12, 10, 48, R.slate.s, R.steel.o, R.slate.o, R.steel.s);
    // Segmented cold-to-hot gradient bands (bottom cyan -> top blazing coral/red)
    d.rect(135, 51, 6, 7, R.cyan.s);
    d.rect(135, 44, 6, 6, R.cyan.b);
    d.rect(135, 37, 6, 6, R.cyan.h);
    d.rect(135, 30, 6, 6, R.gold.b);
    d.rect(135, 23, 6, 6, R.amber.b);
    d.rect(135, 14, 6, 8, R.coral.b);
    d.rect(136, 14, 2, 8, R.coral.h);

    // Hot indicator glowing beacon at top & cold frost pip at bottom
    d.glow(138, 17, 10, R.coral.b, 0.5);
    d.glow(138, 55, 8, R.cyan.b, 0.42);
    // Pointer chevrons sliding high into the HOT zone!
    d.tri(132, 18, 127, 15, 127, 21, R.gold.h);
    d.tri(144, 18, 149, 15, 149, 21, R.gold.h);

    // Coin & brass sparkles
    d.spark(111, 24, 3, R.gold.h, R.steel.h);
    d.spark(114, 46, 3, R.gold.b, R.steel.h);
    d.spark(52, 27, 2, R.steel.h, R.steel.h);
  },

  '06': function (d) {
    var R = d.R;
    // Layer 1: Festive neon carnival twilight sky & bunting lights
    d.sky(R.slate.o, R.violet.o, R.amber.o);
    d.stars(606, 16, 26, R.gold.h, R.coral.h);
    d.floor(58, 14, R.slate.o, R.violet.o, R.amber.s);

    // Festive carnival string lights curving across left and right upper corners
    d.sweep(16, 0, 26, 0.15, 1.45, R.steel.s, 1);
    d.sweep(144, 0, 26, 1.69, 2.99, R.steel.s, 1);
    var bulbL = [[40, 8, R.cyan.b], [34, 16, R.gold.b], [26, 22, R.coral.b], [16, 26, R.mint.b]];
    var bulbR = [[120, 8, R.coral.b], [126, 16, R.mint.b], [134, 22, R.gold.b], [144, 26, R.cyan.b]];
    for (var bi = 0; bi < bulbL.length; bi++) {
      d.disc(bulbL[bi][0], bulbL[bi][1], 2, bulbL[bi][2], R.slate.o, R.steel.h);
      d.disc(bulbR[bi][0], bulbR[bi][1], 2, bulbR[bi][2], R.slate.o, R.steel.h);
    }

    // Layer 2: Neon Carnival High-Striker Strength Tower
    d.shadow(74, 66, 42, 4);
    // Tower structural side rails & festive striped backplate
    d.box(55, 16, 20, 45, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    for (var sy = 18; sy < 58; sy += 6) {
      d.rect(57, sy, 16, 3, R.gold.b);
      d.rect(57, sy, 16, 1, R.gold.h);
    }
    // Center recessed strength-meter energy track
    d.box(61, 16, 8, 44, R.slate.o, R.steel.b, R.slate.o, R.steel.o);
    // Blazing rising energy bar shooting up to the bell!
    d.rect(63, 46, 4, 12, R.cyan.b);
    d.rect(63, 35, 4, 11, R.mint.b);
    d.rect(63, 24, 4, 11, R.gold.b);
    d.rect(63, 17, 4, 7, R.coral.h);
    d.rect(64, 18, 2, 39, R.steel.h);

    // Steel sliding striker puck slamming right under the bell!
    d.box(60, 17, 10, 4, R.steel.b, R.steel.h, R.steel.s, R.slate.o);

    // Ringing Golden Bell at the top of the tower sending shockwaves!
    d.glow(65, 11, 22, R.gold.b, 0.62);
    // Bell support rod
    d.rect(64, 14, 2, 4, R.steel.b);
    // Glossy brass dome bell
    d.disc(65, 10, 7, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.poly([[56, 13], [74, 13], [76, 16], [54, 16]], R.gold.o);
    d.poly([[57, 13], [73, 13], [74, 15], [56, 15]], R.gold.b);
    d.rect(58, 13, 8, 1, R.gold.h);
    d.rect(61, 7, 3, 2, R.steel.h);
    // Ringing shockwave arcs left & right of bell
    d.sweep(65, 11, 13, -0.7, 0.55, R.gold.h, 2);
    d.sweep(65, 11, 18, -0.6, 0.45, R.gold.b, 1);
    d.sweep(65, 11, 13, 2.55, 3.85, R.gold.h, 2);
    d.sweep(65, 11, 18, 2.65, 3.75, R.gold.b, 1);

    // Layer 3: Heavy Steel Anvil & Striker Pad at base
    // Lever bar linking tower to anvil
    d.box(46, 59, 54, 6, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    // Classic heavy steel anvil body on left-base
    d.poly([[36, 56], [56, 56], [53, 62], [44, 62]], R.steel.b);
    d.line(36, 56, 56, 56, R.steel.h, 1);
    d.box(42, 62, 16, 4, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    // Heavy steel striker anvil block on right where the mallet lands!
    d.box(78, 53, 24, 12, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.box(82, 50, 16, 4, R.amber.b, R.gold.h, R.amber.s, R.amber.o);

    // Giant Glowing Orange-Gold Mallet Smashing Down!
    // Downward swing motion arcs behind mallet
    d.sweep(108, 44, 34, -1.65, -0.55, R.amber.b, 2);
    d.sweep(108, 44, 28, -1.55, -0.45, R.gold.h, 1);
    // Thick angled wooden-steel handle sweeping from upper-right to mallet head
    d.line(101, 41, 144, 20, R.amber.o, 7);
    d.line(101, 41, 144, 20, R.amber.s, 5);
    d.line(101, 40, 143, 19, R.amber.b, 3);
    d.line(102, 39, 142, 19, R.gold.h, 1);
    // Grip pommel cap
    d.disc(144, 20, 4, R.coral.b, R.coral.o, R.coral.h, R.coral.s);

    // Massive glowing barrel mallet head smashing down onto (90, 47)
    d.glow(94, 44, 22, R.amber.b, 0.52);
    d.poly([[80, 41], [98, 32], [108, 46], [90, 55]], R.amber.o);
    d.poly([[82, 41], [98, 33], [106, 46], [90, 54]], R.amber.b);
    // Bright golden top face & warm highlight
    d.poly([[82, 41], [98, 33], [101, 38], [85, 46]], R.gold.b);
    d.line(83, 41, 97, 34, R.gold.h, 2);
    // Gleaming steel reinforcing bands around mallet barrel
    d.line(85, 39, 94, 52, R.steel.b, 2);
    d.line(94, 35, 103, 48, R.steel.b, 2);
    d.line(85, 39, 89, 44, R.steel.h, 1);
    d.line(94, 35, 98, 40, R.steel.h, 1);

    // Layer 4: Explosive impact sparks at the anvil strike!
    d.glow(89, 51, 18, R.gold.h, 0.72);
    d.line(86, 51, 74, 45, R.gold.h, 1);
    d.line(86, 52, 72, 54, R.amber.b, 1);
    d.line(95, 52, 114, 48, R.gold.h, 1);
    d.line(96, 54, 118, 56, R.amber.b, 1);
    d.line(91, 49, 85, 36, R.steel.h, 1);
    d.spark(89, 51, 6, R.gold.b, R.steel.h);
    d.spark(76, 44, 3, R.amber.b, R.steel.h);
    d.spark(111, 50, 3, R.gold.h, R.steel.h);
    d.spark(50, 11, 3, R.gold.h, R.steel.h);
    d.spark(80, 10, 3, R.gold.h, R.steel.h);
  },

  '07': function (d) {
    var R = d.R;
    // Layer 1: High-voltage reflex reactor chamber backdrop
    d.sky(R.slate.o, R.slate.s, R.mint.o);
    d.floor(58, 14, R.slate.o, R.mint.o, R.mint.b);

    // Subtle dark metallic wall ribs
    for (var rx = 14; rx < 155; rx += 22) {
      d.rect(rx, 0, 2, 58, R.slate.o);
    }

    // Massive Bayer radial emerald-mint GO blast!
    d.glow(48, 45, 42, R.mint.b, 0.68);
    d.glow(48, 45, 22, R.mint.h, 0.72);

    // Layer 2: Dramatic Arcade Traffic-Light Reactor Tower (left-center)
    d.shadow(48, 66, 26, 4);
    // Heavy base pedestal & power cable to trigger
    d.box(26, 59, 44, 8, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.rect(70, 62, 34, 3, R.slate.o);
    d.rect(70, 63, 34, 1, R.mint.b);

    // Reactor tower armored housing
    d.box(32, 4, 32, 56, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(35, 7, 26, 50, R.slate.s, R.slate.b, R.slate.o, R.slate.o);
    // Side reactor cooling fins
    for (var fy = 10; fy <= 50; fy += 8) {
      d.rect(28, fy, 4, 3, R.steel.o);
      d.rect(29, fy, 3, 1, R.steel.b);
      d.rect(64, fy, 4, 3, R.steel.o);
      d.rect(64, fy, 3, 1, R.steel.b);
    }

    // Top RED lamp (DIM / OFF)
    d.disc(48, 13, 5, R.coral.o, R.slate.o, R.coral.s, R.slate.o);
    d.rect(46, 10, 2, 1, R.coral.s);
    // Protective hood visor over red lamp
    d.rect(41, 7, 14, 2, R.steel.o);
    d.rect(42, 7, 12, 1, R.steel.b);

    // Middle AMBER lamp (DIM / OFF)
    d.disc(48, 26, 5, R.amber.o, R.slate.o, R.amber.s, R.slate.o);
    d.rect(46, 23, 2, 1, R.amber.s);
    d.rect(41, 20, 14, 2, R.steel.o);
    d.rect(42, 20, 12, 1, R.steel.b);

    // Bottom HUGE EMERALD-MINT GO LAMP (BLAZING!)
    d.disc(48, 45, 11, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.disc(48, 45, 8, R.mint.h, R.mint.b, R.steel.h, R.mint.b);
    d.disc(46, 43, 4, R.steel.h, R.mint.h, R.steel.h, R.mint.h);
    d.ring(48, 45, 13, R.mint.h, 1);

    // Layer 3: Arcade Trigger Button Pedestal & Fast Gloved Pixel Hand Strike!
    d.shadow(118, 66, 24, 4);
    // Trigger console base
    d.box(96, 51, 44, 15, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.rect(100, 56, 36, 6, R.slate.o);
    d.rect(102, 58, 32, 2, R.mint.b);
    // Huge glowing domed arcade trigger button being slammed down
    d.glow(118, 48, 16, R.cyan.b, 0.52);
    d.box(104, 46, 28, 6, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(108, 45, 20, 2, R.steel.h);
    // Impact shockwave ring around pressed button
    d.oval(118, 50, 22, 3, R.mint.h);
    d.oval(118, 50, 17, 2, R.steel.s);

    // Fast gloved pixel hand swooping down from top-right to strike the button!
    // Speed afterimage streaks behind the striking hand
    d.line(152, 6, 128, 28, R.cyan.b, 3);
    d.line(146, 2, 122, 24, R.mint.b, 2);
    d.line(156, 14, 134, 34, R.mint.h, 2);

    // Hand-crafted expressive white-and-cyan gloved pixel hand striking down
    var gloveSprite = [
      '.......KKKKK...',
      '......KCCCCCK..',
      '.....KCCHHHCCK.',
      '....KCCGGGGCCK.',
      '...KKWWWWWWKK..',
      '..KWWWHHWWWWK..',
      '.KWWWHHHWWWWK..',
      'KWWWWWWWWWWK...',
      'KWWKWWKWWSSK...',
      '.KK.KK.KSSK....',
      '.......KKK.....'
    ];
    d.sprite(gloveSprite, {
      K: R.slate.o,
      C: R.cyan.b,
      H: R.steel.h,
      G: R.gold.b,
      W: R.steel.b,
      S: R.steel.s
    }, 106, 23, 2);

    // Layer 4: Blazing Emerald-Mint Lightning Bolts & Action Polish
    // Main bolt arcing from GO lamp straight across to the trigger strike
    d.line(59, 44, 72, 39, R.mint.b, 3);
    d.line(72, 39, 80, 46, R.mint.b, 3);
    d.line(80, 46, 94, 38, R.mint.b, 3);
    d.line(94, 38, 108, 45, R.mint.b, 2);
    d.line(59, 44, 72, 39, R.steel.h, 1);
    d.line(72, 39, 80, 46, R.steel.h, 1);
    d.line(80, 46, 94, 38, R.steel.h, 1);
    d.line(94, 38, 108, 45, R.steel.h, 1);

    // Secondary upper lightning bolt shooting out of GO lamp
    d.line(58, 38, 70, 26, R.mint.h, 2);
    d.line(70, 26, 78, 29, R.mint.b, 2);
    d.line(78, 29, 92, 16, R.mint.h, 1);
    d.line(58, 38, 70, 26, R.steel.h, 1);

    // Left lightning spark off GO lamp
    d.line(36, 45, 22, 40, R.mint.b, 2);
    d.line(22, 40, 14, 46, R.mint.h, 1);
    d.line(36, 45, 22, 40, R.steel.h, 1);

    d.spark(114, 45, 5, R.gold.h, R.steel.h);
    d.spark(92, 16, 3, R.mint.h, R.steel.h);
    d.spark(18, 38, 3, R.mint.b, R.steel.h);
    d.spark(82, 33, 2, R.steel.h, R.steel.h);
  },

  '08': function (d) {
    var R = d.R;
    // Layer 1: Twilight cyberpunk city skyline backdrop
    d.sky(R.slate.o, R.violet.o, R.coral.o);
    d.stars(808, 22, 34, R.steel.h, R.gold.h);
    // Warm sunset horizon glow
    d.glow(128, 52, 34, R.amber.s, 0.45);
    d.city(808, 72, R.slate.o, R.slate.s, R.cyan.b, R.amber.b);

    // Layer 2: Industrial overhead crane beam & swinging cable
    // Crane truss boom extending from left edge across top
    d.box(0, 2, 114, 6, R.gold.s, R.gold.h, R.gold.o, R.slate.o);
    for (var cx = 6; cx < 108; cx += 10) {
      d.rect(cx, 4, 6, 2, R.slate.o);
      d.line(cx, 3, cx + 5, 6, R.gold.b, 1);
    }
    // Red warning beacon on crane tip
    d.disc(114, 4, 2, R.coral.b, R.coral.o, R.coral.h);
    d.glow(114, 4, 7, R.coral.b, 0.45);

    // Trolley carriage & angled swinging cable
    d.box(78, 7, 12, 4, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.line(84, 11, 90, 22, R.steel.b, 2);
    d.line(84, 11, 90, 22, R.steel.h, 1);
    // Heavy steel grabber clamp holding swinging block
    d.box(85, 20, 10, 4, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(79, 22, 6, 2, R.steel.b);
    d.rect(95, 22, 6, 2, R.steel.b);

    // Layer 3: Colorful stacked neon skyscraper tower rising from below
    var blocks = [
      { x: 52, y: 65, w: 50, ramp: R.violet, win: R.cyan.h },
      { x: 55, y: 57, w: 46, ramp: R.cyan,   win: R.gold.h },
      { x: 54, y: 49, w: 44, ramp: R.coral,  win: R.gold.h },
      { x: 57, y: 41, w: 40, ramp: R.mint,   win: R.steel.h },
      { x: 59, y: 33, w: 36, ramp: R.cyan,   win: R.gold.h }
    ];
    for (var bi = 0; bi < blocks.length; bi++) {
      var bl = blocks[bi];
      // Drop shadow cast onto block below
      d.rect(bl.x + 2, bl.y + 8, bl.w - 2, 1, R.slate.o);
      // 3D shaded neon skyscraper block
      d.box(bl.x, bl.y, bl.w, 8, bl.ramp.b, bl.ramp.h, bl.ramp.s, bl.ramp.o);
      // Lit pixel skyscraper windows across block face
      for (var wx = bl.x + 4; wx < bl.x + bl.w - 5; wx += 5) {
        d.rect(wx, bl.y + 3, 3, 3, bl.win);
        d.rect(wx, bl.y + 5, 3, 1, bl.ramp.s);
      }
    }

    // Swinging glowing gold neon block suspended just above tower top!
    d.glow(90, 27, 20, R.gold.b, 0.52);
    // Swing motion arcs left & right
    d.sweep(84, 11, 24, 0.95, 1.4, R.gold.h, 1);
    d.sweep(84, 11, 24, 1.7, 2.05, R.cyan.b, 1);
    d.box(72, 23, 36, 9, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    for (var swx = 76; swx < 103; swx += 5) {
      d.rect(swx, 26, 3, 3, R.steel.h);
      d.rect(swx, 28, 3, 1, R.amber.b);
    }

    // Precision cyan alignment drop-guide lines
    for (var gy = 33; gy < 46; gy += 3) {
      d.rect(59, gy - 10, 1, 2, R.cyan.h);
      d.rect(94, gy - 10, 1, 2, R.cyan.h);
    }

    // Layer 4: Freshly sliced neon pixel shard tumbling off the right edge!
    // Clean laser shear flash on the right edge of the top tower block
    d.line(95, 32, 95, 42, R.steel.h, 2);
    d.spark(95, 36, 4, R.cyan.h, R.steel.h);

    // Tumbling rotated sliced block shard falling to lower-right
    d.poly([[106, 41], [116, 44], [113, 53], [103, 50]], R.cyan.o);
    d.poly([[107, 42], [115, 45], [112, 52], [104, 49]], R.cyan.b);
    d.line(107, 42, 115, 45, R.cyan.h, 1);
    d.rect(108, 46, 3, 2, R.gold.h);

    // Tumbling pixel debris crumbs & fall motion arcs
    d.rect(101, 41, 2, 2, R.cyan.h);
    d.rect(118, 40, 2, 2, R.gold.h);
    d.rect(115, 56, 2, 2, R.cyan.b);
    d.sweep(102, 52, 14, -1.2, -0.35, R.steel.h, 1);
    d.spark(114, 37, 2, R.gold.h, R.steel.h);
    d.spark(70, 22, 3, R.gold.h, R.steel.h);
  },

  '09': function (d) {
    var R = d.R;
    // Layer 1: Industrial neon sorting factory backdrop
    d.sky(R.slate.o, R.slate.s, R.slate.b);
    d.rect(0, 62, 160, 10, R.slate.o);
    d.rect(0, 62, 160, 1, R.steel.s);
    // Factory wall vertical steel girders & subtle rivets
    for (var gx = 20; gx <= 140; gx += 40) {
      d.rect(gx, 0, 4, 62, R.slate.o);
      d.rect(gx + 1, 0, 1, 62, R.slate.h);
    }
    d.glow(80, 18, 28, R.steel.s, 0.3);

    // Layer 2: Industrial Chute, Angled Conveyor Ramps & Sorting Bins
    // Top vertical feeder chute (x=64..96, y=0..29)
    d.rect(68, 0, 24, 31, R.slate.o);
    d.box(63, 0, 6, 30, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(91, 0, 6, 30, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    // Hazard stripes along feeder chute lips
    for (var hy = 3; hy < 26; hy += 6) {
      d.rect(64, hy, 4, 2, R.gold.b);
      d.rect(92, hy, 4, 2, R.gold.b);
    }

    // Left angled conveyor belt leading to Cyan bin
    d.poly([[68, 30], [76, 38], [40, 56], [32, 48]], R.slate.o);
    d.poly([[68, 32], [74, 38], [40, 54], [34, 48]], R.steel.o);
    d.line(68, 30, 32, 48, R.cyan.b, 2);
    d.line(74, 39, 40, 56, R.cyan.s, 2);
    // Conveyor belt roller ticks
    for (var li = 0; li < 4; li++) {
      d.disc(64 - li * 8, 39 + li * 4, 2, R.steel.b, R.slate.o, R.steel.h);
    }

    // Right angled conveyor belt leading to Coral bin
    d.poly([[92, 30], [84, 38], [120, 56], [128, 48]], R.slate.o);
    d.poly([[92, 32], [86, 38], [120, 54], [126, 48]], R.steel.o);
    d.line(92, 30, 128, 48, R.coral.b, 2);
    d.line(86, 39, 120, 56, R.coral.s, 2);
    for (var ri = 0; ri < 4; ri++) {
      d.disc(96 + ri * 8, 39 + ri * 4, 2, R.steel.b, R.slate.o, R.steel.h);
    }

    // Central Mechanical Splitter Gate Hub & Pivoting Diverter Arm
    d.box(72, 36, 16, 28, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.disc(80, 38, 6, R.steel.b, R.slate.o, R.steel.h, R.steel.s);
    // Diverter blade angled right-to-left steering next cyan capsule left!
    d.line(80, 38, 88, 28, R.gold.o, 5);
    d.line(80, 38, 88, 28, R.gold.b, 3);
    d.line(80, 38, 88, 28, R.gold.h, 1);
    d.disc(80, 38, 3, R.gold.b, R.gold.o, R.steel.h, R.gold.s);
    d.sweep(80, 38, 13, -2.3, -1.7, R.gold.h, 1);

    // Left CYAN Sorting Bin (x=6..42, y=46..68)
    d.glow(24, 52, 20, R.cyan.b, 0.45);
    d.shadow(24, 68, 20, 3);
    d.poly([[6, 47], [42, 47], [38, 67], [10, 67]], R.cyan.o);
    d.poly([[8, 49], [40, 49], [36, 65], [12, 65]], R.cyan.s);
    d.box(5, 45, 38, 4, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    // Cyan diamond emblem on front of left bin
    d.gem(24, 57, 5, R.cyan);

    // Right CORAL/PINK Sorting Bin (x=118..154, y=46..68)
    d.glow(136, 52, 20, R.coral.b, 0.45);
    d.shadow(136, 68, 20, 3);
    d.poly([[118, 47], [154, 47], [150, 67], [122, 67]], R.coral.o);
    d.poly([[120, 49], [152, 49], [148, 65], [124, 65]], R.coral.s);
    d.box(117, 45, 38, 4, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    // Pink star emblem on front of right bin
    d.spark(136, 57, 5, R.coral.h, R.steel.h);

    // Layer 3: Glowing Cyan Diamond Capsules & Pink Star Capsules
    function drawCyanCapsule(cx, cy) {
      d.glow(cx, cy, 10, R.cyan.b, 0.42);
      d.box(cx - 6, cy - 5, 12, 10, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
      d.gem(cx, cy, 3, R.cyan);
      d.rect(cx - 4, cy - 3, 2, 1, R.steel.h);
    }
    function drawPinkCapsule(cx, cy) {
      d.glow(cx, cy, 10, R.coral.b, 0.42);
      d.box(cx - 6, cy - 5, 12, 10, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
      d.spark(cx, cy, 3, R.gold.h, R.steel.h);
      d.rect(cx - 4, cy - 3, 2, 1, R.steel.h);
    }

    // Dropping in top chute
    drawPinkCapsule(80, 7);
    drawCyanCapsule(80, 21);
    // Sliding down left ramp into cyan bin
    drawCyanCapsule(49, 36);
    // Sliding down right ramp into coral bin
    drawPinkCapsule(111, 36);
    // Peeking top of stacked capsules inside bins
    d.box(15, 41, 10, 5, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    d.box(135, 41, 10, 5, R.coral.b, R.coral.h, R.coral.s, R.coral.o);

    // Layer 4: Glowing Neon Directional Chevron Arrows (pure geometric chevrons!)
    function chevronLeft(cx, cy, ramp) {
      d.line(cx + 4, cy - 5, cx - 2, cy, ramp.o, 4);
      d.line(cx - 2, cy, cx + 4, cy + 5, ramp.o, 4);
      d.line(cx + 4, cy - 5, cx - 2, cy, ramp.b, 2);
      d.line(cx - 2, cy, cx + 4, cy + 5, ramp.b, 2);
      d.line(cx + 3, cy - 5, cx - 2, cy, ramp.h, 1);
    }
    function chevronRight(cx, cy, ramp) {
      d.line(cx - 4, cy - 5, cx + 2, cy, ramp.o, 4);
      d.line(cx + 2, cy, cx - 4, cy + 5, ramp.o, 4);
      d.line(cx - 4, cy - 5, cx + 2, cy, ramp.b, 2);
      d.line(cx + 2, cy, cx - 4, cy + 5, ramp.b, 2);
      d.line(cx - 3, cy - 5, cx + 2, cy, ramp.h, 1);
    }

    chevronLeft(45, 19, R.cyan);
    chevronLeft(33, 19, R.cyan);
    chevronRight(115, 19, R.coral);
    chevronRight(127, 19, R.coral);

    d.spark(80, 38, 3, R.gold.h, R.steel.h);
    d.spark(24, 44, 2, R.cyan.h, R.steel.h);
    d.spark(136, 44, 2, R.coral.h, R.steel.h);
  },

  '10': function (d) {
    var R = d.R;
    // Layer 1: Midnight parlor backdrop & spotlight over velvet table
    d.sky(R.slate.o, R.violet.o, R.slate.s);
    d.stars(1010, 14, 18, R.gold.h, R.violet.h);

    // Layer 2: Velvet midnight game table with inlaid mahogany/gold wooden rail
    d.box(0, 14, 160, 7, R.amber.s, R.gold.b, R.amber.o, R.slate.o);
    d.rect(0, 16, 160, 1, R.gold.h);
    // Rich midnight velvet felt surface with Bayer texture
    d.dither(0, 21, 160, 51, R.slate.s, R.violet.o);
    // Subtle decorative gold velvet table inlay lines
    d.line(8, 25, 152, 25, R.violet.s, 1);
    d.line(4, 67, 156, 67, R.violet.s, 1);
    // Overhead table spotlight glow
    d.glow(80, 42, 54, R.violet.s, 0.42);

    // Helper: ornate face-down card with violet diamond back
    function backCard(x, y, w, h) {
      // Soft contact shadow on velvet
      d.rect(x + 2, y + 3, w, h, R.slate.o);
      // Outer ivory-steel border & violet card body
      d.box(x, y, w, h, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
      d.box(x + 2, y + 2, w - 4, h - 4, R.violet.s, R.violet.b, R.violet.o, R.violet.o);
      // Ornate gold corner filigree pips
      d.rect(x + 4, y + 4, 2, 2, R.gold.b);
      d.rect(x + w - 6, y + 4, 2, 2, R.gold.b);
      d.rect(x + 4, y + h - 6, 2, 2, R.gold.b);
      d.rect(x + w - 6, y + h - 6, 2, 2, R.gold.b);
      // Central glowing violet diamond emblem
      d.gem(Math.round(x + w / 2), Math.round(y + h / 2), 5, R.violet);
    }

    // Angled fan spread of 4 face-down cards framing the table
    backCard(10, 32, 22, 30);
    backCard(34, 17, 22, 28);
    backCard(104, 17, 22, 28);
    backCard(128, 32, 22, 30);

    // Layer 3: Two Flipped HERO Front Cards Gleaming Gold with Matching Twin Gems/Stars!
    function frontHeroCard(cx, cy) {
      var w = 30;
      var h = 38;
      var x = cx - 15;
      var y = cy - 19;
      // Warm golden glow halo behind popped card
      d.glow(cx, cy, 22, R.gold.b, 0.52);
      // Elevated drop shadow on velvet
      d.shadow(cx + 2, y + h + 3, 15, 3);
      // Gleaming gold ornate card frame
      d.box(x, y, w, h, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
      // Warm luminous cream-ivory card face
      d.box(x + 3, y + 3, w - 6, h - 6, R.steel.h, R.steel.h, R.gold.h, R.gold.s);
      // Inner decorative gold corner gems
      d.rect(x + 5, y + 5, 2, 2, R.gold.b);
      d.rect(x + w - 7, y + 5, 2, 2, R.gold.b);
      d.rect(x + 5, y + h - 7, 2, 2, R.gold.b);
      d.rect(x + w - 7, y + h - 7, 2, 2, R.gold.b);
      // Matching radiant TWIN pixel star-gem emblem at exact center!
      d.glow(cx, cy, 11, R.cyan.b, 0.45);
      d.spark(cx, cy, 9, R.gold.b, R.gold.h);
      d.gem(cx, cy, 6, R.cyan);
      d.spark(cx, cy, 3, R.steel.h, R.steel.h);
    }

    frontHeroCard(56, 44);
    frontHeroCard(104, 44);

    // Layer 4: Twin-Match Sparkling Energy Arc Linking the Two Cards!
    d.glow(80, 22, 18, R.gold.h, 0.58);
    // Graceful electric gold & cyan arc bridging left hero card to right hero card
    d.sweep(80, 44, 26, -2.52, -0.62, R.gold.b, 3);
    d.sweep(80, 44, 26, -2.48, -0.66, R.cyan.h, 1);
    // Crackling lightning fork along the arc crest
    d.line(63, 27, 72, 21, R.steel.h, 1);
    d.line(72, 21, 80, 17, R.gold.h, 2);
    d.line(80, 17, 88, 21, R.gold.h, 2);
    d.line(88, 21, 97, 27, R.steel.h, 1);

    // Celebration match star sparkles!
    d.spark(80, 18, 6, R.gold.b, R.steel.h);
    d.spark(65, 22, 3, R.cyan.h, R.steel.h);
    d.spark(95, 22, 3, R.cyan.h, R.steel.h);
    d.spark(40, 30, 2, R.gold.h, R.steel.h);
    d.spark(120, 30, 2, R.gold.h, R.steel.h);
    d.spark(80, 56, 2, R.violet.h, R.steel.h);
  }
};

    if (typeof SCENES_PART === 'object') {
      Object.keys(SCENES_PART).forEach(function (k) { SCENES[k] = SCENES_PART[k]; });
    }
  })();


  // === part2 (11-20) ===
  (function () {
var SCENES_PART = {
  // 11: Bölge Savaşı — Tilted 5x5 neon sci-fi conquest map around a blazing central crystal core
  '11': function (d) {
    var R = d.R;

    // Layer 1: Deep tactical command sky & subtle starfield
    d.sky(R.slate.o, R.slate.s, R.slate.b);
    d.stars(1101, 24, 34, R.steel.s, R.cyan.h);
    d.glow(80, 38, 46, R.cyan.o, 0.45);
    d.glow(80, 32, 24, R.gold.s, 0.35);

    // Subtle tactical radar horizon & wing grids
    d.rect(0, 56, 160, 16, R.slate.o);
    d.rect(0, 56, 160, 1, R.slate.h);
    for (var lx = 4; lx < 160; lx += 12) {
      d.line(lx, 57, lx + (lx - 80) * 0.35, 71, R.slate.s, 1);
    }

    // Layer 2: Floating 3D isometric tactical board pedestal & contact shadow
    d.shadow(80, 65, 58, 5);
    var ox = 80;
    var oy = 14;
    var tw = 10;
    var th = 5;

    // 3D beveled front slab skirts under the 5x5 diamond
    d.poly([[ox - 50, oy + 25], [ox, oy + 50], [ox, oy + 55], [ox - 50, oy + 30]], R.slate.b);
    d.poly([[ox, oy + 50], [ox + 50, oy + 25], [ox + 50, oy + 30], [ox, oy + 55]], R.slate.s);
    d.line(ox - 50, oy + 30, ox, oy + 55, R.cyan.s, 1);
    d.line(ox, oy + 55, ox + 50, oy + 30, R.cyan.o, 1);

    // Territory faction assignment (0: cyan, 1: gold, 2: coral, 3: mint, 4: core)
    var map = [
      [0, 0, 0, 1, 1],
      [0, 0, 1, 1, 1],
      [0, 2, 4, 1, 3],
      [2, 2, 2, 3, 3],
      [2, 2, 3, 3, 3]
    ];
    var ramps = [R.cyan, R.gold, R.coral, R.mint, R.steel];

    function drawIsoTile(gx, gy, ramp, elev, contested) {
      var cx = ox + (gx - gy) * tw;
      var cy = oy + (gx + gy) * th - elev;
      var top = [cx, cy];
      var right = [cx + tw - 1, cy + th];
      var bot = [cx, cy + th * 2 - 1];
      var left = [cx - tw + 1, cy + th];

      // 3D tile thickness lip
      d.poly([left, bot, [bot[0], bot[1] + 2], [left[0], left[1] + 2]], ramp.s);
      d.poly([bot, right, [right[0], right[1] + 2], [bot[0], bot[1] + 2]], ramp.o);

      // Top diamond face
      d.poly([top, right, bot, left], ramp.b);
      // Top-left warm highlight bevel
      d.line(top[0], top[1], left[0], left[1], ramp.h, 1);
      d.line(top[0], top[1], right[0], right[1], contested ? R.steel.h : ramp.h, 1);
      // Inner recessed core pixel
      d.poly([[cx, cy + 2], [cx + 4, cy + th], [cx, cy + th * 2 - 3], [cx - 4, cy + th]], ramp.s);
      d.rect(cx - 1, cy + th - 1, 2, 2, ramp.b);
      if (contested) {
        d.line(bot[0], bot[1], right[0], right[1], R.steel.h, 1);
      }
    }

    // Layer 3: Draw all 25 isometric territory tiles back-to-front
    for (var sum = 0; sum <= 8; sum++) {
      for (var gx = 0; gx < 5; gx++) {
        var gy = sum - gx;
        if (gy < 0 || gy >= 5) continue;
        var f = map[gy][gx];
        var isCenter = (gx === 2 && gy === 2);
        var isFront = (Math.abs(gx - 2) + Math.abs(gy - 2) === 1);
        var elev = isCenter ? 3 : (isFront ? 1 : 0);
        drawIsoTile(gx, gy, ramps[f], elev, isFront);
      }
    }

    // Faction outpost turrets / flags on the 4 corner bases
    var bases = [
      { gx: 0, gy: 0, r: R.cyan },
      { gx: 4, gy: 0, r: R.gold },
      { gx: 0, gy: 4, r: R.coral },
      { gx: 4, gy: 4, r: R.mint }
    ];
    for (var bi = 0; bi < bases.length; bi++) {
      var b = bases[bi];
      var bx = ox + (b.gx - b.gy) * tw;
      var by = oy + (b.gx + b.gy) * th + 3;
      d.box(bx - 3, by - 5, 6, 5, b.r.b, b.r.h, b.r.s, b.r.o);
      d.rect(bx, by - 9, 1, 5, R.steel.h);
      d.tri(bx + 1, by - 9, bx + 6, by - 7, bx + 1, by - 5, b.r.h);
    }

    // Blazing central crystal energy core at (2,2)
    var coreX = ox;
    var coreY = oy + 20;
    d.glow(coreX, coreY - 6, 22, R.cyan.b, 0.45);
    d.glow(coreX, coreY - 7, 13, R.gold.h, 0.55);
    d.ring(coreX, coreY - 1, 12, R.cyan.h, 1);
    d.shadow(coreX, coreY + 2, 7, 2);

    // Tall faceted energy crystal obelisk
    d.poly([[coreX, coreY - 19], [coreX + 7, coreY - 6], [coreX, coreY + 1], [coreX - 7, coreY - 6]], R.cyan.o);
    d.poly([[coreX, coreY - 17], [coreX + 5, coreY - 6], [coreX, coreY - 1], [coreX - 5, coreY - 6]], R.cyan.b);
    d.tri(coreX, coreY - 17, coreX - 5, coreY - 6, coreX, coreY - 5, R.cyan.h);
    d.tri(coreX, coreY - 5, coreX + 5, coreY - 6, coreX, coreY - 1, R.cyan.s);
    d.gem(coreX, coreY - 8, 4, R.gold);
    d.rect(coreX - 1, coreY - 13, 2, 3, R.steel.h);

    // Layer 4: Expanding conquest energy arcs, clash bolts & HUD corner brackets
    d.sweep(coreX, coreY - 2, 18, -2.5, -0.7, R.gold.h, 1);
    d.sweep(coreX, coreY - 2, 18, 0.6, 2.4, R.cyan.h, 1);

    // Frontline clash sparks
    d.spark(coreX - 14, coreY + 2, 3, R.coral.h, R.steel.h);
    d.spark(coreX + 15, coreY - 2, 3, R.gold.h, R.steel.h);
    d.spark(coreX - 6, coreY - 13, 2, R.cyan.h, R.steel.h);
    d.spark(coreX + 10, coreY + 9, 2, R.mint.h, R.steel.h);
    d.spark(coreX, coreY - 21, 3, R.gold.b, R.steel.h);

    // Sleek tactical corner brackets (zero text)
    d.rect(5, 5, 8, 1, R.cyan.b);
    d.rect(5, 5, 1, 8, R.cyan.b);
    d.rect(147, 5, 8, 1, R.gold.b);
    d.rect(154, 5, 1, 8, R.gold.b);
    d.rect(5, 66, 8, 1, R.coral.b);
    d.rect(5, 59, 1, 8, R.coral.b);
    d.rect(147, 66, 8, 1, R.mint.b);
    d.rect(154, 59, 1, 8, R.mint.b);
  },

  // 12: Saat Bombası — Retro-cyber time bomb with closing steel shutters, cuttable wires & fuse sparks
  '12': function (d) {
    var R = d.R;

    // Layer 1: High-stakes armored bunker atmosphere
    d.sky(R.slate.o, R.coral.o, R.slate.s);
    d.glow(80, 34, 54, R.coral.s, 0.35);
    d.floor(58, 14, R.slate.o, R.slate.b, R.coral.s);

    // Industrial steel bulkhead wall panels & hazard caution trim
    d.box(4, 9, 24, 48, R.slate.s, R.slate.h, R.slate.o, R.steel.o);
    d.box(132, 9, 24, 48, R.slate.s, R.slate.h, R.slate.o, R.steel.o);
    for (var hy = 13; hy < 52; hy += 12) {
      d.rect(8, hy, 2, 2, R.steel.s);
      d.rect(150, hy, 2, 2, R.steel.s);
    }
    // Diagonal caution stripe bar at top
    d.rect(0, 2, 160, 4, R.slate.o);
    for (var sx = 0; sx < 160; sx += 12) {
      d.poly([[sx, 6], [sx + 5, 2], [sx + 10, 2], [sx + 5, 6]], R.gold.s);
    }

    // Layer 2: Contact shadow & trailing floor power cables
    d.shadow(80, 62, 50, 5);
    d.line(20, 48, 36, 48, R.cyan.s, 2);
    d.line(18, 53, 36, 53, R.coral.s, 2);

    // Layer 3: Hero Center-Stage Retro-Cyber Time Bomb Chassis
    // Top steel carry arch & crimson warning strobe beacon
    d.box(58, 10, 44, 7, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.rect(63, 12, 34, 4, R.slate.o);
    d.glow(80, 11, 14, R.coral.b, 0.45);
    d.disc(80, 11, 4, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    d.rect(79, 9, 2, 2, R.steel.h);

    // Main heavy armored bomb body
    d.box(32, 16, 96, 44, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(35, 19, 90, 38, R.slate.b, R.slate.h, R.slate.o, R.steel.o);
    // Corner rivets
    var rivets = [[38, 22], [120, 22], [38, 53], [120, 53]];
    for (var ri = 0; ri < rivets.length; ri++) {
      d.rect(rivets[ri][0], rivets[ri][1], 2, 2, R.steel.b);
      d.rect(rivets[ri][0], rivets[ri][1], 1, 1, R.steel.h);
    }

    // Recessed glowing crimson/gold segmented display bay (ZERO digits/letters!)
    d.box(44, 23, 72, 18, R.slate.o, R.coral.o, R.slate.s, R.steel.o);
    d.glow(80, 32, 20, R.coral.b, 0.35);

    // Glowing segmented LED bars pulsing inside the display
    var segCols = [R.coral.b, R.coral.b, R.amber.b, R.gold.b, R.gold.h, R.amber.b, R.coral.b, R.coral.b];
    for (var si = 0; si < 8; si++) {
      var bx = 56 + si * 6;
      var bh = (si === 3 || si === 4) ? 10 : ((si === 2 || si === 5) ? 8 : 6);
      d.rect(bx, 32 - Math.floor(bh / 2), 4, bh, segCols[si]);
      d.rect(bx, 32 - Math.floor(bh / 2), 4, 1, R.steel.h);
    }
    // Pulsing horizontal danger divider line
    d.rect(47, 38, 66, 1, R.coral.s);

    // Heavy armored steel shutters closing inward over left & right of display!
    // Left shutter
    d.box(44, 23, 18, 18, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    d.line(47, 25, 57, 39, R.steel.s, 1);
    d.line(52, 25, 60, 36, R.steel.s, 1);
    d.rect(60, 25, 2, 14, R.gold.b);
    d.rect(61, 27, 2, 3, R.gold.h);
    d.rect(61, 34, 2, 3, R.gold.h);

    // Right shutter
    d.box(98, 23, 18, 18, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    d.line(101, 25, 111, 39, R.steel.s, 1);
    d.line(106, 25, 114, 36, R.steel.s, 1);
    d.rect(98, 25, 2, 14, R.gold.b);
    d.rect(97, 27, 2, 3, R.gold.h);
    d.rect(97, 34, 2, 3, R.gold.h);

    // Shutter motion arrows pushing inward
    d.tri(40, 32, 43, 29, 43, 35, R.gold.h);
    d.tri(120, 32, 117, 29, 117, 35, R.gold.h);

    // Colorful cuttable wires bay along bottom (cyan, gold, coral)
    d.box(46, 44, 68, 11, R.slate.o, R.slate.s, R.slate.o, R.steel.o);
    // Wire terminal clamps
    for (var wi = 0; wi < 3; wi++) {
      var wy = 46 + wi * 3;
      d.rect(47, wy, 3, 2, R.steel.b);
      d.rect(110, wy, 3, 2, R.steel.b);
    }
    // Cyan wire (curved loop, intact)
    d.line(50, 46, 72, 45, R.cyan.o, 3);
    d.line(72, 45, 92, 47, R.cyan.o, 3);
    d.line(92, 47, 110, 46, R.cyan.o, 3);
    d.line(50, 46, 72, 45, R.cyan.b, 1);
    d.line(72, 45, 92, 47, R.cyan.b, 1);
    d.line(92, 47, 110, 46, R.cyan.b, 1);
    d.rect(62, 45, 8, 1, R.cyan.h);

    // Gold wire (wavy, intact)
    d.line(50, 49, 76, 51, R.gold.o, 3);
    d.line(76, 51, 110, 49, R.gold.o, 3);
    d.line(50, 49, 76, 51, R.gold.b, 1);
    d.line(76, 51, 110, 49, R.gold.b, 1);
    d.rect(74, 50, 7, 1, R.gold.h);

    // Red wire (dramatically looping & sparking!)
    d.line(50, 52, 74, 54, R.coral.o, 3);
    d.line(86, 54, 110, 52, R.coral.o, 3);
    d.line(50, 52, 74, 54, R.coral.b, 1);
    d.line(86, 54, 110, 52, R.coral.b, 1);
    d.rect(58, 52, 6, 1, R.coral.h);
    // Sparking cut gap in red wire
    d.spark(80, 54, 3, R.cyan.h, R.steel.h);

    // Sleek pixel wire-cutter jaws on bottom right reaching toward wires
    d.line(124, 62, 138, 69, R.coral.b, 3);
    d.line(120, 65, 132, 71, R.coral.b, 3);
    d.poly([[114, 55], [123, 57], [125, 62], [119, 63]], R.steel.b);
    d.line(114, 55, 122, 57, R.steel.h, 1);
    d.disc(122, 61, 2, R.steel.s, R.slate.o, R.steel.h, R.steel.o);

    // Curving braided fuse & blazing sparks on top-right of bomb
    d.box(108, 12, 8, 5, R.gold.s, R.gold.h, R.gold.o, R.slate.o);
    d.sweep(122, 14, 10, -2.9, -0.5, R.amber.s, 2);
    d.sweep(122, 14, 10, -2.9, -0.6, R.gold.b, 1);

    // Layer 4: Flickering fuse fire, tick shockwaves & embers
    d.glow(132, 10, 16, R.amber.b, 0.55);
    d.flame(132, 10, 2);
    d.spark(132, 9, 4, R.gold.h, R.steel.h);
    d.spark(141, 14, 2, R.amber.h, R.steel.h);
    d.spark(125, 6, 2, R.coral.h, R.steel.h);
    d.spark(138, 5, 2, R.gold.b, R.steel.h);

    // Ticking shockwave arcs flanking bomb
    d.sweep(26, 36, 12, 2.3, 4.0, R.coral.h, 1);
    d.sweep(21, 36, 16, 2.4, 3.9, R.coral.b, 1);
    d.sweep(134, 36, 12, -0.8, 0.8, R.coral.h, 1);
    d.sweep(139, 36, 16, -0.7, 0.7, R.coral.b, 1);
  },

  // 13: Lazer Sıçrama — 3 vertical cyber corridor lanes, crimson laser beams & hero leaping for cyan diamond
  '13': function (d) {
    var R = d.R;

    // Layer 1: High-tech cyber corridor atmosphere
    d.sky(R.slate.o, R.slate.s, R.violet.o);
    d.stars(1303, 18, 22, R.steel.s, R.cyan.b);

    // Layer 2: 3 Vertical Perspective Cyber Corridor Lanes
    // Left lane (danger), Center lane (safe!), Right lane (danger)
    d.poly([[18, 4], [52, 4], [46, 71], [4, 71]], R.slate.s);
    d.poly([[60, 4], [100, 4], [108, 71], [52, 71]], '#1A2444');
    d.poly([[108, 4], [142, 4], [156, 71], [114, 71]], R.slate.s);

    // Soft safe-zone mint/cyan glow down the center lane
    d.glow(80, 40, 30, R.cyan.s, 0.35);

    // Perspective horizontal corridor floor rungs
    var rungYs = [12, 20, 30, 42, 56, 68];
    for (var ri = 0; ri < rungYs.length; ri++) {
      var ry = rungYs[ri];
      var t = (ry - 4) / 67;
      var l0 = Math.round(18 - 14 * t);
      var l1 = Math.round(52 - 6 * t);
      var c0 = Math.round(60 - 8 * t);
      var c1 = Math.round(100 + 8 * t);
      var r0 = Math.round(108 + 6 * t);
      var r1 = Math.round(142 + 14 * t);
      d.rect(l0, ry, l1 - l0, 1, R.slate.b);
      d.rect(c0, ry, c1 - c0, 1, R.cyan.o);
      d.rect(r0, ry, r1 - r0, 1, R.slate.b);
    }

    // Glowing vertical neon corridor divider rails
    d.line(18, 4, 4, 71, R.violet.b, 2);
    d.line(52, 4, 46, 71, R.cyan.b, 2);
    d.line(60, 4, 52, 71, R.cyan.h, 2);
    d.line(100, 4, 108, 71, R.cyan.h, 2);
    d.line(108, 4, 114, 71, R.cyan.b, 2);
    d.line(142, 4, 156, 71, R.violet.b, 2);

    // Laser emitter turrets mounted on lane borders
    var emitters = [
      [11, 24], [47, 24], [7, 45], [45, 45],
      [108, 31], [146, 31], [111, 52], [151, 52]
    ];
    for (var ei = 0; ei < emitters.length; ei++) {
      d.box(emitters[ei][0] - 3, emitters[ei][1] - 3, 6, 6, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
      d.rect(emitters[ei][0] - 1, emitters[ei][1] - 1, 2, 2, R.coral.h);
    }

    // Layer 3: Searing Horizontal Crimson Laser Beams Slicing Left & Right Lanes
    function drawLaser(x0, x1, y) {
      d.glow((x0 + x1) / 2, y, 16, R.coral.b, 0.4);
      d.rect(x0, y - 3, x1 - x0, 7, R.coral.o);
      d.rect(x0, y - 2, x1 - x0, 5, R.coral.s);
      d.rect(x0, y - 1, x1 - x0, 3, R.coral.b);
      d.rect(x0, y, x1 - x0, 1, R.steel.h);
      d.spark(x0 + 1, y, 3, R.coral.h, R.steel.h);
      d.spark(x1 - 1, y, 3, R.coral.h, R.steel.h);
    }

    drawLaser(14, 46, 24);
    drawLaser(10, 44, 45);
    drawLaser(111, 145, 31);
    drawLaser(114, 150, 52);

    // Warning danger chevrons on left & right lanes
    d.tri(28, 32, 34, 38, 22, 38, R.coral.b);
    d.tri(28, 34, 32, 37, 24, 37, R.gold.h);
    d.tri(131, 39, 137, 45, 125, 45, R.coral.b);
    d.tri(131, 41, 135, 44, 127, 44, R.gold.h);

    // Gleaming Cyan Diamond floating high in safe center lane
    d.glow(85, 17, 18, R.cyan.b, 0.55);
    d.gem(85, 17, 9, R.cyan);
    d.spark(95, 11, 2, R.cyan.h, R.steel.h);
    d.spark(74, 13, 2, R.steel.h, R.cyan.h);

    // Hero leap arc trail springing from left lane into safe center lane
    d.sweep(58, 56, 24, -2.5, -1.1, R.mint.b, 2);
    d.sweep(58, 56, 22, -2.4, -1.2, R.cyan.h, 1);

    // Contact shadow far below on the safe center lane floor (emphasizing mid-air height!)
    d.shadow(78, 63, 12, 3);
    d.ring(78, 63, 8, R.mint.b, 1);

    // Custom dynamic mid-air leaping pixel hero sprite reaching up toward the cyan diamond!
    var heroRows = [
      '.........KKK.',
      '........KCCK.',
      '....KKKKKCK..',
      '...KHHHCCK...',
      '..KCCVVCCK...',
      '.KGGCCCCK....',
      'KGGGCKCCK....',
      '.KK..KCCKK...',
      '....KCCKCCK..',
      '...KCCK..KCK.',
      '...KKK....KK.'
    ];
    var heroPal = {
      K: R.slate.o,
      C: R.mint.b,
      H: R.mint.h,
      V: R.gold.h,
      G: R.gold.b
    };
    d.sprite(heroRows, heroPal, 64, 24, 2);

    // Layer 4: Dynamic action speed lines & energy sparkles
    d.line(62, 50, 62, 58, R.mint.h, 1);
    d.line(96, 46, 96, 56, R.cyan.b, 1);
    d.line(71, 48, 71, 55, R.cyan.h, 1);
    d.spark(82, 24, 3, R.gold.h, R.steel.h);
    d.spark(56, 36, 2, R.mint.h, R.steel.h);
    d.spark(104, 22, 2, R.cyan.h, R.steel.h);
  },

  // 14: Ritim Nabzı — Synthwave concert stage, equalizer bars, morphing star core & shrinking rings
  '14': function (d) {
    var R = d.R;

    // Layer 1: Neon synthwave concert backdrop & twin stage spotlights
    d.sky(R.slate.o, R.violet.o, R.coral.o);
    d.stars(1404, 28, 38, R.violet.h, R.cyan.h);

    // Angled concert spotlight beams from overhead truss
    d.poly([[14, 5], [24, 5], [64, 60], [32, 60]], '#2D1A58');
    d.poly([[136, 5], [146, 5], [128, 60], [96, 60]], '#2D1A58');

    // Overhead concert lighting truss
    d.rect(0, 2, 160, 4, R.slate.o);
    for (var tx = 4; tx < 160; tx += 12) {
      d.line(tx, 2, tx + 6, 5, R.slate.h, 1);
      d.line(tx + 6, 5, tx + 12, 2, R.slate.h, 1);
    }
    var lampCols = [R.cyan.b, R.gold.b, R.coral.b, R.mint.b, R.violet.b];
    for (var li = 0; li < 8; li++) {
      var lx = 14 + li * 19;
      d.box(lx - 2, 5, 5, 3, R.steel.s, R.steel.h, R.steel.o, R.slate.o);
      d.rect(lx - 1, 7, 3, 2, lampCols[li % lampCols.length]);
    }

    // Layer 2: Rising Synthwave Equalizer Bars along bottom
    d.rect(0, 58, 160, 14, R.slate.o);
    d.rect(0, 58, 160, 1, R.violet.b);
    var eqHeights = [18, 26, 20, 30, 16, 12, 10, 14, 18, 14, 10, 12, 16, 30, 20, 26, 18, 22];
    for (var ei = 0; ei < eqHeights.length; ei++) {
      var ex = 4 + ei * 8 + (ei >= 9 ? 4 : 0);
      if (ex > 152) continue;
      var eh = eqHeights[ei];
      var segs = Math.floor(eh / 3);
      for (var sg = 0; sg < segs; sg++) {
        var sy = 67 - sg * 3;
        var col = sg < 2 ? R.violet.b : (sg < 4 ? R.coral.b : (sg < 6 ? R.amber.b : (sg < 8 ? R.gold.b : R.cyan.h)));
        d.rect(ex, sy, 6, 2, col);
      }
      // Floating bright peak cap
      d.rect(ex, 67 - segs * 3 - 2, 6, 1, R.steel.h);
    }

    // Layer 3: Concentric Shrinking Neon Cyan & Gold Rings + Faceted Star/Diamond Core
    var cx = 80;
    var cy = 33;
    d.glow(cx, cy, 32, R.violet.b, 0.45);
    d.glow(cx, cy, 20, R.cyan.b, 0.5);

    // Outer shrinking cyan ring (segmented)
    d.sweep(cx, cy, 26, -0.5, 1.2, R.cyan.b, 2);
    d.sweep(cx, cy, 26, 1.7, 2.9, R.cyan.b, 2);
    d.sweep(cx, cy, 26, 3.4, 5.2, R.cyan.b, 2);
    d.ring(cx, cy, 26, R.cyan.h, 1);

    // Mid shrinking gold timing ring
    d.ring(cx, cy, 19, R.gold.o, 4);
    d.ring(cx, cy, 19, R.gold.b, 2);
    d.sweep(cx, cy, 19, -2.5, -0.6, R.gold.h, 1);
    // Cardinal beat markers on gold ring
    d.rect(cx - 1, cy - 21, 3, 4, R.steel.h);
    d.rect(cx - 1, cy + 18, 3, 4, R.steel.h);
    d.rect(cx - 21, cy - 1, 4, 3, R.steel.h);
    d.rect(cx + 18, cy - 1, 4, 3, R.steel.h);

    // Inner cyan pulse ring
    d.ring(cx, cy, 13, R.cyan.h, 1);

    // Large faceted morphing 8-point star/diamond geometric core
    // Secondary diagonal star points (coral/violet)
    var dPts = [
      [cx - 10, cy - 10], [cx, cy - 5], [cx + 10, cy - 10], [cx + 5, cy],
      [cx + 10, cy + 10], [cx, cy + 5], [cx - 10, cy + 10], [cx - 5, cy]
    ];
    d.poly(dPts, R.coral.o);
    d.tri(cx, cy, cx - 9, cy - 9, cx, cy - 4, R.coral.h);
    d.tri(cx, cy, cx + 9, cy - 9, cx + 4, cy, R.coral.b);
    d.tri(cx, cy, cx + 9, cy + 9, cx, cy + 4, R.coral.s);
    d.tri(cx, cy, cx - 9, cy + 9, cx - 4, cy, R.coral.b);

    // Primary cardinal 4-point star (gold & cyan facets)
    var sPts = [
      [cx, cy - 15], [cx + 5, cy - 5], [cx + 15, cy], [cx + 5, cy + 5],
      [cx, cy + 15], [cx - 5, cy + 5], [cx - 15, cy], [cx - 5, cy - 5]
    ];
    d.poly(sPts, R.gold.o);
    d.tri(cx, cy - 13, cx - 4, cy - 4, cx, cy, R.gold.h);
    d.tri(cx, cy - 13, cx + 4, cy - 4, cx, cy, R.gold.b);
    d.tri(cx + 13, cy, cx + 4, cy - 4, cx, cy, R.gold.b);
    d.tri(cx + 13, cy, cx + 4, cy + 4, cx, cy, R.gold.s);
    d.tri(cx, cy + 13, cx + 4, cy + 4, cx, cy, R.gold.s);
    d.tri(cx, cy + 13, cx - 4, cy + 4, cx, cy, R.gold.b);
    d.tri(cx - 13, cy, cx - 4, cy + 4, cx, cy, R.gold.b);
    d.tri(cx - 13, cy, cx - 4, cy - 4, cx, cy, R.gold.h);

    // Blazing diamond heart inside core
    d.gem(cx, cy, 6, R.cyan);
    d.rect(cx - 1, cy - 1, 2, 2, R.steel.h);

    // Layer 4: Floating Pixel Musical Notes & Rhythm Sparks
    var noteSingle = [
      '...KKK',
      '...KCK',
      '...KCK',
      '...KCK',
      '.KKKCK',
      'KHHCCK',
      'KCCCCK',
      '.KKKK.'
    ];
    var noteDouble = [
      '..KKKKKKKK',
      '..KCCCCCCK',
      '..KCK..KCK',
      '..KCK..KCK',
      'KKKCKKKKCK',
      'KHCCKKHCCK',
      '.KKK..KKK.'
    ];
    d.sprite(noteDouble, { K: R.slate.o, C: R.cyan.b, H: R.cyan.h }, 22, 16, 2);
    d.sprite(noteSingle, { K: R.slate.o, C: R.gold.b, H: R.gold.h }, 126, 14, 2);
    d.sprite(noteSingle, { K: R.slate.o, C: R.coral.b, H: R.coral.h }, 36, 36, 1);
    d.sprite(noteDouble, { K: R.slate.o, C: R.mint.b, H: R.mint.h }, 118, 34, 1);

    // Soundwave ripple arcs & sparkles
    d.sweep(cx, cy, 34, -0.45, 0.45, R.gold.h, 1);
    d.sweep(cx, cy, 34, 2.69, 3.59, R.cyan.h, 1);
    d.spark(48, 18, 3, R.gold.h, R.steel.h);
    d.spark(112, 20, 3, R.cyan.h, R.steel.h);
    d.spark(52, 46, 2, R.coral.h, R.steel.h);
    d.spark(108, 46, 2, R.mint.h, R.steel.h);
  },

  // 15: Kod Söken — Cyber hacker terminal displaying glowing pixel directional arrow keys & unlocked padlock
  '15': function (d) {
    var R = d.R;

    // Layer 1: Dark cyber motherboard background with glowing PCB circuit traces
    d.sky(R.slate.o, R.slate.s, R.mint.o);
    d.glow(80, 36, 56, R.cyan.o, 0.4);
    d.glow(134, 20, 22, R.mint.b, 0.4);

    // Glowing orthogonal + 45-degree PCB circuit traces
    var traces = [
      [[0, 12], [10, 12], [16, 18]],
      [[0, 28], [8, 28], [14, 28]],
      [[0, 52], [9, 52], [16, 45]],
      [[160, 44], [150, 44], [144, 50]],
      [[160, 58], [146, 58], [138, 66]],
      [[34, 71], [34, 64], [42, 58]],
      [[112, 71], [112, 65], [120, 59]]
    ];
    for (var ti = 0; ti < traces.length; ti++) {
      var tr = traces[ti];
      var col = (ti % 2 === 0) ? R.cyan.s : R.mint.s;
      for (var pi = 0; pi < tr.length - 1; pi++) {
        d.line(tr[pi][0], tr[pi][1], tr[pi + 1][0], tr[pi + 1][1], col, 1);
      }
      var last = tr[tr.length - 1];
      d.disc(last[0], last[1], 2, R.cyan.b, R.slate.o, R.cyan.h, R.cyan.s);
    }

    // Layer 2: Sleek Retro-Cyber Hacker Terminal Monitor Frame
    d.shadow(80, 66, 66, 4);
    d.box(12, 8, 134, 56, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(16, 12, 126, 48, R.slate.o, R.slate.b, R.slate.o, R.steel.o);

    // Subtle CRT scanlines inside screen
    for (var sy = 14; sy < 58; sy += 3) {
      d.rect(18, sy, 122, 1, '#161430');
    }

    // Top terminal header bar with 3 glowing status LEDs (zero text!)
    d.rect(17, 13, 124, 6, R.slate.s);
    d.rect(17, 19, 124, 1, R.cyan.s);
    d.disc(22, 16, 2, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    d.disc(29, 16, 2, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(36, 16, 2, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    // Decorative code-pulse bars in header
    d.rect(46, 15, 16, 2, R.cyan.s);
    d.rect(66, 15, 10, 2, R.cyan.b);
    d.rect(80, 15, 22, 2, R.mint.s);

    // Layer 3: Row of 4 Bold Colorful Directional Arrow Keys (UP, LEFT, RIGHT, DOWN)
    function drawArrowKey(x, y, dir, ramp, active) {
      var w = 23;
      var h = 22;
      if (active) {
        d.glow(x + 11, y + 11, 15, ramp.b, 0.45);
      }
      // Keycap 3D base skirt & top bevel
      d.box(x, y, w, h, ramp.s, ramp.b, ramp.o, R.slate.o);
      d.box(x + 2, y + 2, w - 4, h - 6, ramp.b, ramp.h, ramp.s, ramp.o);

      var cx = x + 11;
      var cy = y + 9;
      if (dir === 'up') {
        d.tri(cx, cy - 5, cx + 6, cy + 1, cx - 6, cy + 1, R.steel.h);
        d.rect(cx - 2, cy + 1, 5, 4, R.steel.h);
      } else if (dir === 'left') {
        d.tri(cx - 5, cy, cx + 1, cy - 5, cx + 1, cy + 5, R.steel.h);
        d.rect(cx + 1, cy - 2, 4, 5, R.steel.h);
      } else if (dir === 'right') {
        d.tri(cx + 5, cy, cx - 1, cy - 5, cx - 1, cy + 5, R.steel.h);
        d.rect(cx - 5, cy - 2, 4, 5, R.steel.h);
      } else {
        d.tri(cx, cy + 5, cx + 6, cy - 1, cx - 6, cy - 1, R.steel.h);
        d.rect(cx - 2, cy - 5, 5, 4, R.steel.h);
      }
    }

    drawArrowKey(21, 24, 'up', R.cyan, true);
    drawArrowKey(48, 24, 'left', R.gold, true);
    drawArrowKey(75, 24, 'right', R.coral, true);
    drawArrowKey(102, 24, 'down', R.violet, true);

    // Glowing sequence link pulses connecting the 4 arrow keys
    d.rect(44, 34, 4, 2, R.cyan.h);
    d.rect(71, 34, 4, 2, R.gold.h);
    d.rect(98, 34, 4, 2, R.coral.h);

    // Bottom sequence completion bar inside screen
    d.box(21, 50, 104, 6, R.slate.s, R.slate.h, R.slate.o, R.cyan.o);
    for (var bi = 0; bi < 8; bi++) {
      var bcol = bi < 6 ? R.mint.b : (bi === 6 ? R.cyan.b : R.gold.h);
      d.rect(24 + bi * 12, 52, 10, 2, bcol);
    }

    // Unlocked Emerald-Mint Padlock popping dramatically on upper-right!
    var lx = 135;
    var ly = 24;
    d.glow(lx, ly, 18, R.mint.b, 0.55);
    // Open angled silver shackle
    d.sweep(lx + 4, ly - 9, 7, -3.1, -0.3, R.steel.o, 4);
    d.sweep(lx + 4, ly - 9, 7, -3.0, -0.4, R.steel.b, 2);
    d.sweep(lx + 4, ly - 9, 7, -2.9, -1.2, R.steel.h, 1);
    d.rect(lx - 3, ly - 10, 3, 6, R.steel.b);
    d.rect(lx - 3, ly - 10, 1, 6, R.steel.h);
    // Shaded emerald-mint padlock body
    d.box(lx - 10, ly - 4, 20, 17, R.mint.b, R.mint.h, R.mint.s, R.mint.o);
    d.box(lx - 7, ly - 1, 14, 11, R.mint.s, R.mint.b, R.mint.o, null);
    // Keyhole silhouette
    d.disc(lx, ly + 3, 2, R.slate.o, null, null, null);
    d.tri(lx, ly + 3, lx + 2, ly + 8, lx - 2, ly + 8, R.slate.o);

    // Layer 4: Data packet sparks & celebration glints
    d.spark(lx - 10, ly - 10, 3, R.mint.h, R.steel.h);
    d.spark(lx + 11, ly - 6, 3, R.gold.h, R.steel.h);
    d.spark(lx + 8, ly + 12, 2, R.cyan.h, R.steel.h);
    d.spark(114, 21, 3, R.violet.h, R.steel.h);
    d.rect(8, 27, 2, 2, R.cyan.h);
    d.rect(149, 43, 2, 2, R.mint.h);
  },

  // 16: Pikselli Kayıp — Museum showcase shelf of relics, empty center dotted silhouette & magnifying glass
  '16': function (d) {
    var R = d.R;

    // Layer 1: Grand midnight museum gallery wall & checkerboard floor
    d.sky(R.slate.o, R.violet.o, R.slate.s);
    // Subtle vertical museum velvet wallpaper panels
    for (var wx = 6; wx < 160; wx += 16) {
      d.rect(wx, 6, 6, 46, '#211842');
    }
    d.checkerFloor(56, 16, R.slate.s, R.slate.o, 12);

    // Overhead spotlight rail & dramatic center spotlight cone
    d.rect(0, 2, 160, 4, R.slate.o);
    d.rect(0, 5, 160, 1, R.steel.s);
    // Spotlight volumetric cone beaming onto empty center pedestal
    d.poly([[74, 7], [86, 7], [104, 48], [56, 48]], '#2B2B5C');
    d.glow(80, 30, 24, R.cyan.s, 0.35);
    d.glow(80, 22, 14, R.cyan.h, 0.25);

    var lampXs = [24, 52, 80, 108, 136];
    for (var li = 0; li < lampXs.length; li++) {
      var lx = lampXs[li];
      d.box(lx - 3, 4, 6, 4, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
      d.rect(lx - 2, 7, 4, 1, li === 2 ? R.cyan.h : R.gold.h);
    }

    // Layer 2: Illuminated Museum Showcase Shelf & 5 Velvet Pedestals
    d.shadow(80, 62, 72, 4);
    // Ornate wooden & brass display counter
    d.box(8, 46, 144, 12, R.amber.s, R.gold.b, R.amber.o, R.slate.o);
    d.rect(10, 48, 140, 2, R.gold.s);
    d.rect(12, 51, 136, 5, R.amber.o);
    // Support pillars
    d.box(16, 57, 10, 12, R.amber.o, R.amber.s, R.slate.o, R.slate.o);
    d.box(134, 57, 10, 12, R.amber.o, R.amber.s, R.slate.o, R.slate.o);

    // 5 individual plush velvet mini-pedestals
    for (var pi = 0; pi < lampXs.length; pi++) {
      var px = lampXs[pi];
      var isCenter = (pi === 2);
      d.box(px - 10, 42, 20, 6, isCenter ? R.cyan.o : R.coral.o, isCenter ? R.cyan.b : R.coral.b, R.slate.o, R.slate.o);
      d.rect(px - 8, 42, 16, 1, isCenter ? R.cyan.h : R.gold.b);
    }

    // Relic 1 (x=24): Golden Jeweled Crown
    d.glow(24, 34, 11, R.gold.s, 0.35);
    d.crown(24, 34, 2);

    // Relic 2 (x=52): Faceted Crimson Ruby Gem
    d.glow(52, 33, 11, R.coral.s, 0.35);
    d.gem(52, 33, 7, R.coral);

    // Relic 3 (x=80, CENTER): EMPTY PEDESTAL with Pulsing Cyan Dotted Silhouette!
    d.glow(80, 31, 15, R.cyan.b, 0.4);
    var silRows = [
      '...C.C...',
      '.C.....C.',
      'C.......C',
      '.C.....C.',
      '..C...C..',
      '...C.C...',
      '....C....',
      '..C...C..',
      '.C.C.C.C.'
    ];
    d.sprite(silRows, { C: R.cyan.h }, 71, 21, 2);
    // Faint inner phantom shimmer
    d.rect(79, 25, 2, 2, R.cyan.b);
    d.rect(77, 29, 6, 1, R.cyan.s);

    // Relic 4 (x=108): Glowing Emerald Potion Flask
    d.glow(108, 33, 11, R.mint.s, 0.35);
    var potRows = [
      '...KKK...',
      '...KAK...',
      '..KSSSK..',
      '...KSK...',
      '..KGGGK..',
      '.KGHGGDK.',
      'KGHGGGGDK',
      'KGGGGGGDK',
      '.KGGGGDK.',
      '..KKKKK..'
    ];
    d.sprite(potRows, { K: R.mint.o, A: R.amber.b, S: R.steel.h, G: R.mint.b, H: R.mint.h, D: R.mint.s }, 99, 22, 2);

    // Relic 5 (x=136): Ornate Golden Skeleton Key
    d.glow(136, 33, 11, R.gold.s, 0.35);
    var keyRows = [
      '..KKKK...',
      '.KYHHYK..',
      'KYK..KYK.',
      '.KYSSYK..',
      '..KYYK...',
      '...KYK...',
      '...KYKKK.',
      '...KYK...',
      '...KYKK..',
      '...KKK...'
    ];
    d.sprite(keyRows, { K: R.gold.o, Y: R.gold.b, H: R.gold.h, S: R.gold.s }, 128, 22, 2);

    // Layer 3: Hero Detective Magnifying Glass Inspecting the Empty Center Pedestal
    var mx = 91;
    var my = 35;
    // Chunky mahogany handle angled down-right
    d.line(mx + 8, my + 8, mx + 22, my + 22, R.amber.o, 6);
    d.line(mx + 8, my + 8, mx + 22, my + 22, R.amber.b, 3);
    d.line(mx + 9, my + 7, mx + 21, my + 19, R.amber.h, 1);
    // Brass ferrule collar
    d.disc(mx + 8, my + 8, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);

    // Magnifying lens glass glint & bright cyan rim reflection
    d.line(mx - 6, my - 3, mx - 2, my - 7, R.steel.h, 2);
    d.line(mx - 4, my + 2, mx + 2, my - 4, R.cyan.h, 1);
    // Thick shaded brass/gold lens frame
    d.ring(mx, my, 11, R.gold.o, 4);
    d.ring(mx, my, 11, R.gold.b, 2);
    d.sweep(mx, my, 11, -2.6, -0.8, R.gold.h, 1);

    // Layer 4: Floating dust motes & inspection sparkles
    d.spark(70, 19, 3, R.cyan.h, R.steel.h);
    d.spark(85, 29, 2, R.steel.h, R.cyan.h);
    d.spark(24, 24, 2, R.gold.h, R.steel.h);
    d.spark(52, 23, 2, R.coral.h, R.steel.h);
    d.spark(108, 20, 2, R.mint.h, R.steel.h);
    d.spark(136, 20, 2, R.gold.h, R.steel.h);
  },

  // 17: Pazarlık Masası — Emerald felt auction table, gold token stacks, treasure trophy & balance scales
  '17': function (d) {
    var R = d.R;

    // Layer 1: Opulent royal auction hall with plush velvet curtains
    d.sky(R.slate.o, R.violet.o, R.slate.s);
    // Golden chandelier spotlight fixture & warm radial glow
    d.glow(80, 28, 42, R.gold.s, 0.35);
    d.glow(80, 24, 22, R.gold.b, 0.3);
    d.poly([[68, 4], [92, 4], [122, 54], [38, 54]], '#2B204A');
    d.box(71, 2, 18, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(75, 5, 10, 2, R.steel.h);

    // Deep crimson side curtains with vertical pleats & gold trim
    for (var cx = 0; cx < 20; cx += 5) {
      d.rect(cx, 0, 5, 52, (cx % 10 === 0) ? R.coral.o : '#380E2A');
      d.rect(cx + 4, 0, 1, 52, R.coral.s);
    }
    for (var rx = 140; rx < 160; rx += 5) {
      d.rect(rx, 0, 5, 52, (rx % 10 === 0) ? R.coral.o : '#380E2A');
      d.rect(rx, 0, 1, 52, R.coral.s);
    }
    d.line(20, 0, 16, 46, R.gold.b, 1);
    d.line(140, 0, 144, 46, R.gold.b, 1);

    // Layer 2: Opulent Emerald Felt Auction Table in Perspective
    d.poly([[16, 40], [144, 40], [158, 71], [2, 71]], R.amber.o);
    d.poly([[20, 42], [140, 42], [152, 68], [8, 68]], R.mint.o);
    d.poly([[24, 44], [136, 44], [146, 65], [14, 65]], R.mint.s);
    // Gold inlaid table border line
    d.line(26, 45, 134, 45, R.gold.s, 1);
    d.line(26, 45, 17, 64, R.gold.s, 1);
    d.line(134, 45, 143, 64, R.gold.s, 1);
    // Wooden rail top highlight
    d.line(18, 41, 142, 41, R.amber.b, 1);

    // Layer 3: Golden Balance Scales Rising Behind the Trophy
    var sx = 80;
    d.rect(sx - 1, 10, 3, 22, R.gold.s);
    d.rect(sx, 10, 1, 22, R.gold.h);
    d.disc(sx, 11, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    // Slightly tilted balance beam
    d.line(52, 16, 108, 12, R.gold.o, 3);
    d.line(52, 16, 108, 12, R.gold.b, 1);
    d.line(54, 15, 106, 11, R.gold.h, 1);

    // Left hanging scale pan (slightly lower)
    d.line(53, 17, 46, 28, R.gold.s, 1);
    d.line(53, 17, 60, 28, R.gold.s, 1);
    d.poly([[45, 28], [61, 28], [58, 32], [48, 32]], R.gold.b);
    d.rect(46, 28, 14, 1, R.gold.h);
    d.gem(53, 25, 4, R.cyan);

    // Right hanging scale pan (slightly higher)
    d.line(107, 13, 100, 24, R.gold.s, 1);
    d.line(107, 13, 114, 24, R.gold.s, 1);
    d.poly([[99, 24], [115, 24], [112, 28], [102, 28]], R.gold.b);
    d.rect(100, 24, 14, 1, R.gold.h);
    d.rect(104, 21, 6, 3, R.gold.h);

    // Central Velvet Pedestal & Glowing Golden Treasure Trophy
    d.shadow(80, 56, 18, 4);
    d.box(65, 42, 30, 13, R.coral.s, R.coral.b, R.coral.o, R.slate.o);
    d.rect(67, 44, 26, 2, R.gold.b);
    d.rect(67, 52, 26, 1, R.gold.s);

    // Gleaming Treasure Trophy Cup
    d.glow(80, 31, 16, R.gold.b, 0.45);
    // Base & stem
    d.box(73, 38, 14, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(78, 34, 4, 5, R.gold.s);
    d.rect(79, 34, 2, 5, R.gold.h);
    // Ornate scrolled handles
    d.ring(70, 28, 4, R.gold.b, 2);
    d.ring(90, 28, 4, R.gold.b, 2);
    // Chalice bowl
    d.poly([[70, 22], [90, 22], [86, 35], [74, 35]], R.gold.o);
    d.poly([[72, 23], [88, 23], [84, 34], [76, 34]], R.gold.b);
    d.poly([[72, 23], [79, 23], [78, 33], [75, 33]], R.gold.h);
    d.poly([[83, 23], [88, 23], [84, 34], [81, 34]], R.gold.s);
    d.rect(71, 22, 18, 2, R.steel.h);
    // Embedded cyan jewel on trophy
    d.gem(80, 28, 3, R.cyan);

    // Helper for stacked gleaming gold & casino auction tokens
    function tokenStack(cx, baseY, count, ramp) {
      d.shadow(cx, baseY + 2, 8, 2);
      for (var i = 0; i < count; i++) {
        var cy = baseY - i * 3;
        d.oval(cx, cy + 1, 7, 2, ramp.o);
        d.oval(cx, cy, 7, 2, ramp.s);
        d.oval(cx, cy - 1, 6, 2, ramp.b);
        d.rect(cx - 4, cy - 2, 5, 1, ramp.h);
      }
    }

    // Left bidder token stacks
    tokenStack(26, 56, 5, R.gold);
    tokenStack(40, 60, 4, R.gold);
    tokenStack(52, 55, 3, R.cyan);
    tokenStack(33, 50, 2, R.coral);

    // Right bidder token stacks
    tokenStack(134, 56, 5, R.gold);
    tokenStack(120, 60, 4, R.gold);
    tokenStack(108, 55, 3, R.cyan);
    tokenStack(127, 50, 2, R.gold);

    // Layer 4: Auction sparkle polish & spotlight gleams
    d.spark(80, 18, 3, R.gold.h, R.steel.h);
    d.spark(70, 21, 2, R.steel.h, R.gold.b);
    d.spark(92, 23, 2, R.gold.h, R.steel.h);
    d.spark(26, 40, 2, R.gold.h, R.steel.h);
    d.spark(134, 40, 2, R.gold.h, R.steel.h);
    d.spark(53, 20, 2, R.cyan.h, R.steel.h);
  },

  // 18: Blok Sayacı — Holographic dark blue grid chamber with floating 3D isometric shaded pixel cube cluster
  '18': function (d) {
    var R = d.R;

    // Layer 1: Holographic dark blue chamber & precision blueprint back grid
    d.sky(R.slate.o, R.cyan.o, R.slate.s);
    for (var gx = 10; gx < 160; gx += 14) {
      d.rect(gx, 4, 1, 44, '#152A4A');
    }
    for (var gy = 8; gy < 48; gy += 10) {
      d.rect(4, gy, 152, 1, '#152A4A');
    }

    // Holographic corner calibration brackets
    d.rect(6, 6, 10, 1, R.cyan.b);
    d.rect(6, 6, 1, 10, R.cyan.b);
    d.rect(144, 6, 10, 1, R.cyan.b);
    d.rect(153, 6, 1, 10, R.cyan.b);

    // Layer 2: Perspective Holo-Floor, Emitter Pad & Stepped Contact Shadows
    d.floor(48, 24, R.slate.o, R.cyan.o, R.cyan.b);
    d.glow(80, 58, 34, R.cyan.s, 0.4);

    // Glowing holographic emitter ring on floor
    d.oval(80, 59, 36, 8, R.cyan.o);
    d.oval(80, 59, 32, 6, R.slate.o);
    d.line(48, 59, 54, 59, R.cyan.b, 1);
    d.line(106, 59, 112, 59, R.cyan.b, 1);

    // Faint vertical cyan projection beams rising from floor pad
    d.line(54, 58, 60, 34, R.cyan.o, 1);
    d.line(106, 58, 100, 34, R.cyan.o, 1);
    d.line(80, 62, 80, 42, R.cyan.s, 1);

    // Stepped isometric contact shadow cluster on the holo-floor
    d.shadow(80, 59, 26, 5);
    d.poly([[60, 58], [80, 52], [100, 58], [80, 64]], '#16112E');
    d.poly([[54, 57], [68, 53], [80, 57], [66, 61]], '#16112E');

    // Isometric shaded 3D pixel cube helper
    var hw = 8;
    var hh = 4;
    var ch = 9;
    function isoCube(cx, cy, ramp) {
      var topN = [cx, cy - hh];
      var topE = [cx + hw, cy];
      var topS = [cx, cy + hh];
      var topW = [cx - hw, cy];
      var botE = [cx + hw, cy + ch];
      var botS = [cx, cy + hh + ch];
      var botW = [cx - hw, cy + ch];

      // Outer dark silhouette
      d.poly([
        [cx, cy - hh - 1], [cx + hw + 1, cy], [cx + hw + 1, cy + ch + 1],
        [cx, cy + hh + ch + 1], [cx - hw - 1, cy + ch + 1], [cx - hw - 1, cy]
      ], ramp.o);

      // Top face (brightest)
      d.poly([topN, topE, topS, topW], ramp.h);
      d.poly([[cx, cy - hh + 1], [cx + hw - 1, cy], [cx, cy + hh - 1], [cx - hw + 1, cy]], ramp.b);
      d.line(topN[0], topN[1], topW[0], topW[1], R.steel.h, 1);

      // Left face (mid tone)
      d.poly([topW, topS, botS, botW], ramp.b);
      d.line(topW[0] + 1, topW[1] + 1, topW[0] + 1, botW[1] - 1, ramp.h, 1);

      // Right face (deep shadow tone)
      d.poly([topS, topE, botE, botS], ramp.s);
      d.line(topS[0], topS[1], botS[0], botS[1], ramp.h, 1);
      d.line(topS[0], topS[1], topE[0], topE[1], ramp.h, 1);
      d.line(topW[0], topW[1], topS[0], topS[1], R.steel.h, 1);
    }

    // Layer 3: Dramatic Floating 3D Isometric Cluster (sorted strictly back-to-front, bottom-to-top)
    d.glow(80, 30, 30, R.cyan.b, 0.35);

    var originX = 80;
    var originY = 27;
    function placeCube(ix, iy, iz, ramp, liftY) {
      var cx = originX + (ix - iy) * hw;
      var cy = originY + (ix + iy) * hh - iz * ch - (liftY || 0);
      isoCube(cx, cy, ramp);
    }

    // Base layer (iz = 0)
    placeCube(0, 0, 0, R.cyan, 0);
    placeCube(1, 0, 0, R.mint, 0);
    placeCube(0, 1, 0, R.gold, 0);
    placeCube(2, 0, 0, R.cyan, 0);
    placeCube(1, 1, 0, R.cyan, 0);
    placeCube(0, 2, 0, R.mint, 0);
    placeCube(2, 1, 0, R.gold, 0);
    placeCube(1, 2, 0, R.cyan, 0);

    // Second layer (iz = 1)
    placeCube(0, 0, 1, R.mint, 0);
    placeCube(1, 0, 1, R.gold, 0);
    placeCube(0, 1, 1, R.cyan, 0);
    placeCube(1, 1, 1, R.mint, 0);

    // Floating hero peak cube (iz = 2, lifted dramatically with holo glow!)
    d.glow(originX, originY - 2 * ch - 4, 15, R.gold.b, 0.45);
    placeCube(0, 0, 2, R.gold, 4);

    // Two detached floating mini accent cubes flanking left & right for balanced framing
    d.shadow(26, 56, 8, 2);
    isoCube(26, 30, R.cyan);
    d.shadow(134, 56, 8, 2);
    isoCube(134, 26, R.mint);

    // Layer 4: Holographic scan glints & levitation sparkles
    d.spark(originX, originY - 2 * ch - 11, 3, R.gold.h, R.steel.h);
    d.spark(originX + 22, originY + 2, 2, R.cyan.h, R.steel.h);
    d.spark(originX - 24, originY + 8, 2, R.mint.h, R.steel.h);
    d.spark(26, 22, 2, R.cyan.h, R.steel.h);
    d.spark(134, 18, 2, R.mint.h, R.steel.h);
    // Floating pixel data motes
    d.rect(42, 18, 2, 2, R.cyan.b);
    d.rect(116, 15, 2, 2, R.gold.h);
    d.rect(46, 44, 2, 2, R.mint.b);
    d.rect(114, 42, 2, 2, R.cyan.h);
  },

  // 19: Sahte Limon — 4-chute neon rain arena with gold, super cyan, spiky red & shadow decoy lemons
  '19': function (d) {
    var R = d.R;

    // Layer 1: Electric midnight neon rain arena
    d.sky(R.slate.o, R.slate.s, R.violet.o);

    // Layer 2: 4 Vertical Neon Drop Chutes
    var chutes = [
      { x: 6, w: 34, cx: 23, col: R.gold.s, pad: R.gold.b },
      { x: 44, w: 34, cx: 61, col: R.coral.o, pad: R.coral.b },
      { x: 82, w: 34, cx: 99, col: R.cyan.o, pad: R.cyan.b },
      { x: 120, w: 34, cx: 137, col: R.violet.o, pad: R.violet.b }
    ];

    for (var ci = 0; ci < chutes.length; ci++) {
      var ch = chutes[ci];
      // Dark chute channel backing
      d.rect(ch.x, 7, ch.w, 56, '#15122C');
      d.dither(ch.x + 1, 7, ch.w - 2, 16, ch.col, '#15122C');
      // Neon vertical divider rails
      d.rect(ch.x, 7, 1, 56, R.steel.o);
      d.rect(ch.x + ch.w - 1, 7, 1, 56, R.steel.o);
      // Top metallic dispenser nozzle
      d.box(ch.x + 2, 2, ch.w - 4, 6, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
      d.rect(ch.x + 6, 7, ch.w - 12, 2, ch.pad);
      // Bottom collector sensor pad
      d.box(ch.x + 1, 63, ch.w - 2, 7, R.slate.b, ch.pad, R.slate.o, R.slate.o);
      d.rect(ch.x + 5, 65, ch.w - 10, 2, ch.pad);
    }

    // Layer 3: Falling Lemons Across All 4 Chutes with Motion Trails & Auras
    // Chute 1 (cx=23): Gleaming Golden Lemon + smaller falling gold lemon
    d.glow(23, 39, 16, R.gold.b, 0.45);
    d.line(18, 12, 18, 28, R.gold.s, 1);
    d.line(23, 10, 23, 27, R.gold.h, 2);
    d.line(28, 14, 28, 29, R.gold.b, 1);
    d.lemon(23, 15, 1, 'gold');
    d.lemon(23, 40, 2, 'gold');
    d.spark(12, 34, 2, R.gold.h, R.steel.h);
    d.spark(34, 46, 3, R.gold.h, R.steel.h);

    // Chute 2 (cx=61): Angry Red Spiky Fake Lemon!
    d.glow(61, 45, 16, R.coral.b, 0.45);
    d.line(55, 12, 55, 31, R.coral.s, 1);
    d.line(61, 10, 61, 32, R.coral.b, 2);
    d.line(67, 15, 67, 33, R.amber.b, 1);
    d.lemon(61, 45, 2, 'spiky');
    // Angry jagged danger sparks
    d.line(48, 36, 51, 39, R.coral.h, 1);
    d.line(74, 37, 71, 40, R.coral.h, 1);
    d.spark(72, 54, 2, R.coral.h, R.gold.h);

    // Chute 3 (cx=99): Electric Blue Super Lemon!
    d.glow(99, 30, 18, R.cyan.b, 0.55);
    d.line(94, 9, 94, 20, R.cyan.b, 1);
    d.line(99, 9, 99, 19, R.steel.h, 2);
    d.line(104, 10, 104, 21, R.cyan.h, 1);
    d.lemon(99, 31, 2, 'neon');
    // Crackling electric lightning bolts around super lemon
    d.line(86, 28, 90, 32, R.cyan.h, 1);
    d.line(90, 32, 87, 36, R.steel.h, 1);
    d.line(112, 26, 108, 31, R.cyan.h, 1);
    d.line(108, 31, 111, 36, R.steel.h, 1);
    d.spark(99, 49, 3, R.cyan.h, R.steel.h);
    // Tiny bonus star trail below
    d.spark(92, 54, 2, R.mint.h, R.steel.h);

    // Chute 4 (cx=137): Ghostly Purple Shadow Decoy with Spectral Cross Emblem!
    d.glow(137, 41, 16, R.violet.b, 0.5);
    d.line(132, 13, 132, 28, R.violet.s, 1);
    d.line(137, 10, 137, 29, R.violet.b, 2);
    d.line(142, 15, 142, 29, R.violet.h, 1);
    d.lemon(137, 42, 2, 'shadow');
    // Glowing phantom hazard diagonal cross emblem hovering above/on shadow decoy
    d.line(131, 17, 143, 25, R.coral.b, 2);
    d.line(143, 17, 131, 25, R.coral.b, 2);
    d.line(132, 18, 142, 24, R.violet.h, 1);
    d.line(142, 18, 132, 24, R.violet.h, 1);

    // Layer 4: Crisp neon lane dividers & rain streak highlights
    d.line(41, 8, 41, 62, R.cyan.s, 1);
    d.line(79, 8, 79, 62, R.gold.b, 1);
    d.line(117, 8, 117, 62, R.violet.b, 1);
    d.spark(23, 26, 2, R.steel.h, R.gold.b);
    d.spark(99, 17, 2, R.steel.h, R.cyan.b);
  },

  // 20: Yörünge Atışı — Space reactor core, orbiting capsule aimed straight through golden barrier gate gap
  '20': function (d) {
    var R = d.R;

    // Layer 1: Deep space cosmos with nebula glow & starfield
    d.sky('#0E0C20', R.slate.o, R.cyan.o);
    d.glow(24, 18, 24, R.violet.s, 0.3);
    d.glow(138, 54, 26, R.cyan.s, 0.3);
    d.stars(2020, 40, 70, R.steel.b, R.gold.h);

    // Distant ringed pixel planet in upper-left background
    d.disc(19, 15, 6, R.violet.b, R.violet.o, R.violet.h, R.violet.s);
    d.line(10, 17, 28, 13, R.cyan.b, 1);
    d.line(11, 18, 27, 14, R.violet.h, 1);

    var cx = 80;
    var cy = 36;

    // Layer 2: Outer Rotating Armored Barrier Ring with Bright Open Golden Gate Gap
    // Gap centered around angle -0.35 rad (pointing upper-right!)
    var gapStart = -0.68;
    var gapEnd = -0.02;
    var outerR = 29;

    // Rotating barrier thick armored arc (all the way around EXCEPT the golden gate gap)
    d.sweep(cx, cy, outerR, gapEnd, Math.PI * 2 + gapStart, R.slate.o, 7);
    d.sweep(cx, cy, outerR, gapEnd + 0.04, Math.PI * 2 + gapStart - 0.04, R.steel.s, 5);
    d.sweep(cx, cy, outerR, gapEnd + 0.08, Math.PI * 2 + gapStart - 0.08, R.coral.b, 2);
    d.sweep(cx, cy, outerR - 2, gapEnd + 0.1, Math.PI * 2 + gapStart - 0.1, R.steel.h, 1);

    // Rotation motion streaks outside the spinning barrier ring
    d.sweep(cx, cy, outerR + 5, 1.0, 2.2, R.coral.s, 1);
    d.sweep(cx, cy, outerR + 5, 3.6, 4.7, R.steel.s, 1);

    // Blazing Golden Gate Pylons flanking the exact open gap
    var p1x = Math.round(cx + Math.cos(gapStart) * outerR);
    var p1y = Math.round(cy + Math.sin(gapStart) * outerR);
    var p2x = Math.round(cx + Math.cos(gapEnd) * outerR);
    var p2y = Math.round(cy + Math.sin(gapEnd) * outerR);
    var midAng = (gapStart + gapEnd) * 0.5;
    var gx = Math.round(cx + Math.cos(midAng) * outerR);
    var gy = Math.round(cy + Math.sin(midAng) * outerR);

    d.glow(gx, gy, 18, R.gold.b, 0.5);
    d.disc(p1x, p1y, 4, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(p2x, p2y, 4, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.rect(p1x - 1, p1y - 1, 2, 2, R.steel.h);
    d.rect(p2x - 1, p2y - 1, 2, 2, R.steel.h);

    // Layer 3: Glowing Emerald-Cyan Reactor Core & Dotted Neon Orbit Ring
    d.glow(cx, cy, 20, R.mint.b, 0.45);
    d.glow(cx, cy, 12, R.cyan.h, 0.5);

    // Dotted neon cyan orbit ring (r = 16)
    var orbitR = 16;
    for (var oi = 0; oi < 24; oi++) {
      var a = (oi / 24) * Math.PI * 2;
      var ox = Math.round(cx + Math.cos(a) * orbitR);
      var oy = Math.round(cy + Math.sin(a) * orbitR);
      d.rect(ox, oy, 1, 1, (oi % 2 === 0) ? R.cyan.h : R.cyan.b);
    }

    // Central Space Reactor Core
    d.disc(cx, cy, 9, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.ring(cx, cy, 7, R.cyan.h, 1);
    // Mechanical steel containment clamps around core
    d.rect(cx - 10, cy - 1, 3, 3, R.steel.b);
    d.rect(cx + 8, cy - 1, 3, 3, R.steel.b);
    d.rect(cx - 1, cy - 10, 3, 3, R.steel.b);
    d.rect(cx - 1, cy + 8, 3, 3, R.steel.b);
    d.gem(cx, cy, 5, R.cyan);
    d.rect(cx - 1, cy - 1, 2, 2, R.steel.h);

    // Glowing orbital sweep wake behind the orbiting capsule
    d.sweep(cx, cy, orbitR, midAng + 0.25, midAng + 1.55, R.cyan.b, 2);
    d.sweep(cx, cy, orbitR, midAng + 0.25, midAng + 0.95, R.cyan.h, 1);

    // Dotted Golden Aim Sightline shooting straight from capsule through the golden gate gap!
    for (var step = 22; step <= 62; step += 4) {
      var lx = Math.round(cx + Math.cos(midAng) * step);
      var ly = Math.round(cy + Math.sin(midAng) * step);
      d.rect(lx, ly, 2, 2, step > 34 ? R.gold.h : R.cyan.h);
    }

    // Target destination diamond reticle beyond the open golden gate
    var tx = Math.round(cx + Math.cos(midAng) * 64);
    var ty = Math.round(cy + Math.sin(midAng) * 64);
    d.glow(tx, ty, 12, R.gold.b, 0.45);
    d.ring(tx, ty, 6, R.gold.b, 1);
    d.gem(tx, ty, 4, R.gold);

    // Sleek Orbiting Pixel Capsule aimed right at the open golden gate
    var capX = Math.round(cx + Math.cos(midAng) * orbitR);
    var capY = Math.round(cy + Math.sin(midAng) * orbitR);
    // Thruster flame behind capsule
    d.tri(capX - 4, capY + 2, capX - 9, capY + 5, capX - 3, capY + 5, R.amber.b);
    d.rect(capX - 6, capY + 3, 2, 2, R.gold.h);
    // Capsule angled body pointing upper-right
    d.poly([
      [capX + 7, capY - 3],
      [capX + 1, capY - 5],
      [capX - 5, capY - 1],
      [capX - 3, capY + 4],
      [capX + 3, capY + 2]
    ], R.slate.o);
    d.poly([
      [capX + 5, capY - 2],
      [capX + 1, capY - 4],
      [capX - 4, capY],
      [capX - 2, capY + 3],
      [capX + 2, capY + 1]
    ], R.steel.h);
    // Gold nose & cyan cockpit canopy
    d.rect(capX + 3, capY - 2, 3, 2, R.gold.b);
    d.rect(capX, capY - 2, 3, 2, R.cyan.b);
    d.rect(capX, capY - 2, 1, 1, R.cyan.h);

    // Layer 4: Dynamic starlight & energy sparkles
    d.spark(p1x + 2, p1y - 4, 2, R.gold.h, R.steel.h);
    d.spark(p2x + 3, p2y + 4, 2, R.gold.h, R.steel.h);
    d.spark(tx, ty - 7, 3, R.gold.h, R.steel.h);
    d.spark(cx - 12, cy - 11, 2, R.mint.h, R.steel.h);
    d.spark(capX + 6, capY - 4, 2, R.cyan.h, R.steel.h);
  }
};

    if (typeof SCENES_PART === 'object') {
      Object.keys(SCENES_PART).forEach(function (k) { SCENES[k] = SCENES_PART[k]; });
    }
  })();


  // === part3 (21-30) ===
  (function () {
var SCENES_PART = {
  // 21: Köstebek Kim? — Noir secret meeting room under hanging golden lamp:
  // 3 glowing cyan agent silhouettes vs 1 crimson-eyed fedora spy with glowing dossier
  '21': function (d) {
    var R = d.R;
    // Layer 1: Moody noir secret room backdrop & venetian blind moonlight
    d.sky(R.slate.o, R.slate.s, R.slate.b);
    // Subtle dark wood wall panels & vertical blinds left/right
    d.rect(6, 4, 34, 42, R.slate.o);
    d.rect(120, 4, 34, 42, R.slate.o);
    for (var bx = 8; bx < 38; bx += 5) {
      d.rect(bx, 6, 3, 38, R.slate.s);
      d.rect(bx, 6, 1, 38, R.slate.h);
    }
    for (var rx = 122; rx < 152; rx += 5) {
      d.rect(rx, 6, 3, 38, R.slate.s);
      d.rect(rx, 6, 1, 38, R.slate.h);
    }
    // Warm golden cone glow from hanging lamp
    d.glow(80, 18, 42, R.gold.s, 0.36);
    d.glow(80, 32, 34, R.gold.b, 0.28);
    // Diagonal atmospheric light cone dither accents
    d.poly([[72, 14], [88, 14], [124, 54], [36, 54]], R.slate.b);
    d.glow(80, 36, 28, R.gold.b, 0.34);

    // Layer 2: Hanging golden lamp & perspective noir meeting table
    d.rect(79, 0, 2, 9, R.steel.s);
    d.rect(78, 8, 4, 2, R.gold.s);
    d.poly([[69, 14], [74, 9], [86, 9], [91, 14]], R.gold.o);
    d.poly([[71, 13], [75, 10], [85, 10], [89, 13]], R.gold.b);
    d.rect(74, 10, 8, 1, R.gold.h);
    d.rect(76, 14, 8, 2, R.gold.h);
    d.rect(78, 15, 4, 1, R.steel.h);

    // Layer 3A: 3 glowing cyan agent silhouettes on left side behind table
    var agentRows = [
      '....KKKK....',
      '...KCCCCK...',
      '..KCSSSSCK..',
      '..KCSHHSCK..',
      '...KCSSK....',
      '.KKKSSSSKKK.',
      'KCCSSSSSSCCK',
      'KCSSSSSSSSCK',
      'KCSSSSSSSSCK',
      'KSSSSSSSSSSK'
    ];
    var agentPal = {
      K: R.slate.o,
      C: R.cyan.b,
      H: R.cyan.s,
      S: R.cyan.o
    };
    // Back-left agent
    d.glow(24, 28, 12, R.cyan.s, 0.30);
    d.sprite(agentRows, agentPal, 12, 22, 2);
    d.rect(19, 27, 2, 1, R.cyan.h);
    d.rect(25, 27, 2, 1, R.cyan.h);
    // Mid-left agent
    d.glow(48, 26, 13, R.cyan.b, 0.32);
    d.sprite(agentRows, agentPal, 36, 20, 2);
    d.rect(43, 25, 2, 1, R.cyan.h);
    d.rect(49, 25, 2, 1, R.cyan.h);
    // Front-left agent
    d.glow(70, 29, 12, R.cyan.b, 0.28);
    d.sprite(agentRows, agentPal, 58, 23, 2);
    d.rect(65, 28, 2, 1, R.cyan.h);
    d.rect(71, 28, 2, 1, R.cyan.h);

    // Layer 3B: Imposing mysterious crimson-eyed spy in fedora & popped trenchcoat collar on right
    d.glow(124, 28, 20, R.coral.s, 0.34);
    var spyRows = [
      '.....KKKKKKK.....',
      '....KSSSSSSSK....',
      '...KSSSSSSSSSK...',
      '.KKKGGGGGGGGGKKK.',
      'KRRRKKKKKKKKKRRRK',
      '...KKKKKKKKKKK...',
      '...KKKSSSSSKKK...',
      '...KSSSSSSSSSK...',
      '..KRRKSSSSSKRRK..',
      '.KRSSKSSSSSKSSRK.',
      'KRSSSKSSKSSKSSSRK',
      'KSSSSSSKKKSSSSSSK',
      'KSSSSSSSSSSSSSSSK',
      'KSSSSSSSSSSSSSSSK'
    ];
    var spyPal = {
      K: R.slate.o,
      S: R.coral.o,
      R: R.coral.b,
      G: R.gold.b
    };
    d.sprite(spyRows, spyPal, 106, 13, 2);
    // Crisp dark shadow under fedora brim with piercing glowing crimson eyes
    d.rect(114, 24, 18, 4, R.slate.o);
    d.rect(116, 25, 4, 2, R.coral.b);
    d.rect(117, 25, 2, 1, R.coral.h);
    d.rect(126, 25, 4, 2, R.coral.b);
    d.rect(127, 25, 2, 1, R.coral.h);
    d.glow(123, 26, 8, R.coral.b, 0.36);
    // Gold hatband specular highlight
    d.rect(116, 19, 6, 1, R.gold.h);

    // Perspective noir meeting table across bottom
    d.poly([[6, 46], [154, 46], [160, 72], [0, 72]], R.amber.o);
    d.poly([[10, 47], [150, 47], [158, 70], [2, 70]], R.slate.o);
    d.poly([[14, 48], [146, 48], [154, 68], [6, 68]], R.slate.s);
    // Warm golden lamp reflection pool on table surface
    d.oval(80, 56, 36, 8, R.amber.o);
    d.oval(80, 56, 24, 5, R.gold.s);
    d.oval(80, 55, 14, 3, R.gold.b);
    // Table front bevel edge
    d.rect(0, 68, 160, 4, R.amber.o);
    d.rect(0, 68, 160, 1, R.amber.s);

    // Layer 3C: Glowing secret dossier folder on center-right of table
    d.shadow(94, 62, 18, 4);
    d.glow(94, 56, 16, R.gold.b, 0.42);
    // Folder back flap + tab
    d.box(79, 49, 12, 4, R.gold.s, R.gold.h, R.gold.o, R.gold.o);
    // Main angled dossier body
    d.box(79, 51, 30, 12, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    // Paper sheets peeking from right side
    d.rect(107, 53, 3, 8, R.steel.h);
    d.rect(108, 54, 2, 6, R.steel.b);
    // Classified crimson wax seal & geometric emblem (ZERO text/digits)
    d.disc(88, 57, 3, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    d.rect(94, 55, 10, 1, R.gold.o);
    d.rect(94, 57, 8, 1, R.gold.s);
    d.rect(94, 59, 11, 1, R.gold.o);

    // Cyan holo-badge tokens in front of the 3 loyal agents
    d.disc(28, 55, 3, R.cyan.b, R.cyan.o, R.cyan.h, R.cyan.s);
    d.disc(48, 53, 3, R.cyan.b, R.cyan.o, R.cyan.h, R.cyan.s);
    d.disc(64, 56, 3, R.cyan.b, R.cyan.o, R.cyan.h, R.cyan.s);

    // Layer 4: Noir dust motes, tension sparks & dramatic lamp sparkles
    d.spark(80, 15, 3, R.gold.b, R.steel.h);
    d.spark(106, 51, 2, R.gold.h, R.steel.h);
    d.spark(131, 24, 2, R.coral.b, R.coral.h);
    d.rect(68, 22, 1, 1, R.gold.h);
    d.rect(91, 27, 1, 1, R.gold.h);
    d.rect(74, 34, 1, 1, R.gold.b);
    d.rect(86, 40, 1, 1, R.gold.h);
    // Red suspicion line between spy & dossier
    d.line(114, 34, 104, 48, R.coral.s, 1);
  },

  // 22: Projektör Avı — Midnight city rooftop, tall watchtower sweeping golden
  // Bayer-dithered searchlight toward sneaking shadow runners dashing to cyan data server
  '22': function (d) {
    var R = d.R;
    // Layer 1: Midnight starlit sky & city skyline silhouette
    d.sky(R.slate.o, R.cyan.o, R.slate.s);
    d.stars(222, 26, 34, R.steel.b, R.gold.h);
    // Crisp crescent pixel moon upper-right
    d.glow(128, 12, 12, R.steel.b, 0.30);
    d.disc(128, 12, 5, R.steel.h, R.steel.b, R.steel.h, R.steel.b);
    d.disc(130, 11, 4, R.slate.o);
    // Distant skyline
    d.city(220, 48, R.slate.o, R.slate.s, R.gold.s, R.cyan.s);

    // Layer 2: Stone tiled rooftop foreground & parapet wall
    d.rect(0, 45, 160, 3, R.slate.h);
    d.rect(0, 45, 160, 1, R.steel.s);
    d.bricks(0, 48, 160, 24, R.slate.b, R.slate.o, R.slate.h);
    // Rooftop utility vent silhouette on mid-left
    d.box(38, 40, 12, 8, R.slate.b, R.slate.h, R.slate.o, R.slate.o);
    d.rect(40, 42, 8, 1, R.slate.o);
    d.rect(40, 44, 8, 1, R.slate.o);

    // Tall watchtower on the left
    d.rect(8, 22, 3, 46, R.steel.o);
    d.rect(22, 22, 3, 46, R.steel.o);
    d.rect(9, 22, 1, 46, R.steel.s);
    d.rect(23, 22, 1, 46, R.steel.s);
    // Steel cross-bracing
    d.line(10, 26, 22, 38, R.steel.s, 1);
    d.line(22, 26, 10, 38, R.steel.s, 1);
    d.line(10, 39, 22, 51, R.steel.s, 1);
    d.line(22, 39, 10, 51, R.steel.s, 1);
    d.line(10, 52, 22, 64, R.steel.s, 1);
    d.line(22, 52, 10, 64, R.steel.s, 1);
    // Watchtower cabin & roof
    d.box(5, 10, 24, 14, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    d.poly([[3, 10], [17, 4], [31, 10]], R.steel.o);
    d.poly([[6, 9], [17, 5], [28, 9]], R.steel.s);
    d.rect(9, 13, 10, 6, R.amber.s);
    d.rect(10, 14, 7, 4, R.gold.b);
    // Searchlight lamp housing mounted on right of watchtower
    d.box(24, 14, 8, 8, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(31, 15, 2, 6, R.gold.h);
    d.glow(32, 18, 12, R.gold.h, 0.60);

    // Layer 2B: Glowing cyan data server rack on far right of rooftop
    d.shadow(142, 56, 12, 3);
    d.glow(142, 38, 24, R.cyan.b, 0.45);
    d.box(133, 24, 19, 31, R.slate.b, R.cyan.b, R.slate.o, R.cyan.o);
    d.rect(136, 27, 13, 4, R.slate.o);
    d.rect(137, 28, 6, 2, R.cyan.b);
    d.rect(145, 28, 2, 2, R.mint.b);
    d.rect(136, 33, 13, 4, R.slate.o);
    d.rect(137, 34, 8, 2, R.cyan.h);
    d.rect(136, 39, 13, 4, R.slate.o);
    d.rect(137, 40, 5, 2, R.mint.b);
    d.rect(144, 40, 3, 2, R.cyan.b);
    d.rect(136, 45, 13, 7, R.slate.o);
    for (var sy = 46; sy <= 50; sy += 2) {
      d.rect(138, sy, 9, 1, R.cyan.s);
    }
    // Server dish/antenna
    d.rect(142, 16, 2, 8, R.steel.b);
    d.disc(143, 15, 2, R.cyan.h, R.cyan.b);

    // Layer 3A: Wide warm golden Bayer-dithered searchlight beam sweeping across roof
    // Soft Bayer glow pools along the sweeping cone
    d.glow(48, 28, 16, R.gold.b, 0.42);
    d.glow(68, 40, 24, R.gold.b, 0.44);
    d.glow(86, 52, 28, R.gold.b, 0.50);
    // Crisp searchlight beam edges
    d.line(32, 15, 114, 54, R.gold.h, 1);
    d.line(32, 21, 58, 63, R.gold.s, 1);
    // Bright illuminated pool on the stone roof tiles
    d.oval(86, 58, 26, 7, R.gold.s);
    d.oval(86, 58, 19, 5, R.gold.b);
    d.oval(86, 57, 11, 3, R.gold.h);
    // Re-draw crisp roof tile seams inside the illuminated pool
    d.rect(68, 56, 36, 1, R.amber.s);
    d.rect(72, 60, 28, 1, R.amber.s);

    // Layer 3B: Sneaking shadow runners dashing toward the cyan data server
    // Runner 1: Crouching stealthily just left of beam edge (x=54, y=46)
    d.shadow(56, 59, 8, 2);
    var crouchRows = [
      '....KKKK...',
      '...KSSCCK..',
      '..KSSSWWK..',
      '.KSSSSSSK..',
      'KCCSSSSSKK.',
      '.KSSSSSSSK.',
      '..KSSK.KSK.',
      '.KSK....KK.'
    ];
    var runnerPal = { K: R.slate.o, S: R.slate.b, C: R.cyan.b, W: R.cyan.h };
    d.sprite(crouchRows, runnerPal, 46, 44, 2);

    // Runner 2: Sprinting hero dashing ahead of searchlight toward server (x=108, y=40)
    d.shadow(114, 57, 9, 2);
    var dashRows = [
      '......KKKK..',
      '.....KSSCCK.',
      '....KSSSWWK.',
      'CCC.KSSSSSK.',
      '..CCKSSSSKK.',
      '...KSSSSSK..',
      '..KSSKKSSK..',
      '.KSK....KSK.',
      'KK.......KK.'
    ];
    d.sprite(dashRows, runnerPal, 102, 39, 2);

    // Layer 4: Motion speed-lines, danger sparks & server data sparkles
    d.line(94, 44, 102, 44, R.cyan.b, 1);
    d.line(91, 48, 100, 48, R.cyan.h, 1);
    d.line(96, 52, 103, 52, R.cyan.s, 1);
    d.spark(33, 18, 3, R.gold.h, R.steel.h);
    d.spark(143, 15, 3, R.cyan.b, R.steel.h);
    d.spark(130, 32, 2, R.mint.b, R.steel.h);
    d.spark(106, 54, 2, R.gold.h, R.steel.h);
  },

  // 23: Çürük Sandık — Moonlit wooden harbor pier over shimmering dark water;
  // ornate open chest overflowing with gold coins on left vs cursed purple-crimson skull mist on right
  '23': function (d) {
    var R = d.R;
    // Layer 1: Moonlit harbor night sky & shimmering water
    d.sky(R.slate.o, R.violet.o, R.cyan.o);
    d.stars(231, 22, 30, R.steel.h, R.cyan.h);
    // Glowing full moon upper-left
    d.glow(24, 14, 18, R.steel.b, 0.34);
    d.disc(24, 14, 7, R.steel.h, R.steel.b, R.steel.h, R.steel.b);
    d.rect(21, 11, 2, 2, R.steel.b);
    d.rect(26, 15, 2, 2, R.steel.b);
    // Shimmering dark harbor water
    d.water(34, 38, R.slate.o, R.cyan.o, R.steel.s);
    // Moon reflection shimmer on water left
    d.rect(18, 37, 12, 1, R.steel.b);
    d.rect(20, 41, 8, 1, R.steel.h);
    d.rect(22, 45, 5, 1, R.steel.b);
    // Eerie violet reflection shimmer on water right
    d.rect(112, 38, 14, 1, R.violet.b);
    d.rect(116, 42, 10, 1, R.coral.s);
    d.rect(120, 46, 7, 1, R.violet.s);

    // Layer 2: Wooden harbor pier, pilings & dock bollard
    // Pilings extending into water
    d.box(10, 50, 8, 22, R.amber.o, R.amber.s, R.slate.o, R.slate.o);
    d.box(40, 52, 7, 20, R.amber.o, R.amber.s, R.slate.o, R.slate.o);
    d.box(113, 52, 7, 20, R.amber.o, R.amber.s, R.slate.o, R.slate.o);
    d.box(142, 50, 8, 22, R.amber.o, R.amber.s, R.slate.o, R.slate.o);
    // Pier deck surface
    d.rect(0, 50, 160, 15, R.amber.o);
    d.rect(0, 51, 160, 12, R.amber.s);
    d.rect(0, 50, 160, 1, R.amber.b);
    for (var px = 0; px < 160; px += 12) {
      d.rect(px, 51, 1, 12, R.amber.o);
      d.rect(px + 2, 53, 1, 1, R.slate.o);
      d.rect(px + 2, 60, 1, 1, R.slate.o);
    }
    d.rect(0, 63, 160, 2, R.slate.o);
    // Left dock mooring bollard & coiled rope
    d.box(10, 43, 8, 9, R.steel.o, R.steel.b, R.slate.o, R.slate.o);
    d.rect(9, 42, 10, 2, R.steel.b);
    d.oval(24, 54, 5, 2, R.gold.s);
    d.oval(24, 53, 4, 1, R.gold.b);

    // Layer 3: Grand ornate open treasure chest dead-center
    d.shadow(80, 61, 36, 5);
    // Dual split aura behind chest: bright gold on left, eerie violet-crimson on right
    d.glow(60, 34, 24, R.gold.b, 0.44);
    d.glow(102, 26, 26, R.violet.b, 0.48);
    d.glow(100, 20, 16, R.coral.b, 0.36);

    // Open chest lid tilted back (left healthy oak & gold, right cracked rotten purple-dark)
    d.box(46, 21, 34, 14, R.amber.s, R.amber.b, R.amber.o, R.slate.o);
    d.box(80, 21, 34, 14, R.violet.o, R.slate.b, R.slate.o, R.slate.o);
    // Lid brass trim bands
    d.rect(47, 22, 33, 2, R.gold.b);
    d.rect(56, 21, 3, 14, R.gold.b);
    d.rect(56, 21, 1, 14, R.gold.h);
    d.rect(80, 22, 33, 2, R.steel.s);
    d.rect(101, 21, 3, 14, R.steel.s);
    // Interior dark hollow of chest
    d.rect(48, 33, 64, 9, R.slate.o);

    // LEFT HALF TREASURE: Overflowing gold coins & gems
    d.oval(64, 38, 16, 6, R.gold.s);
    d.oval(63, 36, 14, 5, R.gold.b);
    d.disc(56, 35, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(63, 33, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(70, 35, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(59, 38, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(67, 38, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.gem(74, 33, 4, R.cyan);
    d.gem(53, 37, 3, R.coral);

    // RIGHT HALF CURSE: Eerie purple-crimson mist plumes & floating cursed skull
    d.oval(96, 38, 15, 5, R.violet.s);
    d.oval(97, 36, 11, 4, R.violet.b);
    // Organic swirling cursed vapor clouds & curling wisps rising from chest
    d.oval(90, 33, 6, 4, R.violet.s);
    d.oval(104, 34, 6, 4, R.violet.s);
    d.oval(96, 30, 7, 5, R.violet.b);
    d.oval(102, 27, 5, 4, R.coral.s);
    d.oval(92, 26, 4, 3, R.violet.h);
    d.line(87, 36, 84, 26, R.violet.b, 2);
    d.line(84, 26, 88, 19, R.coral.b, 1);
    d.line(108, 35, 111, 24, R.violet.b, 2);
    d.line(111, 24, 107, 16, R.violet.h, 1);
    d.glow(98, 25, 14, R.coral.b, 0.34);
    // Floating menacing skull in the cursed mist
    d.skull(98, 16, 2);
    // Glowing crimson eyes inside skull
    d.rect(94, 14, 2, 2, R.coral.b);
    d.rect(100, 14, 2, 2, R.coral.b);
    d.rect(95, 14, 1, 1, R.coral.h);
    d.rect(101, 14, 1, 1, R.coral.h);

    // Chest front base body (split left healthy oak vs right rotten cracked)
    d.box(46, 39, 34, 20, R.amber.s, R.amber.b, R.amber.o, R.slate.o);
    d.box(80, 39, 34, 20, R.violet.o, R.slate.b, R.slate.o, R.slate.o);
    // Horizontal plank seams
    d.rect(47, 45, 33, 1, R.amber.o);
    d.rect(47, 52, 33, 1, R.amber.o);
    d.rect(80, 45, 33, 1, R.slate.o);
    d.rect(80, 52, 33, 1, R.slate.o);
    // Crack on rotten right side
    d.line(94, 41, 90, 48, R.coral.b, 1);
    d.line(90, 48, 95, 56, R.violet.h, 1);
    // Ornate golden straps & center lock plate
    d.rect(56, 39, 3, 20, R.gold.b);
    d.rect(56, 39, 1, 20, R.gold.h);
    d.rect(101, 39, 3, 20, R.steel.s);
    d.rect(46, 39, 68, 2, R.gold.b);
    d.rect(80, 39, 34, 2, R.steel.s);
    d.box(75, 40, 10, 9, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(79, 43, 2, 4, R.slate.o);

    // Spilled gold coins on left pier planks
    d.disc(38, 57, 2, R.gold.b, R.gold.o, R.gold.h);
    d.disc(44, 60, 2, R.gold.b, R.gold.o, R.gold.h);
    d.disc(51, 61, 2, R.gold.b, R.gold.o, R.gold.h);
    d.disc(33, 60, 2, R.gold.s, R.gold.o, R.gold.b);

    // Layer 4: Sparkles on gold left vs curse embers on right
    d.spark(55, 29, 3, R.gold.h, R.steel.h);
    d.spark(72, 27, 2, R.cyan.h, R.steel.h);
    d.spark(41, 53, 2, R.gold.b, R.steel.h);
    d.spark(114, 15, 2, R.coral.b, R.violet.h);
    d.spark(87, 13, 2, R.violet.h, R.steel.h);
    d.rect(118, 26, 2, 2, R.coral.b);
    d.rect(85, 22, 1, 2, R.violet.h);
  },

  // 24: Piksel Karikatür — Bright artist studio easel with crisp 8x8 pixel canvas
  // half-painted cute cat, chunky paintbrush with cyan tip mid-stroke, 4 neon paint pots
  '24': function (d) {
    var R = d.R;
    // Layer 1: Bright sunlit artist studio backdrop
    d.sky(R.slate.b, R.cyan.o, R.slate.s);
    // Warm sunlit studio window panes on upper-left
    d.box(6, 5, 24, 30, R.cyan.s, R.cyan.h, R.cyan.o, R.slate.o);
    d.rect(8, 7, 9, 12, R.gold.h);
    d.rect(19, 7, 9, 12, R.gold.b);
    d.rect(8, 21, 9, 12, R.cyan.h);
    d.rect(19, 21, 9, 12, R.gold.h);
    d.glow(18, 18, 26, R.gold.h, 0.26);
    // Studio checkerboard floor
    d.checkerFloor(57, 15, R.slate.s, R.slate.b, 12);

    // Layer 2: A-frame wooden artist easel
    d.shadow(70, 67, 34, 4);
    // Easel rear & side angled wooden legs
    d.line(68, 4, 40, 68, R.amber.o, 5);
    d.line(68, 4, 40, 68, R.amber.s, 3);
    d.line(72, 4, 100, 68, R.amber.o, 5);
    d.line(72, 4, 100, 68, R.amber.s, 3);
    d.rect(68, 2, 4, 65, R.amber.o);
    d.rect(69, 3, 2, 63, R.amber.s);
    // Easel top clamp block
    d.box(64, 3, 12, 6, R.amber.b, R.amber.h, R.amber.s, R.amber.o);

    // Layer 3A: Crisp framed 8x8 pixel art canvas on the easel (x=46..94, y=8..54)
    d.box(44, 7, 52, 48, R.amber.b, R.amber.h, R.amber.s, R.amber.o);
    // Inner bright white/cream canvas area (x=48..92, y=10..52)
    d.rect(48, 10, 44, 42, R.steel.h);
    // Crisp 8x8 pixel mosaic grid starting at (50, 11), each cell = 5x5 px (total 40x40)
    var gx0 = 50;
    var gy0 = 11;
    var cs = 5;
    // Faint blueprint grid lines
    for (var gi = 0; gi <= 8; gi++) {
      d.rect(gx0 + gi * cs, gy0, 1, 40, R.steel.b);
      d.rect(gx0, gy0 + gi * cs, 40, 1, R.steel.b);
    }
    // Cute half-painted 8x8 pixel CAT portrait!
    // Left 5 columns vividly painted (gold/amber cat, mint eye, coral cheek/ear),
    // Right 3 columns partly blueprint sketch + fresh cyan paint stroke!
    var catGrid = [
      '.O....u.',
      'OPO..uPu',
      'OYYOOuu.',
      'OYMYYuCu',
      'OYYCYYCu',
      'ORYYYYu.',
      '.OYYYYu.',
      '..OOOO..'
    ];
    var catColors = {
      O: R.amber.o,
      Y: R.gold.b,
      P: R.coral.h,
      M: R.mint.b,
      C: R.cyan.b,
      R: R.coral.b,
      u: R.steel.b
    };
    for (var gr = 0; gr < 8; gr++) {
      for (var gc = 0; gc < 8; gc++) {
        var ch = catGrid[gr].charAt(gc);
        if (ch === '.') continue;
        var px = gx0 + gc * cs + 1;
        var py = gy0 + gr * cs + 1;
        if (ch === 'u') {
          // Unpainted faint sketch cell border
          d.rect(px, py, 4, 4, R.steel.h);
          d.rect(px + 1, py + 1, 2, 2, R.steel.b);
        } else {
          d.rect(px, py, 4, 4, catColors[ch]);
          if (ch === 'Y') d.rect(px, py, 2, 1, R.gold.h);
          if (ch === 'C') d.rect(px, py, 2, 2, R.cyan.h);
          if (ch === 'M') d.rect(px + 1, py + 1, 1, 1, R.steel.h);
        }
      }
    }

    // Wooden easel paint tray shelf across bottom of canvas
    d.box(34, 52, 72, 6, R.amber.b, R.amber.h, R.amber.s, R.amber.o);

    // 4 glowing neon paint pots along the easel tray (coral, gold, mint, cyan)
    var pots = [
      { x: 40, r: R.coral },
      { x: 56, r: R.gold },
      { x: 74, r: R.mint },
      { x: 90, r: R.cyan }
    ];
    for (var pi = 0; pi < pots.length; pi++) {
      var pt = pots[pi];
      d.glow(pt.x + 5, 48, 8, pt.r.b, 0.36);
      d.box(pt.x, 45, 10, 9, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
      d.rect(pt.x + 2, 47, 6, 5, pt.r.b);
      d.rect(pt.x + 2, 47, 2, 2, pt.r.h);
      // Paint rim & tiny overflow drip
      d.rect(pt.x + 1, 44, 8, 2, pt.r.b);
      d.rect(pt.x + 2, 44, 4, 1, pt.r.h);
      d.rect(pt.x + 6, 46, 2, 2, pt.r.b);
    }

    // Layer 3B: Chunky angled pixel paintbrush with cyan tip mid-stroke on right of canvas
    // Active paint glow right where bristles meet cell (col 6, row 3-4 -> x=82, y=28)
    d.glow(85, 29, 14, R.cyan.b, 0.50);
    // Wooden chunky brush handle extending down-right from (100, 32) to (144, 46)
    d.line(102, 33, 142, 45, R.amber.o, 9);
    d.line(102, 33, 142, 45, R.amber.b, 5);
    d.line(103, 31, 141, 43, R.amber.h, 2);
    // Rounded tail cap of handle
    d.disc(143, 45, 4, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    // Metallic silver ferrule collar
    d.line(93, 30, 102, 33, R.steel.o, 9);
    d.line(93, 30, 102, 33, R.steel.b, 5);
    d.line(94, 28, 101, 31, R.steel.h, 2);
    // Loaded cyan bristle tip touching the canvas
    d.poly([[81, 28], [92, 25], [94, 34], [83, 32]], R.cyan.o);
    d.poly([[82, 28], [91, 26], [93, 33], [84, 31]], R.cyan.b);
    d.poly([[83, 28], [90, 27], [89, 29]], R.cyan.h);

    // Layer 4: Neon paint droplets, flying cyan pixels & creative sparkles
    d.spark(82, 26, 3, R.cyan.h, R.steel.h);
    d.spark(94, 20, 2, R.gold.h, R.steel.h);
    d.spark(124, 22, 3, R.mint.b, R.steel.h);
    d.spark(138, 30, 2, R.coral.b, R.steel.h);
    d.rect(96, 17, 2, 2, R.cyan.b);
    d.rect(108, 22, 2, 2, R.gold.b);
    d.rect(118, 16, 2, 2, R.coral.b);
    d.rect(130, 56, 4, 2, R.cyan.b);
    d.rect(120, 61, 5, 2, R.coral.b);
  },

  // 25: Sapan Düellosu — Lush floating pixel island drifting over twilight clouds;
  // taut glowing neon slingshot pulling back a gold hero disc aimed at knocking a rival off the edge
  '25': function (d) {
    var R = d.R;
    // Layer 1: Twilight sky & drifting layered sunset clouds
    d.sky(R.violet.o, R.coral.s, R.amber.b);
    d.stars(250, 18, 26, R.gold.h, R.steel.h);

    // Puffy twilight pixel clouds far below the floating island
    var clouds = [
      [18, 60, 18, 7], [42, 64, 22, 8], [86, 66, 24, 7], [134, 62, 22, 8], [154, 56, 14, 6]
    ];
    for (var ci = 0; ci < clouds.length; ci++) {
      var cl = clouds[ci];
      d.oval(cl[0], cl[1] + 2, cl[2], cl[3], R.violet.s);
      d.oval(cl[0], cl[1], cl[2] - 2, cl[3] - 1, R.coral.h);
      d.oval(cl[0] - 3, cl[1] - 2, Math.max(4, cl[2] - 7), Math.max(2, cl[3] - 3), R.amber.h);
    }

    // Small companion floating rock islets left & right
    d.poly([[6, 40], [18, 40], [14, 48], [9, 46]], R.amber.o);
    d.rect(6, 38, 12, 3, R.mint.b);
    d.rect(7, 38, 9, 1, R.mint.h);
    d.poly([[144, 44], [156, 44], [152, 52], [147, 50]], R.amber.o);
    d.rect(144, 42, 12, 3, R.mint.b);
    d.rect(145, 42, 9, 1, R.mint.h);

    // Layer 2: Lush floating pixel island (layered cliff rock underside + emerald grass top)
    // Deep rock underside silhouette
    d.poly([
      [22, 36], [138, 36], [134, 45], [122, 52], [108, 56],
      [92, 64], [78, 66], [62, 61], [44, 55], [30, 48]
    ], R.slate.o);
    // Mid layered cliff strata
    d.poly([
      [24, 36], [136, 36], [131, 44], [118, 50], [104, 54],
      [90, 62], [78, 63], [64, 58], [46, 53], [32, 46]
    ], R.amber.o);
    // Warm sunlit upper-left rock facets
    d.poly([[26, 37], [68, 37], [62, 50], [46, 49], [34, 44]], R.amber.s);
    d.poly([[72, 37], [114, 37], [106, 48], [84, 54], [70, 48]], R.amber.s);
    // Rock texture ledges & cracks
    d.rect(36, 42, 16, 2, R.amber.b);
    d.rect(76, 44, 18, 2, R.amber.b);
    d.rect(56, 51, 14, 2, R.slate.b);
    d.rect(96, 48, 12, 2, R.slate.b);
    // Hanging island vines
    d.rect(34, 40, 2, 10, R.mint.s);
    d.rect(35, 42, 1, 6, R.mint.b);
    d.rect(124, 40, 2, 9, R.mint.s);
    d.rect(82, 60, 2, 6, R.mint.s);

    // Lush green grass top platform (perspective elliptical deck)
    d.oval(80, 35, 58, 9, R.mint.o);
    d.oval(80, 34, 56, 8, R.mint.s);
    d.oval(80, 33, 54, 7, R.mint.b);
    d.oval(76, 31, 44, 4, R.mint.h);
    // Overhanging pixel grass lip tufts
    for (var gx = 28; gx <= 130; gx += 8) {
      d.rect(gx, 38, 4, 3, R.mint.s);
      d.rect(gx + 1, 38, 2, 2, R.mint.b);
    }

    // Layer 3A: Taut glowing neon slingshot posts & stretched elastic bands
    // Slingshot anchor posts on left-center of island
    d.box(61, 21, 5, 11, R.amber.b, R.amber.h, R.amber.s, R.amber.o);
    d.box(61, 31, 5, 11, R.amber.b, R.amber.h, R.amber.s, R.amber.o);
    d.rect(62, 20, 3, 2, R.cyan.h);
    d.rect(62, 30, 3, 2, R.cyan.h);
    // Stretched glowing cyan slingshot bands pulled sharply back to hero at (40, 31)
    d.line(63, 23, 39, 29, R.cyan.o, 4);
    d.line(63, 23, 39, 29, R.cyan.b, 2);
    d.line(63, 23, 39, 29, R.cyan.h, 1);
    d.line(63, 37, 39, 33, R.cyan.o, 4);
    d.line(63, 37, 39, 33, R.cyan.b, 2);
    d.line(63, 37, 39, 33, R.cyan.h, 1);

    // Pulled-back GOLD HERO DISC inside slingshot pouch
    d.shadow(42, 38, 9, 3);
    d.glow(42, 30, 15, R.gold.b, 0.48);
    d.disc(42, 30, 8, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    // Determined visor & crown glint on hero disc
    d.rect(41, 28, 7, 3, R.slate.o);
    d.rect(42, 29, 2, 1, R.cyan.h);
    d.rect(46, 29, 2, 1, R.cyan.h);
    d.crown(42, 20, 1);

    // Crisp glowing dotted aim trajectory & chevron arrow toward rival (dark-outlined for contrast)
    for (var ax = 56; ax <= 98; ax += 7) {
      d.rect(ax - 1, 29, 6, 4, R.slate.o);
      d.rect(ax, 30, 4, 2, R.cyan.h);
      d.rect(ax + 1, 30, 2, 1, R.steel.h);
    }
    // Bold arrow head
    d.tri(102, 25, 111, 31, 102, 37, R.slate.o);
    d.tri(103, 27, 109, 31, 103, 35, R.cyan.h);

    // Layer 3B: Startled CORAL RIVAL DISC teetering off the right cliff edge!
    d.shadow(124, 38, 8, 2);
    d.glow(126, 29, 12, R.coral.b, 0.40);
    d.disc(126, 28, 7, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    // Wide startled eyes looking left
    d.rect(121, 26, 3, 3, R.steel.h);
    d.rect(121, 27, 1, 1, R.slate.o);
    d.rect(125, 26, 3, 3, R.steel.h);
    d.rect(125, 27, 1, 1, R.slate.o);

    // Layer 4: Tension sparks, crumbling edge debris & impact lines
    d.spark(36, 30, 3, R.cyan.h, R.steel.h);
    d.spark(63, 21, 2, R.gold.h, R.steel.h);
    d.spark(134, 21, 2, R.coral.h, R.steel.h);
    // Panic lines above rival
    d.line(133, 19, 137, 15, R.gold.h, 1);
    d.line(136, 23, 141, 21, R.gold.h, 1);
    // Crumbling grass & rock chunks falling off right edge
    d.rect(134, 41, 3, 3, R.amber.b);
    d.rect(138, 47, 2, 2, R.amber.s);
    d.rect(132, 51, 2, 2, R.mint.b);
    d.rect(140, 54, 2, 2, R.amber.o);
  },

  // 26: Kahve Taşmadan! — Chaotic retro pixel kitchen counter: boiling coffee pot
  // overflowing with foam on hot red burner, golden toast popping from chrome toaster, milk puddle
  '26': function (d) {
    var R = d.R;
    // Layer 1: Retro tiled pixel kitchen wall & counter
    d.sky(R.cyan.o, R.slate.b, R.slate.s);
    // Subway kitchen tiles across back wall (y=0..46)
    for (var ty = 0; ty < 46; ty += 8) {
      var off = ((ty / 8) % 2) * 8;
      for (var tx = -8; tx < 160; tx += 16) {
        d.box(tx + off, ty, 16, 8, R.slate.b, R.slate.h, R.slate.s, R.slate.o);
      }
    }
    // Hanging retro kitchen shelf upper-center with small mug & jar
    d.box(62, 14, 34, 4, R.amber.b, R.amber.h, R.amber.s, R.amber.o);
    d.box(66, 6, 8, 8, R.mint.b, R.mint.h, R.mint.s, R.mint.o);
    d.box(78, 7, 7, 7, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.box(88, 9, 6, 5, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    // Retro checkerboard kitchen countertop (y=46..72)
    d.checkerFloor(46, 26, R.steel.s, R.slate.b, 12);
    d.rect(0, 46, 160, 2, R.steel.b);

    // Layer 2A: Glowing hot red stove burner on left
    d.oval(40, 56, 22, 7, R.slate.o);
    d.glow(40, 54, 24, R.coral.b, 0.45);
    d.oval(40, 56, 18, 5, R.coral.o);
    d.ring(40, 56, 11, R.coral.b, 2);
    d.oval(40, 56, 14, 4, R.coral.b);
    d.oval(40, 56, 10, 3, R.amber.b);
    d.oval(40, 56, 5, 1, R.gold.h);
    // Tiny sizzling flames peeking under coffee pot
    d.flame(26, 51, 1);
    d.flame(54, 51, 1);

    // Layer 3A: Boiling retro copper coffee pot overflowing with bubbling foam!
    // Long angled dark handle extending to left
    d.line(6, 26, 26, 36, R.slate.o, 5);
    d.line(7, 26, 25, 35, R.amber.o, 3);
    d.line(7, 25, 24, 34, R.amber.s, 1);
    // Flared copper coffee pot / cezve body
    d.poly([[25, 53], [55, 53], [51, 31], [29, 31]], R.amber.o);
    d.poly([[27, 52], [53, 52], [49, 32], [31, 32]], R.amber.b);
    // Specular metallic highlight & shadow band on copper body
    d.poly([[30, 51], [35, 51], [34, 33], [32, 33]], R.amber.h);
    d.poly([[45, 51], [52, 51], [48, 33], [44, 33]], R.amber.s);
    // Pour spout on right rim
    d.poly([[49, 32], [57, 29], [52, 36]], R.amber.b);

    // MASSIVE OVERFLOWING BUBBLING COFFEE FOAM CLOUD!
    // Dark rich espresso rim band & frothy overflowing crema bubbles
    d.oval(40, 31, 12, 3, R.amber.o);
    d.glow(40, 24, 16, R.gold.h, 0.28);
    d.disc(31, 27, 5, R.amber.h, R.amber.o, R.steel.h, R.amber.b);
    d.disc(49, 27, 5, R.amber.h, R.amber.o, R.steel.h, R.amber.b);
    d.disc(37, 24, 6, R.gold.h, R.amber.o, R.steel.h, R.amber.b);
    d.disc(45, 25, 5, R.steel.h, R.amber.o, R.steel.h, R.gold.h);
    d.disc(41, 29, 5, R.amber.h, R.amber.o, R.gold.h, R.amber.b);
    // Frothy rising foam bubbles popping off top
    d.disc(34, 16, 2, R.steel.h, R.amber.o);
    d.disc(43, 15, 3, R.gold.h, R.amber.o, R.steel.h);
    d.disc(51, 19, 2, R.steel.h, R.amber.o);
    // Thick coffee & foam drips pouring down sides of copper pot
    d.rect(29, 31, 4, 12, R.amber.h);
    d.rect(30, 42, 2, 5, R.amber.b);
    d.rect(47, 31, 4, 15, R.gold.h);
    d.rect(48, 45, 2, 4, R.amber.b);
    d.rect(38, 32, 3, 9, R.amber.h);
    // Curling steam wisps above boiling pot
    d.oval(32, 9, 5, 2, R.steel.h);
    d.oval(44, 7, 6, 2, R.steel.b);
    d.oval(49, 11, 4, 2, R.steel.h);

    // Layer 3B: Splashing white milk puddle in center-bottom
    d.oval(80, 61, 18, 6, R.cyan.h);
    d.oval(80, 60, 15, 5, R.steel.h);
    d.oval(78, 59, 10, 3, R.steel.h);
    // Dynamic upward milk splash crown spikes & flying droplets
    d.tri(66, 59, 63, 50, 71, 58, R.steel.h);
    d.tri(74, 57, 77, 46, 81, 57, R.steel.h);
    d.tri(85, 57, 92, 48, 92, 58, R.steel.h);
    d.disc(63, 47, 2, R.steel.h, R.cyan.b);
    d.disc(77, 43, 2, R.steel.h, R.cyan.b);
    d.disc(93, 45, 2, R.steel.h, R.cyan.b);
    d.disc(85, 50, 1, R.steel.h);

    // Layer 3C: Golden toast popping HIGH out of gleaming chrome toaster on right!
    d.shadow(124, 58, 22, 4);
    // Popping toast slice #2 (slightly behind)
    d.box(118, 9, 19, 18, R.amber.b, R.gold.h, R.amber.s, R.amber.o);
    d.rect(121, 12, 13, 12, R.gold.b);
    // Popping toast slice #1 (front, tilted higher with melting butter pat!)
    d.box(107, 13, 20, 19, R.amber.b, R.gold.h, R.amber.s, R.amber.o);
    d.rect(110, 16, 14, 13, R.gold.b);
    d.rect(111, 17, 10, 2, R.gold.h);
    // Melting butter square on toast
    d.box(114, 19, 6, 5, R.gold.h, R.steel.h, R.gold.b, R.gold.s);
    // Upward pop speed lines
    d.line(109, 32, 109, 37, R.steel.h, 1);
    d.line(124, 30, 124, 36, R.steel.h, 1);
    d.line(135, 28, 135, 35, R.gold.h, 1);

    // Gleaming retro chrome toaster body
    d.box(102, 36, 44, 21, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    // Dark top toast slot
    d.rect(108, 37, 32, 3, R.slate.o);
    // Bright vertical chrome specular streak
    d.rect(107, 41, 4, 13, R.steel.h);
    d.rect(113, 41, 2, 13, R.cyan.h);
    // Red toaster lever popped up & feet
    d.rect(146, 40, 5, 4, R.coral.b);
    d.rect(147, 40, 3, 2, R.coral.h);
    d.rect(105, 57, 5, 2, R.slate.o);
    d.rect(138, 57, 5, 2, R.slate.o);

    // Layer 4: Chaotic panic sparks, bubbles & crumbs
    d.spark(40, 14, 3, R.coral.b, R.gold.h);
    d.spark(117, 7, 3, R.gold.h, R.steel.h);
    d.spark(55, 25, 2, R.gold.h, R.steel.h);
    d.rect(103, 18, 2, 2, R.gold.b);
    d.rect(139, 14, 2, 2, R.amber.b);
    d.rect(24, 21, 2, 2, R.steel.h);
  },

  // 27: Zehirli İkram — Atmospheric neon sushi bar with warm hanging red paper lanterns,
  // dark wood counter, silver cloche lifting over golden salmon nigiri vs fiery chili-wasabi sushi
  '27': function (d) {
    var R = d.R;
    // Layer 1: Atmospheric neon izakaya / sushi bar backdrop
    d.sky(R.slate.o, R.coral.o, R.slate.s);
    // Shoji lattice wooden wall screen behind counter
    d.rect(12, 4, 136, 42, R.slate.o);
    d.rect(14, 6, 132, 38, R.slate.s);
    for (var sx = 28; sx < 146; sx += 18) {
      d.rect(sx, 6, 2, 38, R.amber.o);
    }
    for (var sy = 16; sy < 44; sy += 12) {
      d.rect(14, sy, 132, 2, R.amber.o);
    }
    // Subtle neon cyan bar strip along counter backsplash
    d.rect(0, 44, 160, 2, R.cyan.b);
    d.rect(0, 44, 160, 1, R.cyan.h);

    // Layer 2A: Warm hanging red paper lanterns (left & right)
    var lanterns = [20, 140];
    for (var li = 0; li < lanterns.length; li++) {
      var lx = lanterns[li];
      d.glow(lx, 17, 20, R.coral.b, 0.42);
      d.rect(lx, 0, 1, 7, R.gold.s);
      d.rect(lx - 4, 7, 9, 2, R.slate.o);
      d.oval(lx, 17, 8, 9, R.coral.o);
      d.oval(lx, 17, 7, 8, R.coral.b);
      d.oval(lx - 1, 16, 4, 6, R.amber.b);
      d.oval(lx - 1, 15, 2, 3, R.gold.h);
      // Lantern horizontal ribs
      d.rect(lx - 6, 13, 13, 1, R.coral.s);
      d.rect(lx - 7, 17, 15, 1, R.coral.s);
      d.rect(lx - 6, 21, 13, 1, R.coral.s);
      d.rect(lx - 4, 25, 9, 2, R.slate.o);
      // Hanging gold tassel
      d.rect(lx, 27, 1, 5, R.gold.b);
      d.rect(lx - 1, 30, 3, 2, R.gold.h);
    }

    // Layer 2B: Dark lacquered wood sushi counter across bottom
    d.rect(0, 46, 160, 26, R.amber.o);
    d.rect(0, 47, 160, 18, R.slate.o);
    d.rect(0, 48, 160, 16, R.amber.o);
    d.rect(0, 46, 160, 2, R.amber.s);
    d.rect(0, 46, 160, 1, R.amber.b);
    d.rect(0, 64, 160, 8, R.slate.o);
    d.rect(0, 65, 160, 1, R.amber.s);

    // Two dark lacquered rectangular sushi serving plates
    d.shadow(48, 60, 24, 4);
    d.box(26, 51, 44, 10, R.slate.s, R.steel.s, R.slate.o, R.slate.o);
    d.rect(28, 52, 40, 2, R.slate.h);

    d.shadow(114, 60, 24, 4);
    d.box(92, 51, 44, 10, R.slate.s, R.coral.s, R.slate.o, R.slate.o);
    d.rect(94, 52, 40, 2, R.coral.o);

    // Layer 3A (LEFT): Delicious golden salmon nigiri under a lifting gleaming silver cloche!
    d.glow(48, 44, 16, R.gold.b, 0.30);
    // Plump white pixel sushi rice pillow
    d.oval(48, 53, 13, 4, R.steel.s);
    d.oval(48, 52, 12, 4, R.steel.h);
    d.rect(38, 52, 20, 2, R.steel.b);
    // Luscious golden-orange salmon slice draped plumply over rice
    d.oval(48, 47, 15, 5, R.amber.o);
    d.oval(48, 46, 14, 4, R.amber.b);
    d.oval(47, 45, 12, 3, R.gold.b);
    // Crisp white marbling stripes across salmon
    d.line(37, 45, 41, 49, R.amber.h, 1);
    d.line(42, 44, 46, 49, R.amber.h, 1);
    d.line(51, 44, 55, 49, R.amber.h, 1);
    d.line(56, 45, 59, 48, R.amber.h, 1);
    // Crisp dark nori seaweed wrap band hugging center of nigiri
    d.rect(46, 43, 5, 12, R.slate.o);
    d.rect(47, 44, 3, 10, R.mint.o);
    d.rect(47, 44, 1, 10, R.mint.s);

    // Gleaming Silver Cloche Dome lifting dramatically above the salmon nigiri!
    // Lift motion streaks
    d.line(30, 32, 30, 38, R.steel.h, 1);
    d.line(66, 30, 66, 36, R.steel.h, 1);
    // Cloche metallic dome (slightly tilted for dynamic lifting motion)
    d.poly([[25, 31], [71, 27], [68, 16], [58, 10], [36, 11], [27, 19]], R.steel.o);
    d.poly([[27, 30], [69, 26], [66, 17], [57, 11], [37, 12], [29, 19]], R.steel.b);
    // Bright curved specular reflection on silver dome
    d.poly([[32, 26], [39, 14], [45, 13], [38, 25]], R.steel.h);
    d.poly([[54, 24], [66, 23], [63, 16], [55, 14]], R.steel.s);
    // Flared cloche rim lip & round top handle knob
    d.line(23, 31, 72, 27, R.steel.h, 2);
    d.line(23, 32, 72, 28, R.steel.o, 1);
    d.disc(47, 8, 3, R.steel.b, R.steel.o, R.steel.h, R.steel.s);

    // Layer 3B (RIGHT): Steaming fiery red chili-wasabi trap sushi!
    d.glow(114, 44, 22, R.coral.b, 0.50);
    // Spicy sushi rice & dark nori maki base
    d.oval(114, 53, 12, 4, R.slate.o);
    d.oval(114, 52, 11, 3, R.steel.b);
    d.rect(103, 50, 22, 4, R.slate.o);
    // Glowing toxic neon-mint wasabi dollop mound
    d.oval(114, 47, 10, 4, R.mint.o);
    d.oval(114, 46, 9, 3, R.mint.b);
    d.oval(113, 45, 6, 2, R.mint.h);
    // Fiery curved red chili pepper perched menacingly on top
    d.poly([[104, 45], [112, 41], [123, 42], [126, 46], [117, 47], [108, 47]], R.coral.o);
    d.poly([[105, 45], [112, 42], [122, 43], [124, 45], [116, 46], [109, 46]], R.coral.b);
    d.line(109, 43, 118, 43, R.coral.h, 1);
    // Chili stem
    d.line(123, 43, 127, 40, R.mint.b, 2);
    // Blazing fire flames & eerie red steam rising from the trap sushi!
    d.flame(114, 31, 2);
    d.flame(103, 37, 1);
    d.flame(125, 37, 1);

    // Layer 4: Wooden chopsticks on counter, golden sparkles left & fiery embers right
    d.line(66, 66, 96, 65, R.amber.b, 1);
    d.line(66, 68, 96, 68, R.amber.s, 1);
    d.spark(34, 44, 3, R.gold.h, R.steel.h);
    d.spark(62, 42, 2, R.gold.b, R.steel.h);
    d.spark(48, 4, 2, R.steel.h, R.cyan.h);
    d.spark(106, 24, 2, R.coral.h, R.gold.h);
    d.spark(124, 26, 2, R.amber.b, R.gold.h);
    d.rect(112, 16, 2, 2, R.coral.b);
    d.rect(119, 19, 2, 2, R.amber.b);
  },

  // 28: Kargo Bandı — Industrial factory floor with rolling conveyor belt carrying neon crates,
  // overhead yellow robotic crane claw holding package, cyan hydraulic stamper sealing & flying scrap gear
  '28': function (d) {
    var R = d.R;
    // Layer 1: Industrial pixel factory wall & steel girders
    d.sky(R.slate.o, R.slate.s, R.steel.o);
    // Vertical steel factory columns with rivets
    d.box(6, 0, 10, 52, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.box(144, 0, 10, 52, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    for (var ry = 6; ry < 48; ry += 10) {
      d.rect(8, ry, 2, 2, R.steel.b);
      d.rect(146, ry, 2, 2, R.steel.b);
    }
    // Overhead crane girder rail
    d.box(0, 4, 160, 7, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    // Hazard yellow-and-dark caution stripe band across back wall
    d.rect(16, 40, 128, 6, R.slate.o);
    for (var hx = 16; hx < 142; hx += 10) {
      d.poly([[hx, 46], [hx + 4, 40], [hx + 8, 40], [hx + 4, 46]], R.gold.b);
    }

    // Layer 2: Heavy industrial rolling conveyor belt across bottom (y=50..68)
    d.rect(0, 49, 160, 5, R.slate.o);
    d.rect(0, 50, 160, 3, R.slate.b);
    // Belt treads & directional motion arrows
    for (var tx = 4; tx < 158; tx += 12) {
      d.rect(tx, 50, 4, 3, R.slate.h);
      d.rect(tx + 6, 51, 2, 1, R.cyan.b);
    }
    // Brushed steel conveyor frame & rotating rollers
    d.box(0, 54, 160, 12, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    for (var wx = 14; wx <= 146; wx += 22) {
      d.disc(wx, 60, 4, R.steel.b, R.slate.o, R.steel.h, R.steel.o);
      d.rect(wx - 1, 59, 2, 2, R.gold.b);
    }
    d.rect(0, 66, 160, 6, R.slate.o);

    // Layer 3A (LEFT): Sealed mint neon cargo crate rolling on conveyor belt
    d.shadow(32, 51, 13, 2);
    d.glow(32, 41, 14, R.mint.b, 0.34);
    d.box(20, 33, 24, 17, R.mint.s, R.mint.h, R.mint.o, R.slate.o);
    d.box(23, 36, 18, 11, R.slate.b, R.mint.b, R.slate.o, R.mint.o);
    d.line(24, 37, 39, 45, R.mint.b, 1);
    d.line(39, 37, 24, 45, R.mint.b, 1);
    d.rect(29, 39, 6, 4, R.mint.h);

    // Layer 3B (CENTER): Overhead yellow robotic crane claw holding a neon violet crate
    // Trolley carriage on overhead rail
    d.box(64, 3, 20, 9, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    // Vertical telescopic hydraulic crane arm
    d.rect(71, 12, 6, 12, R.steel.o);
    d.rect(72, 12, 4, 12, R.steel.b);
    d.rect(73, 12, 1, 12, R.steel.h);
    // Crane wrist joint
    d.disc(74, 24, 4, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    // Articulated yellow pincer jaws gripping the suspended crate
    d.line(71, 24, 60, 32, R.gold.o, 4);
    d.line(71, 24, 60, 32, R.gold.b, 2);
    d.line(60, 32, 62, 41, R.gold.o, 4);
    d.line(60, 32, 62, 41, R.gold.b, 2);
    d.line(77, 24, 88, 32, R.gold.o, 4);
    d.line(77, 24, 88, 32, R.gold.b, 2);
    d.line(88, 32, 86, 41, R.gold.o, 4);
    d.line(88, 32, 86, 41, R.gold.b, 2);
    // Suspended violet/gold neon package held by claw
    d.glow(74, 38, 15, R.violet.b, 0.36);
    d.box(63, 30, 22, 16, R.violet.b, R.violet.h, R.violet.s, R.violet.o);
    d.rect(65, 36, 18, 4, R.gold.b);
    d.rect(72, 31, 4, 14, R.gold.b);
    d.rect(72, 36, 4, 4, R.gold.h);

    // Layer 3C (RIGHT-CENTER): Cyan hydraulic stamper sealing a glowing crate!
    // Ceiling stamper housing & dual hydraulic rods
    d.box(102, 4, 26, 10, R.cyan.s, R.cyan.h, R.cyan.o, R.slate.o);
    d.rect(107, 14, 4, 16, R.steel.b);
    d.rect(108, 14, 1, 16, R.steel.h);
    d.rect(119, 14, 4, 16, R.steel.b);
    d.rect(120, 14, 1, 16, R.steel.h);
    // Heavy cyan neon stamper head pressing down onto crate
    d.box(101, 27, 28, 8, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    d.rect(105, 34, 20, 2, R.steel.h);
    // Glowing sealed crate underneath stamper
    d.shadow(115, 51, 13, 2);
    d.glow(115, 36, 20, R.cyan.b, 0.54);
    d.box(104, 35, 22, 15, R.cyan.s, R.cyan.h, R.cyan.o, R.slate.o);
    d.rect(108, 39, 14, 7, R.cyan.b);
    d.rect(111, 41, 8, 3, R.cyan.h);

    // Layer 3D (FAR RIGHT): Flying scrap gear tossed aside with sparks!
    d.sweep(138, 36, 14, -2.5, -0.4, R.amber.b, 1);
    var gx = 144;
    var gy = 25;
    // Gear teeth
    d.rect(gx - 7, gy - 2, 14, 4, R.coral.o);
    d.rect(gx - 2, gy - 7, 4, 14, R.coral.o);
    d.line(gx - 5, gy - 5, gx + 5, gy + 5, R.amber.b, 3);
    d.line(gx + 5, gy - 5, gx - 5, gy + 5, R.amber.b, 3);
    d.disc(gx, gy, 5, R.steel.b, R.slate.o, R.steel.h, R.steel.s);
    d.disc(gx, gy, 2, R.slate.o);

    // Layer 4: Hydraulic seal flash sparks & motion polish
    d.spark(102, 35, 3, R.cyan.h, R.steel.h);
    d.spark(128, 35, 3, R.cyan.h, R.steel.h);
    d.spark(136, 20, 2, R.amber.h, R.steel.h);
    d.line(96, 35, 101, 35, R.cyan.h, 1);
    d.line(129, 35, 134, 35, R.cyan.h, 1);
    d.rect(133, 30, 2, 2, R.coral.b);
    d.rect(152, 18, 2, 2, R.gold.b);
  },

  // 29: Balon Şişirme — Festive night carnival booth with marquee lights;
  // massive taut glossy crimson-pink balloon inflated huge over brass air pump beside smaller locked gold balloon
  '29': function (d) {
    var R = d.R;
    // Layer 1: Starry carnival night sky & distant Ferris wheel silhouette
    d.sky(R.slate.o, R.violet.o, R.slate.b);
    d.stars(290, 24, 36, R.gold.h, R.cyan.h);
    // Faint distant Ferris wheel silhouette on left
    d.ring(18, 36, 16, R.slate.h, 1);
    d.line(18, 36, 8, 54, R.slate.h, 1);
    d.line(18, 36, 28, 54, R.slate.h, 1);
    d.line(18, 20, 18, 52, R.slate.b, 1);
    d.line(2, 36, 34, 36, R.slate.b, 1);

    // Layer 2: Striped festive carnival booth awning & marquee bulbs
    for (var ax = 0; ax < 160; ax += 12) {
      var isRed = ((ax / 12) % 2) === 0;
      d.rect(ax, 0, 12, 9, isRed ? R.coral.b : R.steel.h);
      d.rect(ax, 8, 12, 2, isRed ? R.coral.s : R.gold.h);
      d.oval(ax + 6, 10, 5, 2, isRed ? R.coral.s : R.gold.b);
    }
    // Glowing colorful marquee string bulbs along booth canopy
    var bulbCols = [R.gold.h, R.cyan.h, R.coral.h, R.mint.h];
    for (var bx = 8; bx < 156; bx += 14) {
      var bCol = bulbCols[(bx / 14) & 3];
      d.glow(bx, 11, 5, bCol, 0.42);
      d.disc(bx, 11, 2, bCol, R.slate.o, R.steel.h);
    }
    // Wooden carnival game booth counter across bottom
    d.rect(0, 54, 160, 18, R.amber.o);
    d.rect(0, 55, 160, 3, R.gold.b);
    d.rect(0, 55, 160, 1, R.gold.h);
    for (var cx = 8; cx < 160; cx += 24) {
      d.box(cx, 60, 18, 10, R.coral.o, R.coral.s, R.slate.o, R.slate.o);
    }

    // Layer 3A (RIGHT): Smaller safely locked GOLD balloon tied to booth cleat
    d.shadow(124, 57, 10, 2);
    d.glow(124, 34, 16, R.gold.b, 0.38);
    // Crisp wavy balloon string to counter cleat
    d.line(124, 46, 124, 56, R.steel.h, 1);
    d.box(120, 54, 8, 4, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    // Glossy gold balloon
    d.disc(124, 33, 12, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    // Crisp curved window highlight on gold balloon
    d.poly([[116, 26], [120, 24], [119, 30], [115, 31]], R.steel.h);
    d.rect(116, 33, 2, 2, R.gold.h);
    // Balloon knot
    d.tri(121, 46, 127, 46, 124, 44, R.gold.s);
    // Gleaming mint/gold padlock badge right at knot showing it's LOCKED/SAFE
    d.sweep(132, 47, 3, Math.PI, Math.PI * 2, R.mint.h, 2);
    d.box(128, 47, 9, 7, R.mint.b, R.mint.h, R.mint.s, R.mint.o);
    d.rect(132, 49, 1, 3, R.mint.o);

    // Layer 3B (CENTER-LEFT): Brass air pump & MASSIVE taut glossy crimson-pink balloon!
    d.shadow(62, 62, 20, 4);
    // Chunky brass air pump base & cylinder on the counter
    d.box(46, 54, 32, 7, R.gold.s, R.gold.b, R.gold.o, R.slate.o);
    d.box(55, 45, 14, 13, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    // Pump side handle bar (left)
    d.line(42, 49, 55, 49, R.steel.b, 2);
    d.box(38, 45, 5, 9, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    // Pressure gauge dial on front of brass pump (needle pegged red!)
    d.disc(62, 52, 4, R.steel.h, R.slate.o);
    d.line(62, 52, 65, 50, R.coral.b, 1);
    d.rect(61, 51, 2, 2, R.slate.o);

    // MASSIVE OVER-INFLATED GLOSSY CRIMSON-PINK BALLOON (pulsing near pop!)
    d.glow(62, 30, 30, R.coral.b, 0.36);
    // Balloon nozzle stretched tight over pump valve
    d.tri(58, 47, 66, 47, 62, 43, R.coral.o);
    // Huge plump glossy body
    d.oval(62, 29, 23, 20, R.coral.o);
    d.oval(62, 29, 22, 19, R.coral.b);
    // Lower-right crescent shadow
    d.oval(67, 34, 16, 13, R.coral.s);
    d.oval(60, 27, 18, 15, R.coral.b);
    // Warm top-left rim light & big crisp glossy specular window shine
    d.oval(53, 21, 9, 6, R.coral.h);
    d.poly([[45, 22], [51, 16], [56, 17], [49, 25]], R.steel.h);
    d.rect(45, 27, 3, 3, R.steel.h);
    // Subtle pulsing inner shine rings
    d.sweep(62, 29, 18, -2.5, -1.7, R.steel.h, 1);

    // Layer 4: Urgent tension sparks, strain arcs & carnival sparkles!
    // Strained vibration arcs hugging the massive balloon
    d.sweep(62, 29, 26, -2.8, -2.1, R.gold.h, 1);
    d.sweep(62, 29, 26, -0.9, -0.2, R.gold.h, 1);
    d.sweep(62, 29, 27, 0.3, 0.8, R.coral.h, 1);
    d.sweep(62, 29, 27, 2.3, 2.8, R.coral.h, 1);
    // Tension electric sparks popping off edges
    d.spark(36, 22, 3, R.gold.h, R.steel.h);
    d.spark(88, 20, 3, R.gold.h, R.steel.h);
    d.spark(86, 40, 2, R.coral.h, R.steel.h);
    d.spark(38, 40, 2, R.coral.h, R.steel.h);
    d.spark(114, 21, 2, R.gold.h, R.steel.h);
    d.spark(136, 36, 2, R.mint.h, R.steel.h);
  },

  // 30: Simetri Ustası — Glowing cyan holographic vertical mirror beam down exact center;
  // left side bright mint/gold half-butterfly mosaic, right side being painted symmetrically with laser brush sparks
  '30': function (d) {
    var R = d.R;
    // Layer 1: Dark holographic precision grid chamber
    d.sky(R.slate.o, R.cyan.o, R.slate.o);
    // Precision holographic pixel grid across background
    for (var gx = 8; gx < 160; gx += 8) {
      d.rect(gx, 0, 1, 72, R.slate.s);
    }
    for (var gy = 8; gy < 72; gy += 8) {
      d.rect(0, gy, 160, 1, R.slate.s);
    }
    // Corner holographic frame brackets
    d.rect(4, 4, 10, 2, R.cyan.s);
    d.rect(4, 4, 2, 10, R.cyan.s);
    d.rect(146, 4, 10, 2, R.cyan.s);
    d.rect(154, 4, 2, 10, R.cyan.s);
    d.rect(4, 66, 10, 2, R.cyan.s);
    d.rect(4, 58, 2, 10, R.cyan.s);
    d.rect(146, 66, 10, 2, R.cyan.s);
    d.rect(154, 58, 2, 10, R.cyan.s);

    // Layer 2: Blazing cyan holographic vertical mirror beam down exact center (x=79..80)
    d.glow(80, 18, 20, R.cyan.b, 0.36);
    d.glow(80, 36, 24, R.cyan.b, 0.44);
    d.glow(80, 54, 20, R.cyan.b, 0.36);
    d.rect(77, 4, 6, 64, R.cyan.o);
    d.rect(78, 4, 4, 64, R.cyan.b);
    d.rect(79, 4, 2, 64, R.steel.h);
    // Top & bottom metallic laser mirror emitters
    d.box(71, 0, 18, 6, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(75, 4, 10, 2, R.cyan.h);
    d.box(71, 66, 18, 6, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(75, 66, 10, 2, R.cyan.h);

    // Layer 3A & 3B: Symmetrical Half-Butterfly Pixel Mosaic!
    // Each half is 11 columns x 13 rows, cell size = 4x4 px (graceful butterfly silhouette!)
    // Left wing sits at x=34..78, y=10..62; Right wing mirrors pixel-for-pixel at x=82..126, y=10..62
    var halfWing = [
      '.......G...',
      '........G..',
      '.KKKK....K.',
      'KMHHMK..KMK',
      'KMRYMMKKGMK',
      'KMHYMMMGCMK',
      '.KMMMMGGCMK',
      '..KKKMMKGMK',
      '..KMMYKKGMK',
      '.KMHRMMKMK.',
      '.KMMMMKKK..',
      '..KMMK.....',
      '...KK......'
    ];
    var wingPal = {
      K: R.slate.o,
      M: R.mint.b,
      H: R.mint.h,
      G: R.gold.b,
      Y: R.gold.h,
      R: R.coral.b,
      C: R.cyan.h
    };
    var cs = 4;
    var leftX0 = 34;
    var rightX0 = 82;
    var topY0 = 10;

    // Glow behind completed left wing
    d.glow(56, 36, 24, R.mint.b, 0.30);

    for (var wr = 0; wr < 13; wr++) {
      for (var wc = 0; wc < 11; wc++) {
        var ch = halfWing[wr].charAt(wc);
        if (ch === '.') continue;
        var col = wingPal[ch];
        // LEFT SIDE: 100% completed vivid mosaic tile
        var lx = leftX0 + wc * cs;
        var ly = topY0 + wr * cs;
        d.rect(lx, ly, cs, cs, R.slate.o);
        d.rect(lx, ly, cs - 1, cs - 1, col);
        if (ch === 'M' || ch === 'G') {
          d.rect(lx, ly, 1, 1, R.steel.h);
        }

        // RIGHT SIDE: Exact horizontal mirror! Top 8 rows painted bright,
        // lower-right hindwing glowing cyan holographic wireframe blueprint being completed!
        var mCol = 10 - wc;
        var rx = rightX0 + mCol * cs;
        var ry = topY0 + wr * cs;
        var isPainted = (wr < 8) || (wr === 8 && mCol <= 5);
        if (isPainted) {
          d.rect(rx, ry, cs, cs, R.slate.o);
          d.rect(rx, ry, cs - 1, cs - 1, col);
          if (ch === 'M' || ch === 'G') {
            d.rect(rx, ry, 1, 1, R.steel.h);
          }
        } else {
          // Holographic blueprint preview cell waiting for laser brush
          d.rect(rx, ry, cs - 1, cs - 1, R.cyan.o);
          d.rect(rx, ry, cs - 1, 1, R.cyan.s);
          d.rect(rx, ry, 1, cs - 1, R.cyan.s);
          d.rect(rx + 1, ry + 1, 1, 1, R.cyan.b);
        }
      }
    }

    // Center glowing butterfly thorax resting on the mirror spine
    d.box(77, 26, 6, 20, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.disc(80, 24, 3, R.mint.h, R.slate.o, R.steel.h, R.mint.b);

    // Layer 3C: Gleaming Laser Stylus / Brush painting cell (rx=106, ry=44) on the right wing!
    var tipX = 108;
    var tipY = 44;
    // Active freshly-snapped glowing mosaic pixel tile right under laser tip
    d.glow(tipX, tipY, 15, R.gold.h, 0.50);
    d.rect(106, 44, 4, 4, R.gold.h);
    d.rect(107, 45, 2, 2, R.steel.h);
    // Sleek cyber laser brush handle angled from bottom-right (148, 62) up to tip (112, 46)
    d.line(115, 48, 148, 62, R.slate.o, 8);
    d.line(115, 48, 148, 62, R.steel.b, 4);
    d.line(116, 46, 148, 60, R.steel.h, 1);
    // Glowing cyan energy core band along stylus
    d.line(124, 52, 138, 58, R.cyan.b, 2);
    // Laser emitter nozzle & focused beam hitting the tile
    d.poly([[110, 45], [118, 45], [115, 51]], R.cyan.h);
    d.line(tipX, tipY, 113, 47, R.steel.h, 2);

    // Layer 4: Mirror reflection scanlines & symmetric twin sparkles!
    d.line(66, 28, 94, 28, R.cyan.h, 1);
    d.line(70, 44, 90, 44, R.cyan.b, 1);
    // Symmetrical twin sparkles on both wings
    d.spark(46, 30, 3, R.gold.h, R.steel.h);
    d.spark(114, 30, 3, R.gold.h, R.steel.h);
    // Laser painting sparks flying around active brush tip
    d.spark(tipX, tipY, 4, R.cyan.h, R.steel.h);
    d.spark(115, 38, 2, R.mint.h, R.steel.h);
    d.spark(100, 50, 2, R.gold.b, R.steel.h);
    d.rect(102, 39, 2, 2, R.gold.h);
    d.rect(118, 52, 2, 2, R.cyan.b);
  }
};

    if (typeof SCENES_PART === 'object') {
      Object.keys(SCENES_PART).forEach(function (k) { SCENES[k] = SCENES_PART[k]; });
    }
  })();


  // === part4 (31-40) ===
  (function () {
var SCENES_PART = {

  // 31: Tepsi Dengesi — Upscale neon bistro, tilted silver waiter tray on gloved hand,
  // 5 wobbling cocktail glasses & bottles against horizontal white wind streaks
  '31': function (d) {
    var R = d.R;
    // Layer 1: Upscale night bistro interior & neon window
    d.sky(R.slate.o, R.violet.o, R.slate.s);
    d.stars(31, 14, 28, R.gold.h, R.cyan.b);

    // Arched bistro back window overlooking warm neon city lights
    d.rect(30, 8, 100, 38, R.slate.o);
    d.dither(32, 10, 96, 34, R.slate.s, R.violet.o);
    d.city(311, 44, R.slate.o, R.slate.b, R.gold.b, R.coral.b);
    // Solid upscale bistro side walls framing the window cleanly
    d.dither(0, 0, 30, 50, R.slate.o, R.violet.o);
    d.dither(130, 0, 30, 50, R.slate.o, R.violet.o);
    d.rect(0, 0, 160, 8, R.slate.o);
    // Window mullion frames
    d.rect(30, 8, 100, 2, R.amber.o);
    d.rect(30, 44, 100, 2, R.amber.o);
    d.rect(30, 8, 2, 38, R.amber.o);
    d.rect(128, 8, 2, 38, R.amber.o);
    d.rect(62, 10, 2, 34, R.amber.o);
    d.rect(96, 10, 2, 34, R.amber.o);

    // Hanging warm bistro pendant lamps
    var lamps = [22, 79, 138];
    for (var li = 0; li < lamps.length; li++) {
      var lx = lamps[li];
      d.line(lx, 0, lx, 8, R.steel.s, 1);
      d.glow(lx, 12, 14, R.gold.b, 0.35);
      d.poly([[lx - 5, 11], [lx + 5, 11], [lx + 3, 7], [lx - 3, 7]], R.amber.s);
      d.rect(lx - 4, 10, 9, 1, R.gold.b);
      d.rect(lx - 2, 11, 5, 2, R.gold.h);
    }

    // Layer 2: Velvet side drapes & distant bistro bar counter
    d.poly([[0, 0], [20, 0], [15, 28], [8, 52], [0, 52]], R.coral.o);
    d.poly([[0, 0], [14, 0], [10, 26], [5, 48], [0, 48]], R.coral.s);
    d.line(11, 2, 7, 46, R.coral.b, 1);
    d.poly([[160, 0], [140, 0], [145, 28], [152, 52], [160, 52]], R.coral.o);
    d.poly([[160, 0], [146, 0], [150, 26], [155, 48], [160, 48]], R.coral.s);
    d.line(149, 2, 153, 46, R.coral.b, 1);

    // Mahogany bistro bar ledge at bottom
    d.rect(0, 50, 160, 22, R.amber.o);
    d.dither(0, 53, 160, 19, R.slate.o, R.amber.o);
    d.rect(0, 50, 160, 2, R.amber.b);
    d.rect(0, 52, 160, 1, R.gold.h);
    // Warm neon under-bar strip
    d.rect(12, 56, 136, 1, R.coral.b);

    // Layer 3: Tuxedo forearm, white gloved hand & tilted gleaming silver tray
    // Waiter tuxedo sleeve rising from bottom center
    d.poly([[69, 72], [85, 72], [84, 57], [73, 57]], R.slate.o);
    d.poly([[71, 72], [82, 72], [82, 58], [74, 58]], R.slate.b);
    d.line(74, 59, 72, 71, R.slate.h, 1);
    // Crisp white shirt cuff & gold cufflink
    d.box(73, 55, 11, 5, R.steel.h, R.steel.h, R.steel.b, R.steel.o);
    d.rect(80, 57, 2, 2, R.gold.b);
    // Expressive white gloved hand splayed beneath tray center
    d.poly([[74, 55], [84, 55], [88, 49], [72, 48]], R.steel.o);
    d.poly([[75, 54], [83, 54], [86, 49], [73, 48]], R.steel.h);
    d.rect(76, 51, 7, 2, R.steel.b);
    // Splayed gloved fingertips touching tray bottom
    d.rect(70, 46, 4, 3, R.steel.h);
    d.rect(75, 45, 4, 3, R.steel.h);
    d.rect(81, 46, 4, 3, R.steel.h);
    d.rect(86, 47, 4, 3, R.steel.b);

    // Tilted gleaming silver waiter tray (left higher y=40, right lower y=49)
    d.poly([[32, 39], [128, 48], [125, 53], [35, 44]], R.steel.o);
    d.poly([[34, 40], [126, 49], [124, 52], [36, 43]], R.steel.s);
    d.poly([[33, 38], [127, 47], [125, 50], [35, 41]], R.steel.b);
    d.line(34, 38, 126, 47, R.steel.h, 1);
    d.line(42, 40, 116, 47, R.steel.h, 1);

    // 5 colorful wobbling cocktail glasses & bottles along tilted tray
    // 1) Far-left: Tall cyan-mint mojito highball tilting left
    d.poly([[41, 38], [50, 39], [52, 23], [43, 22]], R.cyan.o);
    d.poly([[42, 37], [49, 38], [51, 24], [44, 23]], R.cyan.b);
    d.poly([[43, 37], [47, 37], [48, 28], [44, 28]], R.mint.b);
    d.rect(45, 25, 2, 2, R.steel.h);
    d.rect(47, 29, 2, 2, R.cyan.h);
    d.line(44, 22, 51, 23, R.steel.h, 1);
    d.line(49, 23, 53, 17, R.coral.b, 1);
    d.disc(43, 22, 2, R.mint.b, R.mint.o, R.mint.h, R.mint.s);

    // 2) Mid-left: Coral-pink martini glass wobbling with olive on pick
    d.line(61, 41, 66, 42, R.steel.h, 1);
    d.line(64, 41, 65, 34, R.steel.b, 1);
    d.poly([[56, 24], [73, 26], [65, 35]], R.coral.o);
    d.poly([[58, 25], [71, 27], [65, 34]], R.coral.b);
    d.poly([[59, 26], [67, 27], [65, 33]], R.coral.h);
    d.line(56, 24, 73, 26, R.steel.h, 1);
    d.line(62, 22, 68, 30, R.gold.h, 1);
    d.disc(65, 26, 2, R.mint.b, R.mint.o, R.mint.h, R.mint.s);

    // 3) Center: Tall emerald-gold champagne bottle tilting slightly right
    d.poly([[77, 42], [87, 43], [88, 27], [78, 26]], R.mint.o);
    d.poly([[78, 41], [86, 42], [87, 28], [79, 27]], R.mint.s);
    d.line(80, 28, 79, 40, R.mint.h, 1);
    d.poly([[80, 27], [86, 28], [86, 17], [82, 16]], R.mint.o);
    d.poly([[81, 27], [85, 27], [85, 18], [83, 17]], R.gold.b);
    d.rect(83, 14, 3, 3, R.amber.b);
    d.rect(83, 14, 2, 1, R.gold.h);
    // Gold bottle label band (pure geometric stripes, zero text)
    d.box(79, 32, 7, 6, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    // 4) Mid-right: Golden amber cocktail snifter sloshing right
    d.line(95, 44, 102, 45, R.steel.h, 1);
    d.line(98, 44, 99, 39, R.steel.b, 1);
    d.disc(99, 34, 6, R.amber.b, R.amber.o, R.gold.h, R.amber.s);
    d.poly([[94, 30], [105, 32], [104, 28], [95, 27]], R.slate.s);
    d.line(94, 28, 105, 30, R.steel.h, 1);
    d.disc(101, 31, 2, R.coral.b, R.coral.o, R.coral.h, R.coral.s);

    // 5) Far-right: Violet tropical goblet sliding toward rim
    d.line(112, 46, 118, 47, R.steel.h, 1);
    d.line(115, 46, 117, 41, R.steel.b, 1);
    d.poly([[111, 30], [123, 32], [120, 41], [113, 40]], R.violet.o);
    d.poly([[112, 31], [122, 33], [119, 40], [114, 39]], R.violet.b);
    d.poly([[113, 32], [118, 33], [117, 39], [114, 38]], R.violet.h);
    d.line(111, 30, 123, 32, R.steel.h, 1);
    // Cocktail umbrella
    d.line(118, 32, 123, 24, R.gold.h, 1);
    d.tri(119, 25, 126, 21, 127, 27, R.gold.b);
    d.line(119, 25, 126, 21, R.gold.h, 1);

    // Layer 4: Horizontal white wind streaks, sloshing droplets & metallic sparks
    d.line(4, 16, 36, 16, R.steel.h, 1);
    d.line(12, 19, 32, 19, R.cyan.h, 1);
    d.line(8, 28, 38, 28, R.steel.h, 1);
    d.sweep(36, 25, 3, -1.5, 1.6, R.steel.h, 1);
    d.line(18, 35, 37, 35, R.cyan.b, 1);
    d.line(126, 24, 156, 24, R.steel.h, 1);
    d.line(130, 34, 154, 34, R.cyan.h, 1);
    d.sweep(152, 31, 3, -1.4, 1.5, R.steel.h, 1);
    d.line(128, 42, 152, 42, R.steel.h, 1);

    // Sloshing liquid drops & wobble arcs
    d.rect(74, 23, 2, 2, R.coral.h);
    d.rect(107, 28, 2, 2, R.gold.h);
    d.rect(125, 30, 2, 2, R.violet.h);
    d.sweep(44, 25, 7, 2.4, 3.6, R.gold.h, 1);
    d.sweep(119, 35, 7, -0.5, 0.7, R.gold.h, 1);

    d.spark(36, 39, 3, R.steel.h, R.cyan.h);
    d.spark(124, 48, 3, R.gold.b, R.steel.h);
    d.spark(84, 13, 2, R.gold.h, R.steel.h);
  },

  // 32: Yazıcı Sıkıştı! — Chaotic open-office desk: distressed blinking pixel printer
  // spitting crumpled white paper sheets, red warning popups, flying paper airplane dossier, sparking plug
  '32': function (d) {
    var R = d.R;
    // Layer 1: Open-office backdrop with ceiling lights & cubicle partition
    d.sky(R.slate.o, R.slate.s, R.slate.b);
    // Fluorescent ceiling light bars
    d.rect(14, 2, 44, 3, R.cyan.h);
    d.glow(36, 5, 18, R.cyan.b, 0.25);
    d.rect(102, 2, 44, 3, R.cyan.h);
    d.glow(124, 5, 18, R.cyan.b, 0.25);

    // Office partition wall & vertical blinds on left
    d.rect(0, 12, 160, 40, R.slate.s);
    d.rect(6, 14, 26, 32, R.slate.o);
    for (var bx = 8; bx < 30; bx += 4) {
      d.rect(bx, 16, 2, 28, R.slate.b);
    }
    // Cubicle divider rail & colorful blank sticky notes
    d.rect(0, 44, 160, 2, R.steel.o);
    d.box(38, 17, 7, 7, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.box(46, 20, 6, 6, R.mint.b, R.mint.h, R.mint.s, R.mint.o);
    d.box(100, 16, 7, 7, R.coral.h, R.steel.h, R.coral.b, R.coral.o);

    // Layer 2: Warm wood office desk surface & power outlet on right
    d.box(0, 50, 160, 22, R.amber.s, R.amber.b, R.amber.o, R.amber.o);
    d.rect(0, 50, 160, 3, R.amber.b);
    d.rect(0, 50, 160, 1, R.gold.h);
    // Office mug on far left
    d.box(10, 44, 9, 9, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    d.ring(20, 48, 2, R.cyan.b, 1);
    d.line(13, 41, 12, 38, R.steel.b, 1);
    d.line(16, 40, 17, 37, R.steel.b, 1);

    // Wall outlet socket on far right + dangling sparking plug
    d.box(142, 34, 10, 12, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    d.rect(145, 37, 1, 3, R.slate.o);
    d.rect(148, 37, 1, 3, R.slate.o);
    d.rect(146, 41, 2, 2, R.slate.o);

    // Power cord running from printer right side and dangling loose near outlet
    d.sweep(115, 52, 12, 0.2, 2.2, R.slate.o, 2);
    d.line(125, 56, 134, 48, R.slate.o, 2);
    d.line(125, 55, 134, 47, R.slate.b, 1);
    // Dangling 2-prong plug body
    d.box(132, 43, 6, 7, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.line(137, 45, 140, 43, R.steel.h, 1);
    d.line(137, 48, 140, 46, R.steel.h, 1);
    // Electric sparks between dangling plug and socket
    d.glow(141, 44, 11, R.gold.b, 0.5);
    d.line(139, 44, 142, 41, R.cyan.h, 1);
    d.line(142, 41, 145, 43, R.gold.h, 1);
    d.spark(141, 45, 3, R.gold.b, R.steel.h);
    d.spark(145, 39, 2, R.cyan.b, R.steel.h);

    // Layer 3: Distressed Pixel Office Printer & Crumpled Paper Jam
    d.shadow(72, 57, 36, 4);

    // Back paper feed stack
    d.box(50, 21, 34, 14, R.steel.s, R.steel.b, R.steel.o, R.steel.o);
    d.poly([[54, 24], [80, 24], [83, 12], [58, 13]], R.steel.h);
    d.line(58, 13, 83, 12, R.steel.o, 1);

    // Crumpled jammed paper exploding upward from top roller
    d.poly([[48, 30], [56, 17], [65, 22], [72, 13], [81, 21], [89, 15], [93, 30]], R.steel.o);
    d.poly([[50, 29], [56, 19], [65, 23], [72, 15], [80, 22], [88, 17], [91, 29]], R.steel.h);
    d.line(56, 19, 60, 28, R.steel.b, 1);
    d.line(72, 15, 70, 28, R.steel.b, 1);
    d.line(80, 22, 84, 29, R.steel.b, 1);

    // Main chunky printer chassis
    d.box(40, 29, 64, 26, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    // Top popped scanner lid tilted awkwardly
    d.poly([[39, 29], [103, 25], [104, 29], [40, 32]], R.steel.o);
    d.poly([[40, 29], [102, 26], [102, 28], [40, 31]], R.steel.h);
    // Recessed dark front paper output cavity
    d.box(48, 38, 44, 12, R.slate.o, R.slate.s, R.slate.o, R.steel.o);
    // Right control panel bezel with frantic blinking crimson error LED
    d.box(94, 34, 8, 16, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    d.glow(98, 38, 12, R.coral.b, 0.55);
    d.disc(98, 38, 2, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    d.rect(96, 43, 4, 2, R.amber.b);
    d.rect(96, 46, 4, 2, R.steel.b);

    // Accordion-crumpled white paper sheet bursting out front slot onto desk
    d.poly([[52, 43], [88, 43], [94, 52], [82, 54], [89, 62], [54, 62], [60, 54], [47, 51]], R.steel.o);
    d.poly([[53, 44], [87, 44], [92, 51], [80, 53], [87, 61], [56, 61], [62, 53], [49, 50]], R.steel.h);
    d.line(54, 48, 86, 48, R.steel.b, 1);
    d.line(62, 53, 80, 53, R.steel.s, 1);
    d.line(59, 57, 83, 57, R.steel.b, 1);
    // Crumpled paper balls on desk
    d.disc(31, 56, 4, R.steel.h, R.steel.o, R.steel.h, R.steel.b);
    d.disc(104, 59, 3, R.steel.h, R.steel.o, R.steel.h, R.steel.b);

    // Floating red warning popup windows (pure geometric alert icons, zero text!)
    // Popup 1 (left)
    d.box(8, 7, 26, 17, R.slate.s, R.steel.b, R.slate.o, R.coral.o);
    d.rect(9, 8, 24, 4, R.coral.b);
    d.rect(30, 9, 2, 2, R.steel.h);
    d.tri(21, 13, 15, 22, 27, 22, R.gold.b);
    d.rect(20, 16, 2, 3, R.coral.o);
    d.rect(20, 20, 2, 1, R.coral.o);

    // Popup 2 (top-right)
    d.box(106, 6, 28, 17, R.slate.s, R.steel.b, R.slate.o, R.coral.o);
    d.rect(107, 7, 26, 4, R.coral.b);
    d.rect(130, 8, 2, 2, R.steel.h);
    d.line(115, 13, 123, 20, R.coral.b, 2);
    d.line(123, 13, 115, 20, R.coral.b, 2);

    // Flying paper airplane dossier banking across right
    d.sweep(108, 30, 16, -2.5, -1.0, R.cyan.h, 1);
    d.poly([[112, 29], [142, 20], [126, 33]], R.steel.o);
    d.poly([[114, 29], [140, 21], [126, 32]], R.steel.h);
    d.poly([[122, 29], [140, 21], [126, 32]], R.gold.b);
    d.line(114, 29, 140, 21, R.gold.h, 1);

    // Layer 4: Shake lines, overheating puffs & alarm sparks
    d.disc(46, 12, 3, R.steel.s, R.slate.o, R.steel.b, R.slate.s);
    d.disc(96, 12, 3, R.steel.s, R.slate.o, R.steel.b, R.slate.s);
    d.sweep(38, 41, 6, 2.3, 3.9, R.coral.h, 1);
    d.sweep(105, 40, 6, -0.7, 0.8, R.coral.h, 1);
    d.spark(98, 32, 3, R.coral.b, R.steel.h);
    d.spark(68, 10, 2, R.gold.h, R.steel.h);
  },

  // 33: Sahte Radar — Submarine sonar bridge screen: circular emerald radar split into 4 quadrants,
  // 1 bright revealed quadrant with golden treasure chest & naval mine, 3 dark fogged quadrants, burning golden flare
  '33': function (d) {
    var R = d.R;
    // Layer 1: Dark submarine bridge steel bulkhead
    d.sky(R.slate.o, R.mint.o, R.slate.o);
    // Riveted steel side bulkhead panels
    d.box(2, 4, 42, 64, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    d.box(116, 4, 42, 64, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    // Corner rivets
    var rivs = [[6, 8], [38, 8], [6, 62], [38, 62], [120, 8], [152, 8], [120, 62], [152, 62]];
    for (var ri = 0; ri < rivs.length; ri++) {
      d.rect(rivs[ri][0], rivs[ri][1], 2, 2, R.steel.s);
    }

    // Left submarine pressure gauge & indicator switches (zero digits/text)
    d.disc(22, 22, 11, R.slate.o, R.steel.s, R.steel.b, R.slate.o);
    d.ring(22, 22, 9, R.mint.s, 1);
    d.sweep(22, 22, 7, -2.5, -0.5, R.mint.b, 1);
    d.sweep(22, 22, 7, -0.4, 0.4, R.coral.b, 1);
    d.line(22, 22, 28, 17, R.gold.b, 1);
    d.disc(22, 22, 2, R.steel.b, R.slate.o, R.steel.h, R.steel.s);
    // Toggle switches & status bars on left panel
    d.box(9, 40, 26, 18, R.slate.o, R.slate.b, R.slate.o, R.steel.o);
    d.rect(12, 43, 5, 3, R.mint.b);
    d.rect(19, 43, 5, 3, R.gold.b);
    d.rect(26, 43, 5, 3, R.coral.b);
    d.rect(12, 49, 20, 2, R.mint.s);
    d.rect(12, 53, 13, 2, R.cyan.b);

    // Layer 2: Central recessed armored circular sonar console
    d.box(44, 2, 72, 68, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.disc(80, 36, 32, R.steel.o, R.slate.o, R.steel.b, R.slate.s);
    d.ring(80, 36, 31, R.steel.s, 2);

    // Layer 3: Giant 4-Quadrant Emerald Sonar Display (cx=80, cy=36, r=28)
    // Base dark fogged sonar disc
    d.disc(80, 36, 28, '#0D262B', R.slate.o, R.mint.o, R.slate.o);

    // Bright revealed top-right quadrant (x >= 80, y <= 36 inside radius 28)
    for (var qy = 9; qy <= 36; qy++) {
      var dy = qy - 36;
      var maxDx = Math.floor(Math.sqrt(Math.max(0, 27 * 27 - dy * dy)));
      if (maxDx > 0) {
        d.rect(80, qy, maxDx, 1, R.mint.s);
      }
    }
    // Brighter emerald Bayer glow clipped inside top-right revealed quadrant
    d.glow(91, 25, 11, R.mint.b, 0.55);

    // Circular-clipped dark fog dither over the 3 unrevealed quadrants
    for (var fy = 9; fy <= 63; fy += 2) {
      var fdy = fy - 36;
      var fMax = Math.floor(Math.sqrt(Math.max(0, 26 * 26 - fdy * fdy)));
      for (var fx = -fMax; fx <= fMax; fx += 2) {
        if (fx >= 0 && fdy <= 0) continue;
        if (((fx + fy) & 2) === 0) {
          d.rect(80 + fx, fy, 1, 1, R.slate.o);
        }
      }
    }
    // Clean circular bezel trim around sonar disc
    d.ring(80, 36, 29, R.steel.o, 2);
    d.ring(80, 36, 30, R.steel.s, 1);
    d.disc(65, 22, 2, R.mint.o, R.slate.o, R.mint.s, R.slate.o);
    d.disc(64, 48, 2, R.mint.o, R.slate.o, R.mint.s, R.slate.o);
    d.disc(94, 50, 2, R.mint.o, R.slate.o, R.mint.s, R.slate.o);

    // Sonar range rings & 4-quadrant crosshairs
    d.ring(80, 36, 10, R.mint.o, 1);
    d.ring(80, 36, 20, R.mint.o, 1);
    d.sweep(80, 36, 10, -1.57, 0, R.mint.h, 1);
    d.sweep(80, 36, 20, -1.57, 0, R.mint.h, 1);
    d.line(53, 36, 107, 36, R.mint.b, 1);
    d.line(80, 9, 80, 63, R.mint.b, 1);
    d.disc(80, 36, 2, R.mint.h, R.mint.o, R.steel.h, R.mint.b);

    // Golden Treasure Chest inside the revealed top-right quadrant (x=88, y=18)
    d.box(85, 17, 11, 8, R.amber.s, R.gold.b, R.amber.o, R.gold.o);
    d.rect(86, 18, 9, 2, R.gold.b);
    d.rect(86, 20, 9, 1, R.gold.o);
    d.rect(89, 19, 3, 3, R.gold.h);
    d.spark(85, 16, 2, R.gold.h, R.steel.h);

    // Spiked Naval Mine inside the revealed top-right quadrant (x=98, y=28)
    d.disc(98, 28, 4, R.slate.b, R.slate.o, R.steel.b, R.slate.s);
    d.line(93, 28, 103, 28, R.steel.s, 1);
    d.line(98, 23, 98, 33, R.steel.s, 1);
    d.line(94, 24, 102, 32, R.steel.s, 1);
    d.line(102, 24, 94, 32, R.steel.s, 1);
    d.disc(98, 28, 1, R.coral.b, R.coral.o, R.coral.h, R.coral.s);

    // Burning Golden Signal Flare mounted on right bridge panel illuminating the scene!
    d.glow(136, 23, 22, R.gold.b, 0.55);
    d.glow(136, 23, 12, R.steel.h, 0.45);
    // Flare tube casing (crimson & steel stripes)
    d.poly([[132, 31], [140, 31], [142, 57], [134, 57]], R.coral.o);
    d.poly([[133, 32], [139, 32], [141, 56], [135, 56]], R.coral.b);
    d.rect(134, 36, 6, 3, R.steel.h);
    d.rect(135, 44, 6, 3, R.gold.b);
    d.box(131, 29, 10, 4, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    // Blazing flare flame & molten golden spark shower
    d.flame(136, 22, 2);
    d.spark(136, 23, 6, R.gold.h, R.steel.h);
    d.spark(125, 16, 2, R.gold.b, R.steel.h);
    d.spark(147, 18, 2, R.amber.b, R.gold.h);
    d.rect(128, 26, 2, 2, R.gold.h);
    d.rect(144, 29, 2, 2, R.amber.b);
    d.rect(123, 31, 1, 2, R.gold.b);

    // Layer 4: Glass sonar specular arc & sweep glow
    d.sweep(80, 36, 24, -2.6, -1.9, R.cyan.h, 1);
    d.line(80, 36, 104, 22, R.mint.h, 1);
  },

  // 34: Dev Meka-Limon — Epic cyber boss arena: towering giant Mecha-Lemon robot
  // slamming cracked arena floor while nimble cyan hunters leap behind its glowing back battery
  '34': function (d) {
    var R = d.R;
    // Layer 1: Epic dark cyber boss arena dome
    d.sky(R.slate.o, R.coral.o, R.slate.s);
    // Background industrial arena pillars & hazard stripes
    d.box(6, 4, 14, 48, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    d.box(140, 4, 14, 48, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    d.rect(8, 12, 10, 2, R.coral.b);
    d.rect(142, 12, 10, 2, R.coral.b);
    // Diagonal spotlight cones from ceiling corners
    d.poly([[20, 0], [34, 0], [74, 52], [54, 52]], '#261D42');
    d.poly([[140, 0], [126, 0], [88, 52], [108, 52]], '#261D42');

    // Layer 2: Cracked cyber arena floor with glowing impact fissures
    d.floor(50, 22, R.slate.o, R.slate.b, R.coral.b);
    // Boss & fist contact shadows
    d.shadow(78, 56, 30, 5);
    d.shadow(45, 57, 15, 4);

    // Radiating glowing lava/energy cracks under slammed left fist
    d.glow(45, 55, 16, R.amber.b, 0.45);
    d.line(45, 56, 20, 62, R.coral.b, 2);
    d.line(45, 56, 22, 61, R.gold.h, 1);
    d.line(45, 56, 34, 69, R.amber.b, 2);
    d.line(45, 56, 66, 66, R.coral.b, 2);
    d.line(45, 56, 64, 65, R.gold.b, 1);
    d.line(45, 56, 16, 53, R.amber.b, 1);

    // Layer 3: Towering Armored Giant Mecha-Lemon Boss
    // Glowing Back Battery Pack behind right shoulder (weak point!)
    d.glow(106, 29, 18, R.cyan.b, 0.55);
    d.box(95, 17, 18, 24, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(98, 20, 12, 18, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    d.rect(100, 22, 8, 3, R.steel.h);
    d.rect(100, 27, 8, 3, R.mint.h);
    d.rect(100, 32, 8, 3, R.cyan.h);
    // Battery top coil
    d.box(100, 14, 8, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    // Heavy hydraulic mecha legs
    d.box(61, 42, 12, 15, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(59, 51, 15, 6, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.box(82, 42, 12, 15, R.steel.s, R.steel.b, R.steel.o, R.slate.o);
    d.box(81, 51, 15, 6, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    // Armored pelvis & heavy mech torso carapace
    d.box(60, 34, 35, 12, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.box(56, 20, 42, 18, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    // Armored pauldrons
    d.box(46, 17, 14, 14, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(48, 22, 10, 3, R.coral.b);
    d.box(92, 18, 12, 13, R.steel.b, R.steel.h, R.steel.s, R.slate.o);

    // Mecha-Lemon Boss Core Head (d.lemon 'mecha'!) + glowing red cyclops visor
    d.lemon(76, 23, 2, 'mecha');
    // Armored crest horn & glowing crimson visor bar across face
    d.tri(76, 7, 71, 13, 81, 13, R.gold.b);
    d.glow(76, 23, 12, R.coral.b, 0.45);
    d.box(66, 21, 20, 5, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.rect(71, 22, 10, 2, R.steel.h);

    // Giant Left Hydraulic Arm slamming down onto arena floor
    d.line(52, 28, 44, 42, R.steel.b, 4);
    d.line(51, 28, 43, 42, R.steel.h, 1);
    d.box(35, 42, 20, 14, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(38, 46, 14, 3, R.steel.s);
    d.rect(37, 52, 4, 3, R.steel.b);
    d.rect(43, 52, 4, 3, R.steel.b);
    d.rect(49, 52, 4, 3, R.steel.b);

    // Right hydraulic power claw
    d.line(98, 29, 106, 40, R.steel.b, 3);
    d.box(102, 38, 12, 10, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    // Nimble Cyan Hunter 1: leaping behind Mecha toward glowing back battery!
    d.sweep(126, 24, 16, -0.4, 1.4, R.cyan.b, 1);
    d.hero(130, 24, 2, R.cyan.b, R.steel.h);
    // Glowing cyan energy blade slash aimed at battery!
    d.sweep(115, 25, 11, 2.2, 4.1, R.cyan.h, 2);
    d.spark(114, 24, 4, R.cyan.b, R.steel.h);

    // Nimble Cyan Hunter 2: dodging slam shockwave on left
    d.hero(20, 46, 1, R.mint.b, R.gold.h);
    d.line(8, 48, 14, 46, R.mint.h, 1);
    d.line(7, 51, 13, 49, R.cyan.b, 1);

    // Layer 4: Flying rock debris, slam sparks & shockwave rings
    d.poly([[28, 46], [32, 44], [33, 48]], R.slate.h);
    d.poly([[58, 47], [62, 45], [61, 50]], R.slate.h);
    d.poly([[34, 36], [37, 34], [38, 38]], R.amber.b);
    d.spark(36, 53, 4, R.gold.b, R.steel.h);
    d.spark(56, 55, 3, R.coral.b, R.gold.h);
    d.spark(106, 19, 3, R.cyan.h, R.steel.h);
  },

  // 35: Borsa Çöküşü — Wall-street cyber finance monitor: green rising candlestick bars
  // climbing to a blazing gold peak before plummeting in a sharp crimson crash arrow with flying coins
  '35': function (d) {
    var R = d.R;
    // Layer 1: High-tech cyber trading wall monitor with subtle chart grid
    d.sky(R.slate.o, '#141B38', R.slate.o);
    // Outer steel monitor bezel
    d.rect(0, 0, 160, 4, R.slate.b);
    d.rect(0, 68, 160, 4, R.slate.b);
    d.rect(0, 0, 4, 72, R.slate.b);
    d.rect(156, 0, 4, 72, R.slate.b);
    // Top & bottom geometric ticker color bars (ZERO text/digits!)
    for (var tx = 8; tx < 152; tx += 12) {
      d.rect(tx, 1, 7, 2, tx < 96 ? R.mint.b : R.coral.b);
      d.rect(tx, 69, 6, 2, tx < 96 ? R.cyan.s : R.amber.b);
    }

    // Crisp finance chart grid lines
    for (var gy = 14; gy <= 60; gy += 11) {
      d.rect(5, gy, 150, 1, '#1E254A');
    }
    for (var gx = 18; gx <= 146; gx += 16) {
      d.rect(gx, 5, 1, 62, '#1E254A');
    }

    // Layer 2: Soft Bayer under-glow (mint climb left, crimson crash right)
    d.glow(54, 48, 30, R.mint.s, 0.3);
    d.glow(94, 15, 22, R.gold.b, 0.6);
    d.glow(136, 54, 24, R.coral.b, 0.45);

    // Layer 3: Rising Green Pixel Candlestick Bars climbing to gold peak
    var candles = [
      { x: 12, top: 53, h: 10, up: true },
      { x: 23, top: 47, h: 12, up: true },
      { x: 34, top: 50, h: 8,  up: false },
      { x: 45, top: 40, h: 14, up: true },
      { x: 56, top: 34, h: 13, up: true },
      { x: 67, top: 36, h: 9,  up: false },
      { x: 78, top: 24, h: 16, up: true },
      { x: 89, top: 15, h: 17, up: true }
    ];
    for (var ci = 0; ci < candles.length; ci++) {
      var c = candles[ci];
      var rm = c.up ? R.mint : R.coral;
      // High/low wick
      d.line(c.x + 3, c.top - 4, c.x + 3, c.top + c.h + 4, rm.h, 1);
      // Shaded 3D candle body
      d.box(c.x, c.top, 7, c.h, rm.b, rm.h, rm.s, rm.o);
    }

    // Blazing Gold Peak Crown & Starburst at apex (x=93, y=14)
    d.disc(93, 15, 6, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.spark(93, 15, 7, R.gold.h, R.steel.h);
    d.crown(93, 9, 1);

    // Falling crimson crash candlesticks on right
    d.line(106, 20, 106, 40, R.coral.h, 1);
    d.box(103, 24, 7, 12, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.line(118, 32, 118, 54, R.coral.h, 1);
    d.box(115, 36, 7, 14, R.coral.b, R.coral.h, R.coral.s, R.coral.o);

    // Dramatic Sharp Jagged Crimson Crash Arrow plummeting from gold peak to bottom-right!
    d.line(96, 17, 110, 35, R.coral.o, 5);
    d.line(110, 35, 116, 30, R.coral.o, 5);
    d.line(116, 30, 138, 56, R.coral.o, 5);

    d.line(96, 17, 110, 35, R.coral.b, 3);
    d.line(110, 35, 116, 30, R.coral.b, 3);
    d.line(116, 30, 138, 56, R.coral.b, 3);

    d.line(96, 16, 110, 34, R.coral.h, 1);
    d.line(116, 29, 138, 55, R.coral.h, 1);

    // Huge razor-sharp crimson crash arrowhead smashing bottom-right
    d.poly([[145, 63], [143, 45], [126, 59]], R.coral.o);
    d.poly([[143, 61], [141, 47], [129, 58]], R.coral.b);
    d.poly([[141, 59], [140, 49], [134, 55]], R.coral.h);

    // Flying Golden Pixel Coins scattering from the peak & tumbling down!
    var coins = [
      [75, 12, 4], [112, 14, 4], [128, 19, 3], [144, 27, 4],
      [130, 36, 3], [104, 49, 4], [121, 58, 3]
    ];
    for (var ki = 0; ki < coins.length; ki++) {
      var co = coins[ki];
      d.disc(co[0], co[1], co[2], R.gold.b, R.gold.o, R.gold.h, R.gold.s);
      d.rect(co[0] - 1, co[1] - 1, 2, 2, R.gold.h);
    }

    // Layer 4: Motion arcs, crash impact fragments & sparkles
    d.sweep(104, 18, 14, -1.2, -0.1, R.gold.h, 1);
    d.sweep(132, 34, 12, -0.5, 0.8, R.coral.h, 1);
    d.spark(144, 62, 5, R.coral.h, R.steel.h);
    d.spark(112, 14, 2, R.gold.h, R.steel.h);
    d.spark(26, 44, 2, R.mint.h, R.steel.h);
    d.rect(147, 54, 2, 2, R.gold.b);
    d.rect(133, 63, 2, 2, R.coral.h);
  },

  // 36: Damga Duvarı — Gritty illuminated street brick wall splattered with vibrant
  // graffiti stickers (gold star, cyan bolt, violet crown) & glowing oversized pixel stamp
  '36': function (d) {
    var R = d.R;
    // Layer 1: Gritty street brick wall & wet twilight asphalt curb
    d.bricks(0, 0, 160, 61, '#3D273B', '#1B1328', '#563952');
    // Subtle dark vignette bricks at outer edges
    d.dither(0, 0, 22, 61, R.slate.o, '#3D273B');
    d.dither(138, 0, 22, 61, '#3D273B', R.slate.o);

    // Overhead streetlamp fixture casting warm cone glow onto wall
    d.glow(80, 10, 48, R.amber.b, 0.25);
    d.box(68, 0, 24, 5, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.rect(72, 4, 16, 2, R.gold.h);

    // Wet street curb at bottom with neon puddle reflections
    d.rect(0, 60, 160, 2, R.steel.s);
    d.rect(0, 62, 160, 10, R.slate.o);
    d.rect(20, 65, 28, 2, R.gold.s);
    d.rect(74, 66, 36, 2, R.mint.s);
    d.rect(122, 65, 24, 2, R.violet.s);

    // Layer 2: Spray cans on curb + paint drips on bare bricks
    d.box(8, 52, 6, 9, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    d.rect(10, 50, 2, 2, R.steel.h);
    d.box(16, 54, 6, 7, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.rect(18, 52, 2, 2, R.steel.h);

    // Paint drip streaks down bricks
    d.line(28, 33, 28, 41, R.gold.b, 1);
    d.line(52, 52, 52, 58, R.cyan.b, 1);
    d.line(132, 31, 132, 39, R.violet.b, 1);

    // Layer 3: Vibrant Pixel Graffiti Stickers
    // 1) Gold Star Sticker (upper-left cx=28, cy=22)
    d.disc(28, 22, 12, R.steel.h, R.slate.o, R.steel.h, R.steel.b);
    d.disc(28, 22, 10, R.slate.s, R.gold.o, R.slate.b, R.slate.o);
    d.poly([
      [28, 13], [31, 19], [37, 19], [32, 23], [34, 29],
      [28, 25], [22, 29], [24, 23], [19, 19], [25, 19]
    ], R.gold.o);
    d.poly([
      [28, 14], [30, 19], [35, 20], [31, 23], [33, 28],
      [28, 24], [23, 28], [25, 23], [21, 20], [26, 19]
    ], R.gold.b);
    d.rect(27, 17, 2, 4, R.gold.h);

    // 2) Cyan Lightning Bolt Sticker (lower-left cx=48, cy=45)
    d.box(37, 35, 22, 20, R.steel.h, R.steel.h, R.steel.b, R.slate.o);
    d.box(39, 37, 18, 16, R.cyan.o, R.slate.b, R.slate.o, R.slate.o);
    d.poly([[51, 38], [43, 46], [48, 46], [44, 52], [54, 44], [49, 44]], R.cyan.b);
    d.line(50, 39, 45, 45, R.cyan.h, 1);

    // 3) Violet Crown Sticker (upper-right cx=132, cy=22)
    d.disc(132, 22, 12, R.steel.h, R.slate.o, R.steel.h, R.steel.b);
    d.disc(132, 22, 10, R.violet.o, R.slate.o, R.violet.s, R.slate.o);
    d.poly([
      [124, 27], [124, 18], [128, 22], [132, 16],
      [136, 22], [140, 18], [140, 27]
    ], R.violet.b);
    d.line(125, 26, 139, 26, R.violet.h, 1);
    d.rect(131, 18, 2, 2, R.gold.h);
    d.rect(126, 22, 2, 2, R.cyan.h);
    d.rect(136, 22, 2, 2, R.coral.h);

    // Fresh Glowing Neon Paint Stamp Mark pressed onto bare bricks at center (x=88, y=42)
    d.glow(89, 43, 22, R.mint.b, 0.55);
    d.disc(89, 43, 13, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.gem(89, 43, 7, R.coral);

    // Glowing Oversized Pixel Stamp angled dynamically pressing fresh paint onto wall!
    // Rubber stamp pad base
    d.poly([[74, 34], [104, 34], [107, 42], [71, 42]], R.coral.o);
    d.poly([[75, 35], [103, 35], [105, 41], [73, 41]], R.coral.b);
    d.line(75, 36, 102, 36, R.coral.h, 1);
    // Glowing neon wet paint rim along bottom of stamp
    d.rect(72, 41, 34, 2, R.mint.h);
    // Steel mount plate
    d.box(79, 28, 20, 7, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    // Chunky wooden/amber ergonomic stamp grip handle rising up-right
    d.poly([[85, 28], [94, 28], [98, 15], [86, 15]], R.amber.o);
    d.poly([[86, 27], [93, 27], [96, 16], [87, 16]], R.amber.b);
    d.line(88, 17, 87, 26, R.gold.h, 1);
    d.disc(92, 14, 7, R.amber.b, R.amber.o, R.gold.h, R.amber.s);

    // Layer 4: Neon paint splatters, shockwave arcs & sparkles
    var splats = [
      [66, 39, R.mint.b], [63, 47, R.mint.h], [112, 38, R.mint.b],
      [115, 46, R.coral.b], [108, 53, R.mint.h], [70, 52, R.coral.h],
      [96, 56, R.mint.b], [82, 57, R.gold.b]
    ];
    for (var si = 0; si < splats.length; si++) {
      d.disc(splats[si][0], splats[si][1], 2, splats[si][2]);
    }
    d.sweep(89, 43, 18, 2.5, 3.6, R.mint.h, 1);
    d.sweep(89, 43, 18, -0.5, 0.6, R.mint.h, 1);
    d.spark(70, 42, 3, R.mint.h, R.steel.h);
    d.spark(109, 42, 3, R.coral.h, R.steel.h);
    d.spark(28, 12, 2, R.gold.h, R.steel.h);
    d.spark(132, 11, 2, R.violet.h, R.steel.h);
  },

  // 37: Çengel Yarışı — Sunset canyon chasm with layered mesa cliffs, glowing ceiling grapple rings,
  // pixel runner swinging on taut cyan tether past floating gold coins toward swirling violet portal
  '37': function (d) {
    var R = d.R;
    // Layer 1: Dramatic sunset canyon sky & layered mesa silhouettes
    d.sky(R.violet.o, R.coral.s, R.amber.b);
    d.stars(37, 10, 20, R.gold.h, R.violet.h);
    // Low blazing sunset sun in chasm gap
    d.glow(82, 56, 28, R.gold.b, 0.55);
    d.disc(82, 56, 10, R.gold.h, R.amber.b, R.steel.h, R.gold.b);
    // Distant layered canyon ridges
    d.mountains(37, 66, R.violet.o, R.amber.o, R.amber.b);

    // Layer 2: Steep left & right mesa cliff walls & ceiling rock arch
    // Left canyon cliff wall
    d.poly([[0, 0], [32, 0], [22, 12], [20, 46], [28, 72], [0, 72]], R.amber.o);
    d.poly([[0, 14], [18, 14], [16, 46], [22, 72], [0, 72]], R.amber.s);
    d.line(20, 14, 18, 46, R.amber.b, 2);
    d.line(18, 46, 24, 71, R.amber.b, 2);
    // Horizontal mesa strata lines
    d.rect(0, 26, 17, 2, R.coral.o);
    d.rect(0, 42, 16, 2, R.coral.o);

    // Right canyon mesa ledge holding the violet portal
    d.poly([[128, 44], [160, 44], [160, 72], [122, 72]], R.amber.o);
    d.poly([[130, 46], [160, 46], [160, 72], [125, 72]], R.amber.s);
    d.rect(128, 44, 32, 3, R.amber.b);
    d.rect(128, 44, 32, 1, R.gold.h);

    // Rocky ceiling overhang spanning top
    d.poly([[0, 0], [160, 0], [160, 10], [130, 7], [80, 5], [30, 8], [0, 14]], R.slate.o);
    d.poly([[0, 0], [160, 0], [160, 6], [126, 4], [78, 3], [28, 5], [0, 9]], R.violet.o);

    // 3 Glowing Ceiling Grapple Rings
    var rings = [[34, 11], [76, 9], [114, 11]];
    for (var gi = 0; gi < rings.length; gi++) {
      var rx = rings[gi][0];
      var ry = rings[gi][1];
      d.rect(rx - 2, 3, 5, 5, R.steel.s);
      d.glow(rx, ry, 8, R.cyan.b, gi === 1 ? 0.55 : 0.3);
      d.ring(rx, ry, 4, gi === 1 ? R.cyan.h : R.cyan.b, 2);
      d.ring(rx, ry, 2, R.slate.o, 1);
    }

    // Layer 3: Swirling Violet Portal on right cliff ledge (cx=142, cy=28)
    d.shadow(142, 45, 11, 2);
    d.glow(142, 28, 22, R.violet.b, 0.55);
    d.oval(142, 28, 11, 16, R.violet.o);
    d.oval(142, 28, 9, 14, R.violet.s);
    d.oval(142, 28, 7, 11, R.violet.b);
    d.oval(142, 28, 4, 7, R.violet.h);
    d.oval(142, 28, 2, 4, R.steel.h);
    // Swirling portal spiral arcs
    d.sweep(142, 28, 10, -2.2, -0.4, R.violet.h, 1);
    d.sweep(142, 28, 10, 0.8, 2.5, R.cyan.h, 1);

    // Taut Cyan Energy Tether from center ring (76, 12) to runner's hand (58, 37)
    d.line(76, 12, 58, 37, R.cyan.s, 3);
    d.line(76, 12, 58, 37, R.cyan.b, 2);
    d.line(76, 12, 58, 37, R.steel.h, 1);
    d.spark(76, 11, 4, R.cyan.h, R.steel.h);

    // Dynamic Swinging Pixel Runner (cx=52, cy=42) leaning forward in swing momentum!
    // Flowing coral-gold scarf streaming backward along swing curve
    d.poly([[47, 42], [32, 36], [36, 43], [46, 45]], R.coral.b);
    d.line(46, 42, 33, 37, R.coral.h, 1);
    // Outstretched grappling arm
    d.line(52, 41, 58, 37, R.cyan.b, 2);
    d.rect(57, 36, 3, 3, R.steel.h);
    // Runner torso & legs angled forward
    d.poly([[47, 40], [55, 39], [57, 48], [48, 48]], R.slate.o);
    d.poly([[48, 41], [54, 40], [56, 47], [49, 47]], R.cyan.b);
    // Forward-kicking boots
    d.line(54, 47, 60, 50, R.slate.o, 3);
    d.line(54, 47, 60, 50, R.gold.b, 2);
    d.line(50, 48, 54, 53, R.slate.o, 3);
    d.line(50, 48, 54, 53, R.gold.s, 2);
    // Helmet & glowing gold visor
    d.disc(51, 37, 4, R.steel.h, R.slate.o, R.steel.h, R.steel.b);
    d.rect(51, 36, 4, 2, R.gold.b);
    d.rect(53, 36, 2, 1, R.steel.h);

    // Arc of Floating Gold Coins guiding toward the portal
    var coins = [[73, 47], [88, 43], [103, 37], [118, 31]];
    for (var ci = 0; ci < coins.length; ci++) {
      var cx = coins[ci][0];
      var cy = coins[ci][1];
      d.glow(cx, cy, 7, R.gold.b, 0.35);
      d.disc(cx, cy, 4, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
      d.rect(cx - 1, cy - 2, 2, 4, R.gold.h);
    }

    // Layer 4: Curved pendulum swing trail, sunset wind streaks & portal embers
    d.sweep(76, 12, 39, 1.85, 2.55, R.cyan.h, 1);
    d.sweep(76, 12, 43, 1.95, 2.45, R.cyan.b, 1);
    d.spark(88, 43, 3, R.gold.h, R.steel.h);
    d.spark(118, 31, 3, R.gold.h, R.steel.h);
    d.spark(131, 21, 2, R.violet.h, R.steel.h);
    d.spark(129, 36, 2, R.cyan.h, R.steel.h);
  },

  // 38: Şefin Siparişi! — Warm pixel burger diner counter: sizzling iron skillet flipping patty,
  // tall stacked pixel burger, red ketchup bottle squirting sauce, gleaming brass service bell
  '38': function (d) {
    var R = d.R;
    // Layer 1: Warm retro burger diner interior & tiled backsplash
    d.sky(R.coral.o, R.amber.o, R.slate.s);
    d.bricks(0, 12, 160, 38, '#3B2840', '#241830', '#543C5C');

    // Hanging warm diner pendant lamps casting cozy golden light
    d.line(38, 0, 38, 7, R.steel.s, 1);
    d.glow(38, 12, 22, R.gold.b, 0.38);
    d.poly([[30, 11], [46, 11], [42, 6], [34, 6]], R.coral.b);
    d.rect(34, 11, 8, 2, R.gold.h);

    d.line(122, 0, 122, 7, R.steel.s, 1);
    d.glow(122, 12, 22, R.gold.b, 0.38);
    d.poly([[114, 11], [130, 11], [126, 6], [118, 6]], R.coral.b);
    d.rect(118, 11, 8, 2, R.gold.h);

    // Layer 2: Chrome-trimmed retro checkerboard diner counter
    d.rect(0, 48, 160, 5, R.steel.b);
    d.rect(0, 48, 160, 1, R.steel.h);
    d.rect(0, 52, 160, 1, R.steel.o);
    d.checkerFloor(53, 19, R.coral.s, R.slate.s, 10);
    d.rect(0, 53, 160, 1, R.coral.o);

    // Layer 3A (Left): Sizzling Cast-Iron Skillet flipping a juicy patty
    // Subtle stove burner glow under skillet
    d.glow(37, 48, 14, R.amber.b, 0.45);
    d.shadow(37, 50, 18, 2);
    // Cast-iron skillet pan & handle
    d.line(7, 40, 22, 45, R.slate.o, 4);
    d.line(8, 40, 22, 45, R.steel.s, 2);
    d.poly([[20, 43], [54, 43], [51, 49], [23, 49]], R.slate.o);
    d.poly([[22, 44], [52, 44], [50, 48], [24, 48]], R.slate.b);
    d.line(21, 43, 53, 43, R.steel.b, 1);
    // Sizzling flame licks beneath pan
    d.flame(29, 47, 1);
    d.flame(44, 47, 1);

    // Juicy sizzling burger patty soaring mid-flip above skillet!
    d.sweep(37, 34, 12, 2.2, 3.6, R.gold.h, 1);
    d.sweep(39, 34, 12, -0.5, 0.8, R.amber.b, 1);
    d.poly([[26, 26], [47, 22], [49, 28], [28, 32]], R.amber.o);
    d.poly([[27, 26], [46, 23], [48, 27], [29, 30]], R.amber.s);
    d.line(28, 26, 45, 23, R.amber.b, 1);
    // Sear grill stripes on patty
    d.line(32, 25, 34, 29, R.amber.o, 1);
    d.line(38, 24, 40, 28, R.amber.o, 1);
    d.line(43, 23, 45, 27, R.amber.o, 1);
    // Rising steam curls & grease sizzle sparks
    d.line(30, 19, 28, 15, R.steel.h, 1);
    d.line(42, 18, 44, 14, R.steel.h, 1);
    d.spark(24, 34, 2, R.gold.h, R.steel.h);
    d.spark(50, 33, 2, R.amber.b, R.gold.h);

    // Layer 3B (Center): Tall Stacked Pixel Burger on ceramic plate!
    d.shadow(82, 51, 22, 3);
    // Ceramic serving plate
    d.oval(82, 49, 20, 3, R.steel.o);
    d.oval(82, 48, 19, 2, R.steel.h);
    // Bottom toasted bun
    d.box(67, 43, 30, 5, R.amber.b, R.gold.b, R.amber.s, R.amber.o);
    // Lower juicy beef patty
    d.box(65, 38, 34, 6, R.amber.s, R.amber.b, R.amber.o, R.amber.o);
    // Melted cheddar cheese slice with corner drip!
    d.rect(65, 36, 34, 3, R.gold.b);
    d.rect(66, 36, 32, 1, R.gold.h);
    d.tri(74, 38, 84, 38, 79, 43, R.gold.b);
    // Crisp wavy emerald lettuce
    for (var lx = 65; lx <= 95; lx += 5) {
      d.disc(lx + 2, 34, 3, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    }
    // Ruby tomato slices
    d.box(67, 30, 30, 4, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    // Upper juicy beef patty + cheese
    d.box(66, 25, 32, 6, R.amber.s, R.amber.b, R.amber.o, R.amber.o);
    d.rect(66, 24, 32, 2, R.gold.b);
    d.tri(86, 25, 94, 25, 90, 30, R.gold.h);
    // Plump domed sesame seed top bun!
    d.oval(82, 21, 15, 7, R.amber.o);
    d.oval(82, 21, 14, 6, R.amber.b);
    d.oval(80, 19, 11, 3, R.gold.b);
    d.rect(67, 22, 30, 3, R.amber.b);
    d.rect(67, 24, 30, 1, R.amber.o);
    // Cream pixel sesame seeds
    var seeds = [[74, 18], [80, 17], [86, 18], [90, 20], [77, 20], [83, 20]];
    for (var si = 0; si < seeds.length; si++) {
      d.rect(seeds[si][0], seeds[si][1], 2, 1, R.steel.h);
    }

    // Layer 3C (Right-Mid): Red Ketchup Bottle Squirting Sauce onto Burger!
    // Squirting crimson ketchup ribbon arc
    d.sweep(104, 24, 10, -2.5, -0.7, R.coral.o, 4);
    d.sweep(104, 24, 10, -2.5, -0.7, R.coral.b, 2);
    d.sweep(104, 23, 10, -2.3, -0.9, R.coral.h, 1);
    d.disc(95, 21, 2, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    // Angled red squeeze ketchup bottle
    d.poly([[112, 22], [122, 18], [130, 38], [118, 43]], R.coral.o);
    d.poly([[113, 23], [121, 19], [128, 37], [119, 41]], R.coral.b);
    d.line(115, 24, 121, 38, R.coral.h, 2);
    // Pointed squeeze cap & nozzle
    d.poly([[112, 22], [119, 19], [111, 15]], R.coral.o);
    d.poly([[113, 21], [118, 19], [112, 16]], R.coral.h);
    // Blank cream label band on bottle
    d.poly([[116, 28], [124, 25], [126, 31], [118, 34]], R.steel.h);

    // Layer 3D (Far-Right): Gleaming Brass Service Bell ringing!
    d.shadow(144, 50, 11, 2);
    d.rect(134, 47, 20, 3, R.slate.o);
    d.rect(135, 47, 18, 2, R.slate.b);
    d.oval(144, 45, 9, 6, R.gold.o);
    d.oval(144, 45, 8, 5, R.gold.b);
    d.rect(136, 45, 16, 2, R.gold.s);
    d.sweep(143, 44, 5, -2.6, -1.4, R.gold.h, 2);
    // Top bell plunger button
    d.rect(142, 37, 4, 2, R.steel.h);
    d.rect(143, 39, 2, 1, R.gold.o);
    // Ringing chime soundwave arcs & sparkle
    d.sweep(144, 38, 7, -2.5, -1.9, R.gold.h, 1);
    d.sweep(144, 38, 7, -1.2, -0.6, R.gold.h, 1);
    d.sweep(144, 38, 11, -2.4, -1.9, R.amber.b, 1);
    d.sweep(144, 38, 11, -1.2, -0.7, R.amber.b, 1);
    d.spark(144, 32, 3, R.gold.h, R.steel.h);

    // Layer 4: Final highlights & appetite sparkles
    d.spark(70, 16, 2, R.gold.h, R.steel.h);
    d.spark(106, 14, 2, R.coral.h, R.steel.h);
  },

  // 39: Kimlik Kontrolü — Cyberpunk border checkpoint booth glass window: open blue-gold
  // glowing digital passport booklet with pixel portrait & emblems under cyan scanner beam beside crimson/green stamp
  '39': function (d) {
    var R = d.R;
    // Layer 1: Cyberpunk border checkpoint view through booth glass window
    d.sky(R.slate.o, R.cyan.o, R.slate.s);
    d.city(39, 44, R.slate.o, R.slate.s, R.cyan.b, R.coral.b);

    // Checkpoint barrier gate stripe visible outside window on left
    d.line(4, 38, 44, 30, R.coral.b, 3);
    d.line(12, 36, 17, 35, R.steel.h, 3);
    d.line(26, 33, 31, 32, R.steel.h, 3);

    // Armored booth window frame pillars & faint diagonal glass glints
    d.box(0, 0, 8, 48, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.box(152, 0, 8, 48, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.rect(0, 0, 160, 4, R.slate.b);
    d.line(16, 6, 8, 18, R.cyan.s, 1);
    d.line(146, 8, 136, 22, R.cyan.s, 1);

    // Layer 2: Steel checkpoint inspection desk & overhead cyan laser scanner
    d.box(0, 44, 160, 28, R.slate.s, R.steel.s, R.slate.o, R.slate.o);
    d.rect(0, 44, 160, 2, R.steel.b);
    // Glowing recessed scanner pad under passport
    d.box(18, 47, 92, 20, R.cyan.o, R.cyan.b, R.slate.o, R.slate.o);
    d.glow(64, 48, 36, R.cyan.b, 0.32);

    // Overhead scanner emitter head + widening Bayer cyan laser cone
    d.box(52, 2, 24, 9, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.rect(56, 9, 16, 2, R.cyan.h);
    d.glow(64, 16, 18, R.cyan.b, 0.45);
    // Translucent widening cyan scan beam cone down onto passport
    for (var sy = 11; sy <= 23; sy += 2) {
      var spread = Math.round((sy - 11) * 1.4);
      d.rect(56 - spread, sy, 16 + spread * 2, 1, R.cyan.s);
    }
    d.line(56, 11, 24, 41, R.cyan.b, 1);
    d.line(72, 11, 104, 41, R.cyan.b, 1);

    // Layer 3A: Open Blue-Gold Glowing Digital Passport Booklet (x=22..106, y=22..63)
    d.shadow(64, 63, 44, 3);
    // Blue-gold hardcover border
    d.box(22, 22, 84, 40, R.cyan.o, R.gold.b, R.slate.o, R.gold.o);
    d.rect(23, 23, 82, 38, R.cyan.s);
    // Gold filigree corner brackets
    d.rect(23, 23, 5, 2, R.gold.h);
    d.rect(23, 23, 2, 5, R.gold.h);
    d.rect(100, 23, 5, 2, R.gold.h);
    d.rect(103, 23, 2, 5, R.gold.h);
    d.rect(23, 59, 5, 2, R.gold.h);
    d.rect(100, 59, 5, 2, R.gold.h);

    // Left & right digital glowing passport pages
    d.box(26, 25, 37, 34, R.steel.b, R.steel.h, R.cyan.s, R.cyan.o);
    d.box(65, 25, 37, 34, R.steel.b, R.steel.h, R.cyan.s, R.cyan.o);
    // Center booklet spine crease
    d.rect(63, 23, 2, 38, R.slate.o);

    // Left Page: Pixel ID Portrait Box + geometric bar stripes (ZERO text!)
    d.box(29, 28, 19, 21, R.slate.s, R.cyan.b, R.slate.o, R.cyan.o);
    // Pixel portrait silhouette inside ID photo
    d.disc(38, 35, 4, R.amber.h, R.slate.o, R.steel.h, R.amber.b);
    d.rect(35, 34, 7, 2, R.cyan.b);
    d.rect(36, 34, 5, 1, R.steel.h);
    d.poly([[32, 47], [44, 47], [43, 41], [33, 41]], R.violet.b);
    d.rect(34, 41, 8, 2, R.violet.h);
    // Purely horizontal graphic bars beside portrait
    d.rect(50, 30, 10, 2, R.cyan.o);
    d.rect(50, 34, 8, 2, R.steel.s);
    d.rect(50, 38, 10, 2, R.steel.s);
    d.rect(50, 42, 6, 2, R.gold.s);
    // Gold holographic passport seal emblem at bottom of left page
    d.disc(35, 53, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.rect(42, 52, 18, 2, R.cyan.o);
    d.rect(42, 55, 14, 1, R.steel.s);

    // Right Page: Glowing Cyber Security Emblem + biometric wave bars + stamp marks
    d.gem(83, 35, 6, R.gold);
    d.ring(83, 35, 8, R.cyan.s, 1);
    // Biometric pulse bar chart (zero digits)
    var bars = [3, 6, 4, 8, 5, 7, 3, 6];
    for (var bi = 0; bi < bars.length; bi++) {
      d.rect(70 + bi * 3, 55 - bars[bi], 2, bars[bi], bi % 2 === 0 ? R.cyan.s : R.mint.s);
    }

    // Active Bright Cyan Laser Scanline sweeping straight across open passport!
    d.rect(22, 40, 84, 3, R.cyan.b);
    d.rect(22, 41, 84, 1, R.steel.h);
    d.spark(38, 41, 3, R.cyan.h, R.steel.h);
    d.spark(83, 41, 4, R.cyan.h, R.steel.h);

    // Layer 3B (Right): Bold Crimson & Mint Checkpoint Stamps!
    // Ink pad / dual verdict badges on desk
    d.shadow(134, 60, 18, 3);
    // Glowing Mint-Green APPROVED Seal Disc (upper-right)
    d.glow(134, 24, 14, R.mint.b, 0.45);
    d.disc(134, 24, 10, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.ring(134, 24, 8, R.mint.o, 1);
    // Bold crisp pixel checkmark inside green seal
    d.line(129, 24, 133, 28, R.steel.h, 2);
    d.line(133, 28, 139, 20, R.steel.h, 2);

    // Chunky Crimson Stamp Tool pressing a bold crimson X badge on the desk!
    d.glow(134, 54, 14, R.coral.b, 0.4);
    d.oval(134, 56, 14, 5, R.coral.o);
    d.oval(134, 56, 12, 4, R.coral.b);
    d.line(129, 54, 139, 58, R.steel.h, 2);
    d.line(139, 54, 129, 58, R.steel.h, 2);
    // Heavy stamp block & ergonomic grip hovering right above crimson seal
    d.box(122, 45, 24, 6, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.box(128, 37, 12, 9, R.steel.b, R.steel.h, R.steel.s, R.steel.o);
    d.disc(134, 36, 5, R.slate.b, R.slate.o, R.steel.b, R.slate.s);

    // Layer 4: Holographic glints & scan sparks
    d.spark(64, 11, 3, R.cyan.h, R.steel.h);
    d.spark(124, 16, 2, R.mint.h, R.steel.h);
    d.spark(146, 50, 2, R.coral.h, R.steel.h);
  },

  // 40: Kale Kuşatması — Epic night medieval-cyber siege: tall pixel stone castle on right
  // with crenellated battlements & glowing cyan core protected by floating energy shields
  // while a wooden catapult on left launches a blazing plasma boulder!
  '40': function (d) {
    var R = d.R;
    // Layer 1: Epic moonlit medieval-cyber night sky & distant mountains
    d.sky(R.slate.o, R.violet.o, R.cyan.o);
    d.stars(40, 26, 36, R.steel.b, R.gold.h);
    // Glowing full moon in upper sky
    d.glow(44, 14, 18, R.steel.b, 0.35);
    d.disc(44, 14, 6, R.steel.h, R.steel.s, R.steel.h, R.steel.b);
    d.rect(42, 12, 2, 2, R.steel.b);
    d.rect(46, 15, 2, 1, R.steel.b);
    // Distant mountain silhouettes
    d.mountains(40, 56, R.slate.o, R.slate.s, R.violet.s);

    // Layer 2: Rugged dark battlefield hills at bottom
    d.poly([[0, 54], [48, 52], [92, 57], [160, 53], [160, 72], [0, 72]], R.slate.o);
    d.dither(0, 56, 160, 16, R.slate.s, R.slate.o);
    d.line(0, 54, 48, 52, R.slate.h, 1);
    d.line(48, 52, 92, 57, R.slate.b, 1);
    d.line(92, 57, 160, 53, R.cyan.s, 1);

    // Layer 3A (Right): Tall Medieval-Cyber Pixel Stone Castle (x=106..158)
    // Back taller keep tower
    d.bricks(134, 12, 24, 44, R.slate.b, R.slate.o, R.steel.s);
    d.rect(133, 12, 1, 44, R.slate.o);
    // Crenellated tower battlements
    d.box(132, 8, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    d.box(142, 8, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    d.box(152, 8, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    // Fluttering cyber-violet castle pennant flag
    d.line(145, 1, 145, 9, R.steel.h, 1);
    d.poly([[146, 2], [157, 4], [146, 7]], R.coral.b);
    d.line(146, 2, 155, 4, R.coral.h, 1);

    // Front main bastion stone wall
    d.bricks(106, 24, 34, 34, R.slate.b, R.slate.o, R.steel.s);
    d.rect(105, 24, 1, 34, R.slate.o);
    // Crenellated wall battlements
    d.box(105, 20, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    d.box(114, 20, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    d.box(123, 20, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    d.box(132, 20, 6, 6, R.slate.b, R.steel.b, R.slate.o, R.slate.o);
    // Glowing battlements torches
    d.flame(112, 18, 1);
    d.flame(130, 18, 1);

    // Glowing Cyan Cyber Core inside central castle archway!
    d.glow(124, 42, 18, R.cyan.b, 0.55);
    d.box(115, 32, 18, 24, R.slate.o, R.cyan.s, R.slate.o, R.steel.s);
    d.gem(124, 43, 7, R.cyan);
    // Cyber energy conduit lines running through castle stone
    d.line(124, 32, 124, 26, R.cyan.b, 1);
    d.line(133, 42, 146, 42, R.cyan.b, 1);
    d.rect(144, 22, 4, 7, R.cyan.b);
    d.rect(145, 23, 2, 5, R.cyan.h);

    // Floating Cyan Energy Shields protecting the castle!
    d.glow(98, 36, 16, R.cyan.b, 0.42);
    // Upper floating hex shield plate
    d.poly([[96, 17], [102, 21], [102, 33], [96, 37], [92, 33], [92, 21]], R.cyan.s);
    d.sweep(108, 27, 15, 2.35, 3.85, R.cyan.b, 2);
    d.sweep(108, 27, 15, 2.5, 3.7, R.steel.h, 1);
    // Lower floating hex shield plate
    d.poly([[97, 38], [103, 42], [103, 52], [97, 56], [93, 52], [93, 42]], R.cyan.s);
    d.sweep(109, 47, 14, 2.45, 3.8, R.cyan.b, 2);
    d.sweep(109, 47, 14, 2.6, 3.65, R.steel.h, 1);

    // Layer 3B (Left): Wooden Medieval Catapult launching boulder!
    d.shadow(30, 59, 22, 3);
    // Heavy wooden base beam & angled upright support struts
    d.box(11, 51, 38, 6, R.amber.s, R.amber.b, R.amber.o, R.amber.o);
    d.line(22, 52, 32, 37, R.amber.o, 5);
    d.line(22, 52, 32, 37, R.amber.s, 3);
    d.line(21, 51, 31, 36, R.amber.b, 1);
    d.line(38, 52, 32, 37, R.amber.o, 5);
    d.line(38, 52, 32, 37, R.amber.s, 3);
    // Crossbar stop
    d.box(28, 36, 9, 4, R.amber.b, R.gold.b, R.amber.s, R.amber.o);
    // Wooden throwing arm snapped forward mid-launch!
    d.line(22, 51, 47, 29, R.amber.o, 4);
    d.line(22, 51, 47, 29, R.amber.b, 2);
    d.line(22, 50, 46, 28, R.gold.h, 1);
    // Launch spoon cup at tip of arm
    d.poly([[44, 27], [52, 24], [51, 30], [45, 31]], R.amber.o);
    d.poly([[45, 27], [50, 25], [50, 29], [46, 30]], R.gold.b);
    // Iron-rimmed wooden wheels
    d.disc(17, 57, 5, R.amber.s, R.steel.o, R.amber.b, R.amber.o);
    d.disc(17, 57, 2, R.steel.b, R.slate.o, R.steel.h, R.steel.s);
    d.disc(42, 57, 5, R.amber.s, R.steel.o, R.amber.b, R.amber.o);
    d.disc(42, 57, 2, R.steel.b, R.slate.o, R.steel.h, R.steel.s);

    // Layer 3C (Mid-Air): Blazing Plasma Boulder soaring on fiery arc!
    // Fiery curved trajectory ribbon from catapult cup to plasma boulder
    d.sweep(72, 46, 31, -2.55, -1.65, R.coral.b, 3);
    d.sweep(72, 46, 31, -2.4, -1.65, R.amber.b, 2);
    d.sweep(72, 46, 31, -2.15, -1.65, R.gold.h, 1);

    // Blazing plasma boulder core + layered fire aura (cx=76, cy=16)
    d.glow(76, 16, 18, R.amber.b, 0.58);
    d.glow(76, 16, 10, R.gold.h, 0.5);
    d.flame(70, 16, 2);
    d.disc(76, 16, 6, R.amber.b, R.coral.o, R.steel.h, R.coral.b);
    d.disc(77, 15, 3, R.gold.h, R.amber.b, R.steel.h, R.gold.b);

    // Layer 4: Flying fire embers, catapult snap lines & shield shimmer sparks
    d.sweep(34, 42, 18, -2.1, -1.2, R.gold.h, 1);
    d.spark(77, 15, 4, R.gold.h, R.steel.h);
    d.spark(95, 25, 3, R.cyan.h, R.steel.h);
    d.spark(96, 44, 3, R.cyan.h, R.steel.h);
    d.spark(124, 43, 3, R.cyan.h, R.steel.h);
    d.rect(58, 22, 2, 2, R.gold.h);
    d.rect(64, 15, 2, 2, R.coral.b);
    d.rect(53, 27, 2, 2, R.amber.b);
  }
};

    if (typeof SCENES_PART === 'object') {
      Object.keys(SCENES_PART).forEach(function (k) { SCENES[k] = SCENES_PART[k]; });
    }
  })();


  // === part5 (41-50) ===
  (function () {
var SCENES_PART = {
  '41': function (d) {
    var R = d.R;

    // Layer 1: Grand royal masquerade ballroom backdrop
    d.sky(R.slate.o, R.violet.o, R.coral.o);
    d.stars(4101, 18, 36, R.gold.h, R.cyan.h);

    // Tall arched ballroom windows in background
    var winXs = [26, 80, 134];
    for (var wi = 0; wi < winXs.length; wi++) {
      var wx = winXs[wi];
      d.rect(wx - 11, 14, 22, 39, R.slate.o);
      d.disc(wx, 15, 11, R.slate.s, R.gold.s, R.slate.b, R.slate.o);
      d.rect(wx - 9, 15, 18, 37, R.slate.s);
      d.dither(wx - 9, 15, 18, 37, R.slate.o, R.violet.o);
      d.rect(wx - 1, 8, 2, 44, R.gold.s);
      d.rect(wx - 9, 28, 18, 2, R.gold.s);
      d.rect(wx - 11, 14, 2, 39, R.gold.s);
      d.rect(wx + 9, 14, 2, 39, R.gold.o);
      d.spark(wx - 4, 20, 1, R.gold.h, R.steel.h);
    }

    // Soft golden chandelier light beams on ballroom wall above floor
    d.poly([[68, 11], [92, 11], [122, 53], [38, 53]], '#2C1D44');
    d.glow(80, 16, 36, R.gold.b, 0.34);
    d.glow(80, 36, 38, R.gold.h, 0.24);

    // Ornate marble-and-gold columns framing left & right
    var colXs = [6, 144];
    for (var ci = 0; ci < colXs.length; ci++) {
      var cx = colXs[ci];
      d.box(cx, 6, 10, 48, R.violet.s, R.violet.h, R.violet.o, R.slate.o);
      d.rect(cx + 3, 10, 1, 40, R.violet.h);
      d.rect(cx + 6, 10, 1, 40, R.violet.o);
      d.box(cx - 2, 4, 14, 5, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
      d.box(cx - 2, 50, 14, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    }

    // Checkerboard royal ballroom floor illuminated by warm golden light
    d.checkerFloor(54, 18, R.slate.s, R.violet.o, 12);
    d.glow(80, 62, 32, R.gold.b, 0.22);
    d.rect(0, 53, d.W, 2, R.gold.s);
    d.rect(0, 53, d.W, 1, R.gold.b);

    // Layer 2: Draped crimson velvet swags & golden chandelier fixture
    d.poly([[0, 0], [42, 0], [26, 12], [0, 20]], R.coral.s);
    d.poly([[0, 0], [32, 0], [18, 8], [0, 14]], R.coral.b);
    d.line(0, 20, 26, 12, R.gold.b, 1);
    d.line(26, 12, 42, 0, R.gold.h, 1);
    d.poly([[160, 0], [118, 0], [134, 12], [160, 20]], R.coral.s);
    d.poly([[160, 0], [128, 0], [142, 8], [160, 14]], R.coral.b);
    d.line(160, 20, 134, 12, R.gold.b, 1);
    d.line(134, 12, 118, 0, R.gold.h, 1);

    // Golden chandelier fixture at top-center
    d.rect(79, 0, 2, 7, R.gold.b);
    d.box(74, 6, 12, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.sweep(80, 9, 14, 0.2, 2.94, R.gold.b, 2);
    d.sweep(80, 8, 14, 0.2, 2.94, R.gold.h, 1);
    var candXs = [66, 73, 80, 87, 94];
    for (var fi = 0; fi < candXs.length; fi++) {
      var fx = candXs[fi];
      var fy = fi === 2 ? 12 : (fi === 1 || fi === 3 ? 10 : 8);
      d.rect(fx, fy - 2, 1, 3, R.steel.h);
      d.spark(fx, fy - 3, 2, R.gold.b, R.steel.h);
    }

    // Layer 3: Large crimson-and-gold Venetian pixel mask with peacock feathers
    d.shadow(80, 62, 30, 5);

    // Peacock feather fan sweeping from upper-right temple of the mask
    var feathers = [
      { x0: 96, y0: 27, x1: 118, y1: 10, col: R.violet.b, hi: R.violet.h, eye: R.cyan.b },
      { x0: 100, y0: 30, x1: 129, y1: 18, col: R.cyan.s, hi: R.cyan.b, eye: R.gold.b },
      { x0: 102, y0: 34, x1: 132, y1: 31, col: R.violet.s, hi: R.violet.b, eye: R.mint.b }
    ];
    for (var f = 0; f < feathers.length; f++) {
      var ft = feathers[f];
      var mx = Math.round((ft.x0 + ft.x1) * 0.5);
      var my = Math.round((ft.y0 + ft.y1) * 0.5) - 3;
      d.poly([[ft.x0, ft.y0], [mx - 3, my - 4], [ft.x1 + 3, ft.y1 - 2], [ft.x1, ft.y1 + 5], [mx + 3, my + 4]], R.slate.o);
      d.poly([[ft.x0, ft.y0], [mx - 2, my - 3], [ft.x1 + 1, ft.y1 - 1], [ft.x1 - 1, ft.y1 + 3], [mx + 2, my + 3]], ft.col);
      d.line(ft.x0, ft.y0, ft.x1 - 2, ft.y1 + 1, R.gold.h, 1);
      d.disc(ft.x1 - 1, ft.y1 + 1, 4, ft.hi, R.slate.o, R.steel.h, ft.col);
      d.disc(ft.x1 - 1, ft.y1 + 1, 2, ft.eye, R.slate.o, R.steel.h, R.violet.o);
    }

    // Ornate golden mask holding wand extending down-left
    d.line(54, 44, 34, 65, R.gold.o, 4);
    d.line(54, 44, 34, 65, R.gold.b, 2);
    d.line(53, 43, 34, 64, R.gold.h, 1);
    d.disc(34, 65, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);

    // Mask silhouette: dark selective outline + sculpted crimson body + gold filigree
    var maskOut = [
      [50, 26], [62, 22], [72, 25], [80, 19], [88, 25], [98, 22], [110, 26],
      [114, 35], [107, 45], [95, 48], [86, 44], [80, 49], [74, 44], [65, 48], [53, 45], [46, 35]
    ];
    d.poly(maskOut, R.gold.o);

    var maskGold = [
      [52, 27], [62, 24], [72, 27], [80, 21], [88, 27], [98, 24], [108, 27],
      [112, 35], [106, 44], [95, 46], [86, 42], [80, 47], [74, 42], [65, 46], [54, 44], [48, 35]
    ];
    d.poly(maskGold, R.gold.b);

    var maskBody = [
      [54, 29], [63, 26], [73, 29], [80, 24], [87, 29], [97, 26], [106, 29],
      [109, 35], [104, 42], [95, 44], [85, 40], [80, 45], [75, 40], [65, 44], [56, 42], [51, 35]
    ];
    d.poly(maskBody, R.coral.b);

    // Top-left warm highlight & bottom-right cool crimson shading on mask
    d.poly([[54, 29], [63, 26], [73, 29], [80, 24], [78, 32], [56, 34]], R.coral.h);
    d.poly([[80, 35], [109, 35], [104, 42], [95, 44], [85, 40], [80, 45]], R.coral.s);

    // Gold nose bridge & filigree scrollwork curls
    d.rect(79, 25, 2, 19, R.gold.h);
    d.rect(81, 27, 1, 16, R.gold.s);
    d.sweep(58, 39, 5, 0.3, 2.7, R.gold.h, 1);
    d.sweep(102, 39, 5, 0.4, 2.8, R.gold.b, 1);
    d.line(54, 28, 63, 25, R.gold.h, 1);
    d.line(97, 25, 106, 28, R.gold.h, 1);

    // Central forehead diamond crest jewel
    d.gem(80, 24, 5, R.cyan);

    // Almond eye cutouts with glowing mysterious eyes inside
    var eyeSides = [-1, 1];
    for (var ei = 0; ei < 2; ei++) {
      var side = eyeSides[ei];
      var ex = 80 + side * 14;
      var ey = 35;
      d.poly([
        [ex - 9, ey], [ex - 4, ey - 4], [ex + 4, ey - 4],
        [ex + 9, ey], [ex + 4, ey + 4], [ex - 4, ey + 4]
      ], R.gold.h);
      d.poly([
        [ex - 7, ey], [ex - 3, ey - 3], [ex + 3, ey - 3],
        [ex + 7, ey], [ex + 3, ey + 3], [ex - 3, ey + 3]
      ], R.slate.o);
      d.glow(ex, ey, 6, R.cyan.b, 0.45);
      d.oval(ex, ey, 4, 2, R.cyan.b);
      d.rect(ex - 2, ey - 1, 4, 2, R.cyan.h);
      d.rect(ex - 1, ey - 1, 2, 1, R.steel.h);
    }

    // Layer 4: Sparkles & golden masquerade glitter
    d.spark(48, 24, 3, R.gold.b, R.steel.h);
    d.spark(124, 12, 3, R.cyan.b, R.steel.h);
    d.spark(114, 44, 2, R.gold.h, R.steel.h);
    d.spark(36, 46, 2, R.violet.h, R.steel.h);
    d.spark(80, 17, 2, R.cyan.h, R.steel.h);
  },

  '42': function (d) {
    var R = d.R;

    // Layer 1: High-tech magnetic physics lab
    d.sky(R.slate.o, R.slate.s, R.cyan.o);
    for (var gx = 8; gx < d.W; gx += 16) {
      d.rect(gx, 0, 1, 56, '#1E2144');
    }
    for (var gy = 8; gy < 56; gy += 12) {
      d.rect(0, gy, d.W, 1, '#1E2144');
    }
    d.floor(56, 16, R.slate.o, R.slate.b, R.cyan.s);

    // Background laboratory tesla coils on far left & far right
    d.box(4, 14, 10, 42, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    for (var cy = 18; cy < 48; cy += 6) {
      d.rect(5, cy, 8, 2, R.cyan.s);
      d.rect(6, cy, 4, 1, R.cyan.b);
    }
    d.disc(9, 12, 4, R.steel.b, R.slate.o, R.steel.h, R.steel.s);
    d.box(146, 16, 10, 40, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    for (var cy2 = 20; cy2 < 48; cy2 += 6) {
      d.rect(147, cy2, 8, 2, R.coral.s);
      d.rect(148, cy2, 4, 1, R.coral.b);
    }
    d.disc(151, 14, 4, R.steel.b, R.slate.o, R.steel.h, R.steel.s);

    // Layer 2: Magnetic field arcs & energy aura
    d.glow(74, 24, 20, R.coral.b, 0.35);
    d.glow(74, 46, 20, R.cyan.b, 0.35);
    d.sweep(76, 35, 16, -1.25, 1.25, R.cyan.b, 1);
    d.sweep(76, 35, 22, -1.15, 1.15, R.violet.b, 1);
    d.sweep(76, 35, 29, -1.0, 1.0, R.cyan.s, 1);

    // Contact shadows on lab floor
    d.shadow(52, 62, 26, 4);
    d.shadow(114, 60, 12, 3);
    d.shadow(130, 62, 13, 3);

    // Layer 3: Huge glossy shaded horseshoe magnet (crimson top pole & cyan bottom pole)
    // Clean semicircular outer dark outline on left (r=21, flush with y=14..56 arms)
    for (var ody = -21; ody <= 21; ody++) {
      var ospan = Math.floor(Math.sqrt(Math.max(0, 441 - ody * ody)));
      d.rect(47 - ospan, 35 + ody, ospan + 1, 1, R.slate.o);
    }
    // Split upper crimson & lower cyan curved body (r=20)
    for (var dy = -20; dy <= 20; dy++) {
      var span = Math.floor(Math.sqrt(Math.max(0, 400 - dy * dy)));
      var col = dy < 0 ? R.coral.b : R.cyan.b;
      d.rect(47 - span, 35 + dy, span + 1, 1, col);
      if (dy < -12) {
        d.rect(47 - span + 2, 35 + dy, Math.max(1, span - 3), 1, R.coral.h);
      } else if (dy > 13) {
        d.rect(47 - span + 2, 35 + dy, Math.max(1, span - 2), 1, R.cyan.s);
      }
    }
    // Clean semicircular inner cutout (r=10 outline, r=9 background fill)
    for (var idy = -10; idy <= 10; idy++) {
      var ispan = Math.floor(Math.sqrt(Math.max(0, 100 - idy * idy)));
      d.rect(47 - ispan, 35 + idy, ispan + 1, 1, R.slate.o);
    }
    for (var cdy = -9; cdy <= 9; cdy++) {
      var cspan = Math.floor(Math.sqrt(Math.max(0, 81 - cdy * cdy)));
      d.rect(47 - cspan, 35 + cdy, cspan + 2, 1, R.slate.s);
    }

    // Upper crimson arm (extended right, y=14..26)
    d.box(46, 14, 24, 12, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.rect(46, 16, 22, 2, R.coral.h);
    // Lower cyan arm (extended right, y=45..57)
    d.box(46, 45, 24, 12, R.cyan.b, R.cyan.h, R.cyan.s, R.cyan.o);
    d.rect(46, 47, 22, 2, R.cyan.h);

    // Metallic brushed-steel pole caps (color-coded poles with chrome tips)
    d.box(68, 14, 12, 12, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(71, 16, 2, 8, R.steel.h);
    d.rect(76, 16, 2, 8, R.steel.s);
    d.box(68, 45, 12, 12, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(71, 47, 2, 8, R.steel.h);
    d.rect(76, 47, 2, 8, R.steel.s);

    // Seam band on left arch separating crimson & cyan halves
    d.rect(26, 34, 12, 3, R.slate.o);
    d.rect(27, 35, 10, 1, R.steel.b);

    // Pull attraction beams drawing in the gleaming gold energy orb (upper right)
    d.line(81, 19, 104, 18, R.gold.h, 2);
    d.line(81, 22, 103, 24, R.cyan.b, 1);
    d.line(81, 16, 105, 13, R.gold.b, 1);
    // Chevrons pointing LEFT (pulled toward magnet)
    d.line(94, 15, 90, 19, R.steel.h, 1);
    d.line(90, 19, 94, 23, R.steel.h, 1);
    d.line(101, 15, 97, 19, R.gold.h, 1);
    d.line(97, 19, 101, 23, R.gold.h, 1);

    // Gleaming Gold Energy Orb
    d.glow(115, 19, 16, R.gold.b, 0.55);
    d.disc(115, 19, 9, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    d.disc(113, 17, 4, R.gold.h, null, R.steel.h, null);
    d.rect(111, 15, 2, 2, R.steel.h);
    d.ring(115, 19, 12, R.gold.h, 1);

    // Repulsion shockwave blasting away the spiky crimson plasma mine (lower right)
    d.sweep(84, 50, 11, -0.75, 0.75, R.coral.h, 2);
    d.sweep(91, 50, 14, -0.65, 0.65, R.coral.b, 2);
    d.sweep(98, 50, 16, -0.55, 0.55, R.amber.b, 1);
    d.line(82, 48, 110, 44, R.coral.h, 1);
    d.line(82, 52, 110, 56, R.amber.b, 1);

    // Spiky Red Plasma Mine being blasted right
    var mx = 128;
    var my = 49;
    d.glow(mx, my, 15, R.coral.b, 0.5);
    var spikes = [
      [0, -13], [9, -9], [13, 0], [9, 9], [0, 13], [-9, 9], [-13, 0], [-9, -9]
    ];
    for (var si = 0; si < spikes.length; si++) {
      var sx = spikes[si][0];
      var sy = spikes[si][1];
      var px = -sy * 0.25;
      var py = sx * 0.25;
      d.tri(mx + sx, my + sy, mx + px, my + py, mx - px, my - py, R.coral.o);
      d.tri(mx + Math.round(sx * 0.85), my + Math.round(sy * 0.85), mx + px * 0.6, my + py * 0.6, mx - px * 0.6, my - py * 0.6, R.coral.b);
    }
    d.disc(mx, my, 7, R.slate.b, R.coral.o, R.steel.s, R.slate.o);
    d.disc(mx, my, 4, R.coral.b, R.coral.o, R.gold.h, R.coral.s);
    d.rect(mx - 1, my - 1, 2, 2, R.steel.h);

    // Layer 4: Crackling arcs between magnet tips & flying energy sparks
    d.line(79, 26, 84, 31, R.cyan.h, 1);
    d.line(84, 31, 78, 36, R.steel.h, 1);
    d.line(78, 36, 83, 41, R.cyan.h, 1);
    d.line(83, 41, 79, 45, R.cyan.b, 1);

    d.spark(115, 7, 2, R.gold.h, R.steel.h);
    d.spark(105, 29, 2, R.cyan.b, R.steel.h);
    d.spark(144, 42, 3, R.coral.b, R.gold.h);
    d.spark(82, 35, 2, R.cyan.h, R.steel.h);
  },

  '43': function (d) {
    var R = d.R;

    // Layer 1: Neon nightclub DJ booth backdrop
    d.sky(R.slate.o, R.violet.o, R.slate.s);
    d.poly([[0, 0], [26, 0], [56, 30], [20, 30]], '#231747');
    d.poly([[160, 0], [134, 0], [104, 30], [140, 30]], '#152A4A');
    d.glow(12, 8, 18, R.coral.b, 0.25);
    d.glow(148, 8, 18, R.cyan.b, 0.25);

    // Layer 2: Sleek DJ Mixer Console Chassis
    d.box(10, 4, 140, 65, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.box(12, 6, 136, 61, R.slate.s, R.slate.h, R.slate.o, null);

    // Corner mounting bolts
    var bolts = [[14, 8], [144, 8], [14, 63], [144, 63]];
    for (var bi = 0; bi < bolts.length; bi++) {
      d.rect(bolts[bi][0], bolts[bi][1], 2, 2, R.steel.b);
      d.rect(bolts[bi][0] + 1, bolts[bi][1] + 1, 1, 1, R.slate.o);
    }

    // Layer 3A: Top Wide Emerald Oscilloscope Screen
    d.box(18, 9, 124, 23, '#0B2429', R.slate.o, R.steel.s, R.slate.o);
    d.rect(20, 11, 120, 19, '#0D2B30');

    // Crisp dark emerald CRT grid lines
    for (var ox = 28; ox < 138; ox += 12) {
      d.rect(ox, 11, 1, 19, R.mint.o);
    }
    d.rect(20, 20, 120, 1, R.mint.o);
    d.rect(20, 15, 120, 1, '#0F3338');
    d.rect(20, 25, 120, 1, '#0F3338');

    // Radial phosphor glow behind soundwave peaks
    d.glow(54, 20, 16, R.mint.b, 0.35);
    d.glow(104, 20, 16, R.mint.b, 0.35);

    // Faint secondary cyan harmonic echo wave
    var prevEy = 20;
    for (var ex = 21; ex < 139; ex += 2) {
      var t = (ex - 21) / 118;
      var env = Math.sin(t * Math.PI);
      var ey = Math.round(20 + Math.sin(t * Math.PI * 5 + 0.8) * 6 * env);
      if (ex > 21) d.line(ex - 2, prevEy, ex, ey, R.cyan.s, 1);
      prevEy = ey;
    }

    // Main bright emerald soundwave with crisp white-mint core
    var prevWy = 20;
    for (var wx = 21; wx < 139; wx += 2) {
      var tw = (wx - 21) / 118;
      var envW = Math.sin(tw * Math.PI);
      var wy = Math.round(20 + (Math.sin(tw * Math.PI * 6) * 6 + Math.sin(tw * Math.PI * 14) * 2.5) * envW);
      if (wx > 21) {
        d.line(wx - 2, prevWy, wx, wy, R.mint.b, 2);
        d.line(wx - 2, prevWy, wx, wy, R.mint.h, 1);
      }
      prevWy = wy;
    }

    // Layer 3B: Bottom 3 Tactile Vertical Pixel Fader Channels (Crimson, Cyan, Gold)
    var channels = [
      { cx: 36, ramp: R.coral, faderY: 42, leds: 7, knobAng: -2.2 },
      { cx: 80, ramp: R.cyan,  faderY: 52, leds: 5, knobAng: -1.1 },
      { cx: 124, ramp: R.gold, faderY: 39, leds: 8, knobAng: -0.4 }
    ];

    for (var i = 0; i < channels.length; i++) {
      var ch = channels[i];
      d.panel(ch.cx - 19, 34, 38, 31, R.slate.o, R.slate.h, R.slate.b);

      // Small rotary EQ knob on top-left of channel
      d.disc(ch.cx - 12, 41, 4, R.steel.s, R.slate.o, R.steel.b, R.slate.b);
      d.line(
        ch.cx - 12, 41,
        ch.cx - 12 + Math.round(Math.cos(ch.knobAng) * 3),
        41 + Math.round(Math.sin(ch.knobAng) * 3),
        ch.ramp.h, 1
      );
      // Glowing channel cue button below knob
      d.box(ch.cx - 16, 51, 8, 7, ch.ramp.b, ch.ramp.h, ch.ramp.s, ch.ramp.o);
      d.glow(ch.cx - 12, 54, 6, ch.ramp.b, 0.35);

      // Vertical recessed fader groove & tick marks
      d.rect(ch.cx - 2, 37, 4, 25, '#0B091A');
      d.rect(ch.cx - 1, 38, 2, 23, R.slate.s);
      for (var ty = 39; ty <= 59; ty += 4) {
        d.rect(ch.cx - 5, ty, 2, 1, R.steel.s);
        d.rect(ch.cx + 3, ty, 2, 1, R.steel.s);
      }

      // Glowing fader trail below cap
      d.rect(ch.cx - 1, ch.faderY + 4, 2, 61 - (ch.faderY + 4), ch.ramp.b);

      // Large tactile 3D pixel fader cap
      d.glow(ch.cx, ch.faderY, 9, ch.ramp.b, 0.4);
      d.box(ch.cx - 6, ch.faderY - 4, 12, 9, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
      d.rect(ch.cx - 5, ch.faderY - 1, 10, 3, ch.ramp.b);
      d.rect(ch.cx - 4, ch.faderY, 8, 1, ch.ramp.h);

      // Vertical LED level meter bar (8 discrete segments)
      var mx = ch.cx + 9;
      d.rect(mx - 1, 36, 8, 27, '#0B091A');
      for (var seg = 0; seg < 8; seg++) {
        var sy = 60 - seg * 3;
        var lit = seg < ch.leds;
        var segCol = seg >= 6 ? R.coral.b : (seg >= 4 ? R.gold.b : R.mint.b);
        var segHi = seg >= 6 ? R.coral.h : (seg >= 4 ? R.gold.h : R.mint.h);
        if (lit) {
          d.rect(mx, sy, 6, 2, segCol);
          d.rect(mx, sy, 3, 1, segHi);
        } else {
          d.rect(mx, sy, 6, 2, R.slate.s);
        }
      }
    }

    // Layer 4: Neon indicator glints & sound energy sparks
    d.spark(54, 14, 2, R.mint.h, R.steel.h);
    d.spark(106, 13, 2, R.mint.h, R.steel.h);
    d.spark(124, 34, 2, R.gold.h, R.steel.h);
    d.spark(36, 37, 2, R.coral.h, R.steel.h);
  },

  '44': function (d) {
    var R = d.R;

    // Layer 1: Sleek dark optical chamber grid
    d.sky(R.slate.o, '#141B38', R.cyan.o);
    for (var gx = 10; gx < d.W; gx += 15) {
      d.rect(gx, 4, 1, 64, '#1B254A');
    }
    for (var gy = 6; gy < d.H; gy += 12) {
      d.rect(4, gy, 152, 1, '#1B254A');
    }
    for (var nx = 25; nx < d.W - 10; nx += 30) {
      for (var ny = 18; ny < d.H - 6; ny += 24) {
        d.rect(nx - 1, ny, 3, 1, R.slate.h);
        d.rect(nx, ny - 1, 1, 3, R.slate.h);
      }
    }

    // Metallic optical chamber border frame
    d.rect(0, 0, d.W, 4, R.slate.b);
    d.rect(0, 68, d.W, 4, R.slate.b);
    d.rect(0, 0, 4, d.H, R.slate.b);
    d.rect(156, 0, 4, d.H, R.slate.b);
    d.rect(4, 4, 152, 1, R.steel.s);
    d.rect(4, 67, 152, 1, R.slate.o);

    // Optical bounce vertices: Emitter -> M1 -> M2 -> M3 -> Crystal -> Receiver
    var pts = [
      [20, 18], [58, 18], [58, 54], [100, 54], [141, 20]
    ];

    // Layer 2: Ambient laser glows & hardware mounts
    d.glow(20, 18, 14, R.mint.b, 0.45);
    d.glow(58, 18, 14, R.cyan.b, 0.45);
    d.glow(58, 54, 14, R.cyan.b, 0.45);
    d.glow(100, 54, 14, R.mint.b, 0.45);
    d.glow(121, 37, 18, R.gold.b, 0.55);
    d.glow(142, 20, 18, R.mint.b, 0.55);

    // Laser Emitter Cannon (top-left)
    d.box(4, 11, 16, 14, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.box(8, 14, 12, 8, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(6, 13, 2, 10, R.cyan.b);
    d.rect(19, 15, 3, 6, R.mint.b);
    d.rect(20, 16, 2, 4, R.steel.h);

    // Target Receiver Dish (top-right)
    d.box(142, 10, 14, 20, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.disc(142, 20, 8, R.slate.b, R.gold.o, R.gold.b, R.slate.o);
    d.ring(142, 20, 6, R.gold.b, 1);
    d.disc(142, 20, 4, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.rect(141, 19, 2, 2, R.steel.h);

    // Tilted silver-gold mirror helper
    function drawMirror(cx, cy, dx, dy) {
      d.shadow(cx, cy + 10, 8, 2);
      d.disc(cx, cy, 4, R.slate.b, R.slate.o, R.steel.s, R.slate.o);
      d.line(cx - dx, cy - dy, cx + dx, cy + dy, R.gold.o, 7);
      d.line(cx - dx, cy - dy, cx + dx, cy + dy, R.gold.b, 5);
      d.line(cx - dx + 1, cy - dy - 1, cx + dx + 1, cy + dy - 1, R.steel.h, 2);
      d.line(cx - dx, cy - dy, cx + dx, cy + dy, R.cyan.h, 1);
      d.disc(cx - dx, cy - dy, 2, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
      d.disc(cx + dx, cy + dy, 2, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    }

    drawMirror(59, 17, 7, 7);
    drawMirror(57, 55, 7, 7);
    drawMirror(101, 55, 8, -5);

    // Layer 3: Multi-layered crisp emerald-cyan pixel laser beam
    for (var s = 0; s < pts.length - 1; s++) {
      var p0 = pts[s];
      var p1 = pts[s + 1];
      d.line(p0[0], p0[1], p1[0], p1[1], R.cyan.s, 5);
      d.line(p0[0], p0[1], p1[0], p1[1], R.mint.b, 3);
      d.line(p0[0], p0[1], p1[0], p1[1], R.steel.h, 1);
    }

    // Sparkling Golden Crystal pierced by the final beam segment
    d.shadow(121, 52, 8, 2);
    d.gem(121, 37, 9, R.gold);
    d.ring(121, 37, 11, R.gold.h, 1);
    d.line(113, 43, 129, 30, R.mint.h, 1);

    // Layer 4: Reflection impact flares & prismatic refraction sparks
    d.spark(58, 18, 4, R.cyan.h, R.steel.h);
    d.spark(58, 54, 4, R.cyan.h, R.steel.h);
    d.spark(100, 54, 4, R.mint.h, R.steel.h);
    d.spark(121, 37, 5, R.gold.h, R.steel.h);
    d.spark(142, 20, 4, R.mint.b, R.steel.h);
    d.spark(114, 28, 2, R.gold.b, R.steel.h);
    d.spark(129, 45, 2, R.cyan.h, R.steel.h);
  },

  '45': function (d) {
    var R = d.R;

    // Layer 1: Vertigo night skyscraper city view outside glass shaft
    d.sky(R.slate.o, '#181A3D', R.violet.o);
    d.stars(4502, 22, 34, R.steel.b, R.gold.h);
    d.city(4505, 72, '#100E24', R.slate.s, R.gold.b, R.cyan.b);

    d.glow(18, 52, 16, R.gold.b, 0.25);
    d.glow(142, 54, 16, R.cyan.b, 0.25);

    // Layer 2: Skyscraper glass elevator shaft girders & guide rails
    d.box(0, 0, 26, 72, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    d.box(134, 0, 26, 72, R.slate.s, R.slate.h, R.slate.o, R.slate.o);
    for (var ty = 4; ty < 68; ty += 16) {
      d.line(2, ty, 24, ty + 14, R.slate.b, 2);
      d.line(24, ty, 2, ty + 14, R.slate.o, 1);
      d.line(136, ty, 158, ty + 14, R.slate.b, 2);
      d.line(158, ty, 136, ty + 14, R.slate.o, 1);
    }

    // Glowing cyan vertical elevator guide rails
    d.rect(34, 0, 3, 72, R.steel.s);
    d.rect(35, 0, 1, 72, R.cyan.b);
    d.rect(123, 0, 3, 72, R.steel.s);
    d.rect(124, 0, 1, 72, R.cyan.b);

    // Warm golden floor landing sill peeking on left side
    d.box(0, 56, 36, 6, R.gold.s, R.gold.h, R.gold.o, R.slate.o);
    d.glow(20, 48, 18, R.gold.b, 0.35);

    // Flashing red emergency alarm beacon mounted on right girder
    d.glow(142, 18, 22, R.coral.b, 0.55);
    d.box(136, 20, 12, 5, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.disc(142, 17, 5, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    d.rect(140, 15, 2, 2, R.steel.h);
    d.sweep(142, 17, 9, -2.5, -0.6, R.coral.h, 1);
    d.sweep(142, 17, 13, -2.4, -0.7, R.coral.b, 1);

    // Layer 3A: Snapping sparking hoist cable above cabin
    d.rect(78, 0, 4, 8, R.steel.s);
    d.rect(79, 0, 1, 8, R.steel.h);
    d.line(79, 7, 72, 11, R.steel.b, 1);
    d.line(81, 7, 89, 10, R.steel.h, 1);
    d.line(79, 14, 73, 18, R.steel.b, 1);
    d.line(81, 14, 88, 17, R.steel.b, 1);
    d.rect(78, 14, 4, 6, R.steel.s);
    d.glow(80, 11, 13, R.gold.b, 0.65);
    d.spark(80, 11, 5, R.amber.b, R.steel.h);
    d.spark(71, 9, 2, R.gold.h, R.steel.h);
    d.spark(90, 12, 2, R.coral.h, R.steel.h);

    // Layer 3B: Sleek Steel Glass Elevator Cabin
    d.box(64, 17, 32, 5, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.disc(80, 18, 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);

    d.box(44, 21, 72, 46, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.box(48, 23, 64, 6, R.slate.o, R.slate.b, R.slate.o, R.steel.s);
    d.rect(68, 25, 4, 2, R.coral.b);
    d.rect(75, 25, 4, 2, R.coral.h);
    d.rect(82, 25, 4, 2, R.gold.b);
    d.rect(89, 25, 4, 2, R.slate.b);

    // Warm golden lit interior behind sliding glass doors
    d.dither(48, 30, 64, 34, R.amber.b, R.gold.h);
    d.glow(80, 46, 24, R.gold.h, 0.5);
    d.rect(48, 56, 64, 8, R.gold.s);
    d.rect(48, 56, 64, 1, R.gold.h);
    d.rect(50, 46, 60, 2, R.amber.o);
    d.rect(50, 46, 60, 1, R.gold.h);

    // Panicked pixel passenger inside glowing cabin
    d.hero(80, 48, 2, R.coral.b, R.cyan.h);
    d.line(71, 46, 68, 40, R.coral.b, 2);
    d.line(89, 46, 92, 40, R.coral.b, 2);
    d.spark(80, 35, 2, R.coral.h, R.steel.h);

    // Sliding translucent cyan glass doors parted open on left & right
    d.box(48, 30, 18, 34, R.cyan.s, R.cyan.h, R.cyan.o, R.slate.o);
    d.rect(50, 32, 13, 30, R.cyan.b);
    d.line(51, 44, 61, 34, R.cyan.h, 2);
    d.line(53, 52, 62, 43, R.steel.h, 1);
    d.rect(64, 30, 2, 34, R.steel.b);

    d.box(94, 30, 18, 34, R.cyan.s, R.cyan.h, R.cyan.o, R.slate.o);
    d.rect(96, 32, 13, 30, R.cyan.b);
    d.line(97, 46, 107, 36, R.cyan.h, 2);
    d.line(99, 54, 108, 45, R.steel.h, 1);
    d.rect(94, 30, 2, 34, R.steel.b);

    // Heavy bottom cabin chassis bumper
    d.box(42, 63, 76, 5, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.rect(46, 65, 68, 1, R.amber.b);

    // Layer 4: Vertigo drop motion streaks & falling hot sparks
    d.line(39, 10, 39, 28, R.cyan.h, 1);
    d.line(41, 38, 41, 56, R.steel.h, 1);
    d.line(120, 12, 120, 32, R.cyan.h, 1);
    d.line(118, 44, 118, 60, R.coral.h, 1);
    d.spark(66, 16, 2, R.gold.b, R.steel.h);
    d.spark(94, 19, 2, R.amber.b, R.steel.h);
  },

  '46': function (d) {
    var R = d.R;

    // Layer 1: Airport security checkpoint terminal hall
    d.sky(R.slate.o, R.slate.s, R.steel.o);
    for (var wx = 26; wx < 154; wx += 22) {
      d.rect(wx, 4, 16, 36, '#1E254B');
      d.dither(wx, 4, 16, 36, R.slate.s, R.cyan.o);
      d.rect(wx, 4, 16, 1, R.steel.s);
      d.rect(wx, 20, 16, 1, R.slate.o);
    }
    d.rect(32, 34, 2, 2, R.gold.b);
    d.rect(58, 32, 2, 2, R.cyan.b);
    d.rect(82, 35, 2, 2, R.coral.b);

    d.floor(58, 14, R.slate.o, R.slate.b, R.cyan.s);

    // Layer 2: X-ray scanner arch on left & digital scale conveyor belt
    d.box(0, 52, 98, 9, R.slate.b, R.steel.s, R.slate.o, R.slate.o);
    d.rect(2, 54, 94, 3, R.slate.o);
    for (var rx = 6; rx < 94; rx += 8) {
      d.disc(rx, 57, 2, R.steel.b, R.slate.o, R.steel.h, R.steel.s);
    }

    // Heavy-duty weighing scale platform right under suitcase
    d.shadow(62, 62, 36, 4);
    d.box(28, 49, 68, 7, R.steel.b, R.steel.h, R.steel.s, R.slate.o);
    d.rect(32, 52, 60, 2, R.cyan.b);
    d.rect(36, 56, 8, 4, R.gold.s);
    d.rect(80, 56, 8, 4, R.gold.s);

    // Left X-ray scanner tunnel hood
    d.box(0, 14, 24, 42, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.rect(2, 16, 19, 6, R.cyan.s);
    d.rect(4, 18, 14, 2, R.cyan.h);
    for (var sx = 18; sx < 24; sx += 2) {
      d.rect(sx, 24, 1, 28, R.slate.o);
    }

    // Layer 3A: Overflowing Orange-and-Gold Hardshell Pixel Suitcase
    d.rect(52, 7, 2, 14, R.steel.b);
    d.rect(70, 7, 2, 14, R.steel.b);
    d.box(50, 5, 24, 4, R.slate.b, R.steel.b, R.slate.o, R.slate.o);

    // Overflowing clothes/items bursting out the top seam
    d.oval(48, 17, 7, 4, R.coral.b);
    d.oval(47, 16, 4, 2, R.coral.h);
    d.oval(75, 16, 8, 4, R.mint.b);
    d.oval(74, 15, 5, 2, R.mint.h);
    d.oval(62, 15, 9, 4, R.gold.h);

    // Bulging hardshell suitcase body (amber-orange with gold corner guards)
    d.box(34, 18, 56, 32, R.amber.b, R.amber.h, R.amber.s, R.amber.o);
    for (var ribY = 23; ribY <= 44; ribY += 5) {
      d.rect(36, ribY, 52, 1, R.amber.s);
      d.rect(36, ribY + 1, 52, 1, R.amber.h);
    }
    d.box(33, 17, 8, 8, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.box(83, 17, 8, 8, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.box(33, 43, 8, 8, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.box(83, 43, 8, 8, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(45, 18, 3, 32, R.gold.s);
    d.rect(46, 18, 1, 32, R.gold.h);
    d.rect(76, 18, 3, 32, R.gold.s);
    d.rect(77, 18, 1, 32, R.gold.h);

    // Glowing Cyan X-Ray Window across middle revealing hidden heavy weights
    d.glow(62, 34, 18, R.cyan.b, 0.35);
    d.box(42, 22, 40, 24, '#0C2C46', R.cyan.h, R.cyan.s, R.cyan.b);
    // Heavy pixel dumbbell silhouette
    d.rect(46, 28, 4, 12, R.cyan.h);
    d.rect(50, 32, 8, 4, R.cyan.b);
    d.rect(58, 28, 4, 12, R.cyan.h);
    // Heavy pixel kettlebell/iron weight silhouette
    d.ring(71, 29, 3, R.mint.h, 1);
    d.poly([[65, 42], [67, 32], [75, 32], [77, 42]], R.mint.b);
    d.rect(68, 34, 4, 3, R.mint.h);

    // Layer 3B: Green-Yellow-Red Overload Scale Meter Dial (right side)
    d.box(123, 40, 8, 21, R.steel.s, R.steel.b, R.slate.o, R.slate.o);
    d.box(112, 57, 30, 5, R.steel.b, R.steel.h, R.steel.s, R.slate.o);

    var gcx = 127;
    var gcy = 34;
    d.disc(gcx, gcy, 21, R.slate.b, R.slate.o, R.steel.b, R.slate.o);
    d.disc(gcx, gcy, 18, R.slate.o, R.steel.s, null, null);

    // Color-coded meter arc bands (Green -> Gold -> Red overload)
    d.sweep(gcx, gcy, 13, 2.65, 3.85, R.mint.b, 4);
    d.sweep(gcx, gcy, 13, 3.9, 5.15, R.gold.b, 4);
    d.sweep(gcx, gcy, 13, 5.2, 6.2, R.coral.b, 4);
    d.sweep(gcx, gcy, 13, 5.2, 6.2, R.coral.h, 2);

    // Small status bar pips along lower dial face (zero digits)
    d.rect(gcx - 9, gcy + 9, 4, 2, R.mint.b);
    d.rect(gcx - 2, gcy + 9, 4, 2, R.gold.b);
    d.rect(gcx + 5, gcy + 9, 4, 2, R.coral.b);

    // Overload needle pinned hard into RED zone
    d.line(gcx, gcy, gcx + 14, gcy - 5, R.coral.o, 3);
    d.line(gcx, gcy, gcx + 14, gcy - 5, R.steel.h, 2);
    d.disc(gcx, gcy, 4, R.gold.b, R.gold.o, R.gold.h, R.gold.s);

    // Flashing red overload siren dome on top of meter
    d.glow(gcx, 10, 14, R.coral.b, 0.55);
    d.disc(gcx, 11, 4, R.coral.b, R.coral.o, R.coral.h, R.coral.s);
    d.rect(gcx - 1, 9, 2, 1, R.steel.h);

    // Layer 4: Overload alarm sparks & scale strain pops
    d.spark(144, 24, 3, R.coral.b, R.gold.h);
    d.spark(127, 4, 3, R.coral.h, R.steel.h);
    d.spark(96, 48, 2, R.gold.h, R.steel.h);
    d.spark(28, 48, 2, R.gold.h, R.steel.h);
    d.line(31, 14, 27, 10, R.gold.h, 1);
    d.line(92, 14, 96, 10, R.gold.h, 1);
  },

  '47': function (d) {
    var R = d.R;

    // Layer 1: Vibrant pixel archipelago sky, islands & shimmering ocean
    d.sky(R.cyan.o, R.cyan.s, R.gold.h);
    d.oval(24, 12, 14, 4, R.steel.h);
    d.oval(32, 10, 10, 4, R.steel.h);
    d.oval(28, 14, 15, 2, R.cyan.h);
    d.oval(104, 10, 12, 3, R.steel.h);
    d.oval(112, 9, 8, 3, R.gold.h);

    d.mountains(4703, 39, R.mint.o, R.mint.s, R.mint.b);
    d.rect(0, 38, d.W, 2, R.cyan.b);

    d.water(39, 33, R.cyan.o, R.cyan.s, R.cyan.h);

    // Layer 2A: Swirling Whirlpool Hazard (bottom-right ocean)
    var wx = 128;
    var wy = 58;
    d.oval(wx, wy, 20, 8, R.cyan.o);
    d.oval(wx, wy, 14, 6, R.slate.o);
    d.oval(wx, wy, 7, 3, '#0B0A1C');
    d.sweep(wx, wy, 15, 0.1, 2.5, R.cyan.b, 2);
    d.sweep(wx, wy, 11, 2.8, 5.4, R.cyan.h, 1);
    d.sweep(wx, wy, 7, 0.4, 3.2, R.steel.h, 1);
    d.spark(wx - 15, wy - 2, 1, R.steel.h, R.steel.h);

    // Layer 2B: Red-White Striped Lighthouse Buoy (right-mid ocean)
    var bx = 124;
    var by = 42;
    d.oval(bx, by + 2, 11, 3, R.cyan.h);
    d.box(bx - 8, by - 3, 16, 5, R.coral.b, R.coral.h, R.coral.s, R.coral.o);
    d.poly([[bx - 6, by - 3], [bx + 6, by - 3], [bx + 4, by - 22], [bx - 4, by - 22]], R.coral.o);
    d.poly([[bx - 5, by - 3], [bx + 5, by - 3], [bx + 4, by - 8], [bx - 4, by - 8]], R.steel.h);
    d.poly([[bx - 4, by - 8], [bx + 4, by - 8], [bx + 4, by - 13], [bx - 4, by - 13]], R.coral.b);
    d.poly([[bx - 4, by - 13], [bx + 4, by - 13], [bx + 3, by - 18], [bx - 3, by - 18]], R.steel.h);
    d.poly([[bx - 3, by - 18], [bx + 3, by - 18], [bx + 3, by - 22], [bx - 3, by - 22]], R.coral.b);
    d.rect(bx + 2, by - 21, 2, 18, R.slate.b);
    d.glow(bx, by - 25, 13, R.gold.b, 0.5);
    d.box(bx - 4, by - 27, 8, 5, R.gold.h, R.steel.h, R.gold.b, R.gold.o);
    d.tri(bx - 5, by - 27, bx + 5, by - 27, bx, by - 31, R.coral.b);
    d.spark(bx, by - 25, 3, R.gold.h, R.steel.h);

    // Layer 3: Heeling Red-and-Gold Pixel Sailboat with Full Billowing Yellow Sail
    d.poly([[6, 56], [42, 50], [44, 58], [14, 64]], R.cyan.b);
    d.line(10, 58, 38, 53, R.cyan.h, 2);
    d.line(16, 61, 44, 56, R.steel.h, 1);

    // Slanted mast & boom
    d.line(58, 45, 70, 9, R.gold.o, 4);
    d.line(58, 45, 70, 9, R.gold.b, 2);
    d.line(57, 45, 69, 9, R.gold.h, 1);
    d.line(35, 42, 62, 41, R.gold.o, 3);
    d.line(35, 42, 62, 41, R.gold.b, 1);

    // Fluttering crimson masthead pennant
    d.poly([[70, 9], [84, 7], [79, 10], [85, 12], [70, 13]], R.coral.b);
    d.line(70, 9, 82, 8, R.coral.h, 1);

    // Full billowing golden-yellow mainsail
    d.poly([[69, 11], [54, 17], [38, 28], [32, 41], [60, 41], [66, 28]], R.gold.o);
    d.poly([[68, 12], [54, 18], [40, 28], [34, 40], [59, 40], [65, 28]], R.gold.b);
    d.poly([[66, 14], [54, 20], [44, 29], [42, 37], [55, 36], [62, 26]], R.gold.h);
    d.poly([[54, 36], [62, 26], [65, 28], [59, 40], [46, 40]], R.gold.s);
    d.line(52, 22, 46, 30, R.steel.h, 1);

    // Front jib sail
    d.poly([[70, 14], [85, 31], [86, 43], [67, 41]], R.steel.o);
    d.poly([[70, 16], [83, 31], [84, 42], [68, 40]], R.steel.h);
    d.poly([[77, 30], [83, 31], [84, 42], [74, 41]], R.cyan.h);

    // Sleek Red-and-Gold Racing Hull
    d.poly([[26, 45], [88, 43], [79, 55], [34, 56]], R.coral.o);
    d.poly([[28, 46], [85, 44], [78, 54], [35, 55]], R.coral.b);
    d.poly([[35, 51], [80, 50], [78, 54], [35, 55]], R.coral.s);
    d.line(29, 47, 83, 46, R.gold.b, 2);
    d.line(29, 46, 83, 45, R.gold.h, 1);

    // Tiny heroic sailor silhouette at stern
    d.disc(40, 42, 3, R.cyan.b, R.slate.o, R.cyan.h, R.cyan.s);
    d.rect(39, 41, 2, 1, R.gold.h);

    // Energetic white bow splash
    d.oval(82, 51, 8, 3, R.cyan.h);
    d.oval(86, 49, 5, 2, R.steel.h);
    d.spark(90, 45, 2, R.steel.h, R.steel.h);
    d.spark(85, 53, 2, R.cyan.h, R.steel.h);

    // Layer 4: Sweeping billowing wind streaks across sky & sail
    d.line(4, 21, 34, 19, R.steel.h, 1);
    d.sweep(34, 16, 3, -1.2, 1.5, R.steel.h, 1);
    d.line(8, 29, 28, 28, R.cyan.h, 1);
    d.line(84, 22, 108, 20, R.steel.h, 1);
    d.sweep(108, 17, 3, -1.2, 1.5, R.cyan.h, 1);
    d.line(136, 15, 156, 14, R.steel.h, 1);
  },

  '48': function (d) {
    var R = d.R;

    // Layer 1: Warm illuminated golden theater projector screen
    d.sky(R.amber.s, R.amber.b, R.gold.b);
    d.box(22, 6, 116, 56, R.gold.b, R.gold.h, R.amber.b, R.amber.o);
    d.rect(24, 8, 112, 52, R.gold.h);
    d.dither(24, 8, 112, 12, R.amber.b, R.gold.h);
    d.dither(24, 48, 112, 12, R.gold.h, R.amber.b);
    d.glow(80, 33, 46, R.steel.h, 0.38);

    // Layer 3: Sharp Dark Pixel Shadow Puppet (Winged Mythic Bird/Rabbit) on Screen
    d.line(54, 34, 46, 61, R.slate.b, 1);
    d.line(80, 42, 80, 61, R.slate.b, 2);
    d.line(106, 34, 114, 61, R.slate.b, 1);

    // Left outstretched scalloped shadow wing
    d.poly([
      [75, 31], [62, 22], [44, 14], [36, 20], [43, 24],
      [38, 28], [46, 31], [43, 36], [56, 36], [72, 38]
    ], R.slate.o);

    // Right outstretched scalloped shadow wing
    d.poly([
      [85, 31], [98, 22], [116, 14], [124, 20], [117, 24],
      [122, 28], [114, 31], [117, 36], [104, 36], [88, 38]
    ], R.slate.o);

    // Sculpted central body, fanned tail & expressive long-eared head
    d.poly([
      [74, 26], [86, 26], [88, 42], [93, 52], [84, 50],
      [80, 55], [76, 50], [67, 52], [72, 42]
    ], R.slate.o);
    d.disc(80, 23, 7, R.slate.o, R.slate.o, null, null);
    d.poly([[76, 18], [71, 9], [76, 11], [79, 17]], R.slate.o);
    d.poly([[84, 18], [89, 9], [84, 11], [81, 17]], R.slate.o);
    d.line(44, 16, 62, 24, R.violet.o, 1);
    d.line(116, 16, 98, 24, R.violet.o, 1);

    // Glowing golden eye cutouts inside puppet head
    d.rect(77, 21, 2, 2, R.gold.h);
    d.rect(81, 21, 2, 2, R.gold.h);
    d.rect(78, 21, 1, 1, R.steel.h);
    d.rect(82, 21, 1, 1, R.steel.h);

    // 3 Glowing Articulated Joint Rings (Cyan left wing, Coral center, Mint right wing)
    d.glow(58, 29, 9, R.cyan.b, 0.55);
    d.ring(58, 29, 5, R.cyan.b, 2);
    d.ring(58, 29, 5, R.cyan.h, 1);
    d.disc(58, 29, 2, R.steel.h, R.cyan.o, null, null);
    d.sweep(58, 29, 9, 2.2, 4.1, R.cyan.b, 1);

    d.glow(80, 35, 10, R.coral.b, 0.55);
    d.ring(80, 35, 5, R.coral.b, 2);
    d.ring(80, 35, 5, R.coral.h, 1);
    d.disc(80, 35, 2, R.steel.h, R.coral.o, null, null);
    d.sweep(80, 35, 9, 0.5, 2.6, R.coral.b, 1);

    d.glow(102, 29, 9, R.mint.b, 0.55);
    d.ring(102, 29, 5, R.mint.b, 2);
    d.ring(102, 29, 5, R.mint.h, 1);
    d.disc(102, 29, 2, R.steel.h, R.mint.o, null, null);
    d.sweep(102, 29, 9, -1.0, 0.9, R.mint.b, 1);

    // Layer 2: Deep Crimson Velvet Theater Curtains framing left, right & top
    d.poly([[0, 0], [30, 0], [24, 34], [29, 62], [0, 62]], R.coral.o);
    d.poly([[0, 0], [27, 0], [21, 34], [26, 62], [0, 62]], R.coral.s);
    for (var lx = 3; lx <= 21; lx += 6) {
      d.rect(lx, 4, 3, 56, R.coral.b);
      d.rect(lx, 4, 1, 56, R.coral.h);
    }
    d.box(16, 33, 9, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    d.poly([[160, 0], [130, 0], [136, 34], [131, 62], [160, 62]], R.coral.o);
    d.poly([[160, 0], [133, 0], [139, 34], [134, 62], [160, 62]], R.coral.s);
    for (var rx = 136; rx <= 154; rx += 6) {
      d.rect(rx, 4, 3, 56, R.coral.b);
      d.rect(rx, 4, 1, 56, R.coral.h);
    }
    d.box(135, 33, 9, 4, R.gold.b, R.gold.h, R.gold.s, R.gold.o);

    for (var vx = 24; vx <= 128; vx += 26) {
      d.oval(vx + 13, 3, 15, 7, R.coral.o);
      d.oval(vx + 13, 2, 14, 6, R.coral.s);
      d.oval(vx + 13, 1, 11, 4, R.coral.b);
      d.sweep(vx + 13, 2, 12, 0.25, 2.88, R.gold.b, 1);
    }

    // Polished dark wood theater stage sill & warm footlights
    d.box(0, 60, 160, 12, R.amber.o, R.gold.s, R.slate.o, R.slate.o);
    d.rect(0, 61, 160, 1, R.gold.b);
    var flXs = [44, 80, 116];
    for (var fi = 0; fi < flXs.length; fi++) {
      d.glow(flXs[fi], 63, 10, R.gold.b, 0.4);
      d.box(flXs[fi] - 4, 62, 8, 5, R.steel.s, R.gold.h, R.slate.o, R.slate.o);
      d.rect(flXs[fi] - 2, 62, 4, 2, R.steel.h);
    }

    // Layer 4: Floating projector dust sparkles
    d.spark(40, 44, 2, R.steel.h, R.steel.h);
    d.spark(120, 44, 2, R.steel.h, R.steel.h);
    d.spark(58, 29, 2, R.cyan.h, R.steel.h);
    d.spark(102, 29, 2, R.mint.h, R.steel.h);
  },

  '49': function (d) {
    var R = d.R;

    // Layer 1: Top-down night cyber city grid
    d.sky(R.slate.o, '#14132E', R.slate.o);
    for (var sx = 8; sx < d.W; sx += 12) {
      d.rect(sx, 0, 1, d.H, '#1C1B3D');
    }
    for (var sy = 6; sy < d.H; sy += 10) {
      d.rect(0, sy, d.W, 1, '#1C1B3D');
    }

    // Layer 2A: Glowing Energy Conduits radiating from central reactor (80,36) to 4 districts
    function drawConduit(pts, ramp, active) {
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i];
        var b = pts[i + 1];
        d.line(a[0], a[1], b[0], b[1], R.slate.b, 5);
        d.line(a[0], a[1], b[0], b[1], active ? ramp.b : R.coral.s, 3);
        d.line(a[0], a[1], b[0], b[1], active ? ramp.h : R.coral.h, 1);
      }
    }

    drawConduit([[80, 36], [58, 36], [58, 18], [46, 18]], R.cyan, true);
    drawConduit([[80, 36], [58, 36], [58, 54], [46, 54]], R.mint, true);
    drawConduit([[80, 36], [102, 36], [102, 18], [114, 18]], R.gold, true);
    drawConduit([[80, 36], [102, 36], [102, 54], [114, 54]], R.coral, false);

    // Layer 2B: 4 Glowing Pixel City Districts (3 brightly lit, 1 sparking crimson overload!)
    // District 1: Top-Left Cyan Tech District
    d.glow(28, 17, 24, R.cyan.b, 0.38);
    d.panel(8, 5, 42, 24, R.slate.s, R.cyan.s, R.cyan.b);
    d.box(12, 8, 12, 10, R.cyan.s, R.cyan.h, R.cyan.o, R.slate.o);
    d.box(26, 7, 10, 12, R.cyan.b, R.cyan.h, R.cyan.s, R.slate.o);
    d.box(38, 10, 9, 15, R.cyan.s, R.cyan.b, R.cyan.o, R.slate.o);
    d.box(13, 20, 20, 7, R.slate.b, R.cyan.b, R.slate.o, R.slate.o);
    d.rect(29, 10, 4, 2, R.steel.h);
    d.rect(15, 11, 3, 2, R.cyan.h);
    d.rect(40, 13, 4, 2, R.cyan.h);

    // District 2: Bottom-Left Mint Bio-Energy District
    d.glow(28, 55, 24, R.mint.b, 0.38);
    d.panel(8, 43, 42, 24, R.slate.s, R.mint.s, R.mint.b);
    d.disc(19, 55, 7, R.mint.b, R.mint.o, R.mint.h, R.mint.s);
    d.disc(19, 55, 3, R.mint.h, null, R.steel.h, null);
    d.box(29, 46, 17, 8, R.mint.s, R.mint.h, R.mint.o, R.slate.o);
    d.box(29, 56, 15, 8, R.mint.b, R.mint.h, R.mint.s, R.slate.o);
    d.rect(32, 48, 4, 2, R.steel.h);
    d.rect(32, 58, 5, 2, R.steel.h);

    // District 3: Top-Right Gold Downtown District
    d.glow(132, 17, 24, R.gold.b, 0.38);
    d.panel(110, 5, 42, 24, R.slate.s, R.gold.s, R.gold.b);
    d.box(114, 8, 11, 17, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.box(127, 7, 12, 11, R.amber.b, R.gold.h, R.amber.s, R.amber.o);
    d.box(141, 10, 8, 16, R.gold.s, R.gold.h, R.gold.o, R.slate.o);
    d.box(127, 20, 12, 6, R.gold.b, R.gold.h, R.gold.s, R.gold.o);
    d.rect(117, 11, 4, 2, R.steel.h);
    d.rect(131, 10, 4, 2, R.steel.h);

    // District 4: Bottom-Right Sparking Crimson OVERLOAD District
    d.glow(132, 55, 26, R.coral.b, 0.52);
    d.panel(110, 43, 42, 24, '#240E24', R.coral.b, R.coral.h);
    d.box(114, 46, 12, 10, R.slate.b, R.coral.b, R.slate.o, R.coral.o);
    d.box(129, 47, 18, 15, R.coral.s, R.coral.h, R.coral.o, R.slate.o);
    d.box(114, 58, 13, 6, R.slate.s, R.coral.s, R.slate.o, R.coral.o);
    d.line(102, 54, 110, 49, R.gold.h, 1);
    d.line(110, 49, 116, 56, R.coral.h, 2);
    d.line(116, 56, 126, 48, R.steel.h, 1);
    d.line(126, 48, 136, 56, R.coral.h, 2);
    d.flame(136, 52, 2);
    d.spark(114, 48, 3, R.coral.h, R.steel.h);
    d.spark(144, 47, 3, R.gold.b, R.steel.h);

    // Layer 3: Blazing Golden Central Power Reactor
    d.shadow(80, 44, 20, 7);
    d.glow(80, 36, 26, R.gold.b, 0.65);

    d.poly([
      [71, 20], [89, 20], [97, 28], [97, 44],
      [89, 52], [71, 52], [63, 44], [63, 28]
    ], R.slate.o);
    d.poly([
      [72, 21], [88, 21], [95, 28], [95, 44],
      [88, 51], [72, 51], [65, 44], [65, 28]
    ], R.steel.s);
    d.line(72, 21, 88, 21, R.steel.h, 1);
    d.line(65, 28, 72, 21, R.steel.h, 1);
    d.line(65, 28, 65, 44, R.steel.b, 1);

    var pyls = [[69, 25], [91, 25], [69, 47], [91, 47]];
    for (var pi = 0; pi < pyls.length; pi++) {
      d.disc(pyls[pi][0], pyls[pi][1], 3, R.gold.b, R.gold.o, R.gold.h, R.gold.s);
    }

    d.ring(80, 36, 11, R.gold.b, 2);
    d.disc(80, 36, 8, R.amber.b, R.gold.o, R.gold.h, R.amber.s);
    d.gem(80, 36, 6, R.gold);
    d.rect(79, 35, 2, 2, R.steel.h);

    // Layer 4: Energy pulse packets racing along healthy conduits + overload sparks
    d.spark(58, 26, 2, R.cyan.h, R.steel.h);
    d.spark(58, 46, 2, R.mint.h, R.steel.h);
    d.spark(102, 26, 2, R.gold.h, R.steel.h);
    d.spark(102, 46, 3, R.coral.h, R.gold.h);
    d.spark(80, 16, 2, R.gold.h, R.steel.h);
  },

  '50': function (d) {
    var R = d.R;

    // Layer 1: Pitch-dark subterranean sonar cavern
    d.sky('#0A0818', R.slate.o, '#0E0B22');

    // Layer 2: Concentric expanding violet & cyan pixel-staircase sonar rings
    var ex = 44;
    var ey = 40;
    d.glow(ex, ey, 26, R.cyan.b, 0.35);
    d.glow(ex, ey, 44, R.violet.b, 0.22);

    d.ring(ex, ey, 14, R.cyan.h, 1);
    d.ring(ex, ey, 26, R.cyan.b, 2);
    d.ring(ex, ey, 40, R.violet.b, 2);
    d.ring(ex, ey, 56, R.cyan.s, 1);
    d.ring(ex, ey, 72, R.violet.s, 1);
    d.ring(ex, ey, 88, R.violet.o, 1);

    // Layer 3A: Crisp Stone Maze Walls revealed by the sonar rings
    function mazeWall(x, y, w, h, rimCol, sideRim) {
      d.box(x, y, w, h, R.slate.s, R.slate.b, '#090716', '#090716');
      for (var my = y + 5; my < y + h - 2; my += 5) {
        d.rect(x + 2, my, w - 4, 1, R.slate.o);
      }
      if (rimCol) {
        if (sideRim === 'bottom') d.rect(x + 1, y + h - 2, w - 2, 2, rimCol);
        else if (sideRim === 'top') d.rect(x + 1, y + 1, w - 2, 2, rimCol);
        else if (sideRim === 'left') d.rect(x + 1, y + 1, 2, h - 2, rimCol);
        else if (sideRim === 'right') d.rect(x + w - 3, y + 1, 2, h - 2, rimCol);
        else {
          d.rect(x + 1, y + 1, w - 2, 1, rimCol);
          d.rect(x + 1, y + 1, 1, h - 2, rimCol);
        }
      }
    }

    // Outer cavern maze borders
    mazeWall(0, 0, 160, 8, R.violet.b, 'bottom');
    mazeWall(0, 64, 160, 8, R.violet.s, 'top');
    mazeWall(0, 8, 12, 56, R.cyan.s, 'right');
    mazeWall(148, 8, 12, 56, R.violet.s, 'left');

    // Interior maze corridors
    mazeWall(26, 8, 10, 18, R.cyan.b, 'bottom');
    mazeWall(64, 8, 10, 26, R.cyan.h, 'left');
    mazeWall(64, 48, 10, 16, R.cyan.b, 'left');
    mazeWall(90, 20, 10, 32, R.violet.b, 'left');
    mazeWall(100, 34, 48, 8, R.violet.h, 'top');
    d.rect(101, 40, 46, 1, R.coral.s);
    mazeWall(22, 52, 28, 12, R.cyan.b, 'top');

    // Layer 3B: Glowing Explorer emitting sonar ping
    d.hero(ex, ey, 2, R.cyan.b, R.gold.h);
    d.glow(ex + 9, ey - 3, 7, R.cyan.h, 0.55);
    d.disc(ex + 9, ey - 3, 2, R.steel.h, R.cyan.b, null, null);
    d.spark(ex + 9, ey - 3, 3, R.cyan.h, R.steel.h);

    // Layer 3C: Blazing Golden Crystal Goal (upper-right alcove)
    var gx = 124;
    var gy = 21;
    d.glow(gx, gy, 18, R.gold.b, 0.6);
    d.shadow(gx, gy + 9, 8, 2);
    d.gem(gx, gy, 8, R.gold);
    d.ring(gx, gy, 11, R.gold.h, 1);
    d.spark(gx, gy - 9, 2, R.gold.h, R.steel.h);
    d.spark(gx + 10, gy, 2, R.gold.b, R.steel.h);

    // Layer 3D: Red Fake Echo Trap (lower-right dead-end)
    var tx = 124;
    var ty = 53;
    d.glow(tx, ty, 15, R.coral.b, 0.5);
    d.ring(tx, ty, 10, R.coral.b, 1);
    d.ring(tx, ty, 15, R.coral.s, 1);
    d.skull(tx, ty, 1);
    d.rect(tx - 2, ty - 1, 1, 1, R.coral.h);
    d.rect(tx + 1, ty - 1, 1, 1, R.coral.h);
    d.spark(tx - 11, ty - 4, 2, R.coral.b, R.coral.h);
    d.spark(tx + 11, ty + 3, 2, R.coral.b, R.gold.h);

    // Layer 4: Crisp sonar-ping contact glints where rings hit stone maze corners
    d.spark(64, 24, 2, R.cyan.h, R.steel.h);
    d.spark(64, 52, 2, R.cyan.h, R.steel.h);
    d.spark(90, 26, 2, R.violet.h, R.steel.h);
    d.spark(34, 26, 2, R.cyan.b, R.steel.h);
  }
};

    if (typeof SCENES_PART === 'object') {
      Object.keys(SCENES_PART).forEach(function (k) { SCENES[k] = SCENES_PART[k]; });
    }
  })();

  function getBakedCover(numStr) {
    var key = String(numStr || '01').padStart(2, '0');
    if (coverCache[key]) return coverCache[key];
    if (typeof document === 'undefined' || !document.createElement) return null;
    var cv = document.createElement('canvas');
    cv.width = CW;
    cv.height = CH;
    var c = cv.getContext('2d');
    if (!c) return null;
    c.imageSmoothingEnabled = false;
    var d = makeDSL(c);
    var fn = SCENES[key] || SCENES['01'];
    if (fn) fn(d);
    // Crisp 1px selective inner top-left rim highlight & bottom-right crease
    c.fillStyle = '#FFFBE6';
    c.fillRect(0, 0, CW, 1);
    c.fillStyle = '#121024';
    c.fillRect(0, CH - 1, CW, 1);
    coverCache[key] = cv;
    return cv;
  }

  function renderCover(ctx, numStr, ox, oy, w, h) {
    var key = String(numStr || '01').padStart(2, '0');
    var rx = Math.round(ox || 0);
    var ry = Math.round(oy || 0);
    var rw = Math.round(w || CW);
    var rh = Math.round(h || CH);
    ctx.imageSmoothingEnabled = false;
    var baked = getBakedCover(key);
    if (baked) {
      ctx.drawImage(baked, rx, ry, rw, rh);
      return true;
    }
    var fn = SCENES[key] || SCENES['01'];
    if (fn) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.scale(rw / CW, rh / CH);
      fn(makeDSL(ctx));
      ctx.restore();
      return true;
    }
    return false;
  }

  window.LemonCovers = {
    WIDTH: CW,
    HEIGHT: CH,
    SCENES: SCENES,
    getBakedCover: getBakedCover,
    renderCover: renderCover
  };
})();
