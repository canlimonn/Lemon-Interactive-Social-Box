/* Lemon Interactive - Social Box
 * Mini Game 48: Gölge Kuklası (Parti - Sahne Perdesi Gölge Tiyatrosu)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'golge-kuklasi';
  var GAME_NUMBER = '48';
  var GAME_TITLE = 'G\u00f6lge Kuklas\u0131';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#FFE600';
  var GAME_RULE = '3 eklemli piksel kukla kollar\u0131n\u0131 s\u00fcr\u00fckleyip hedef g\u00f6lgeye oturt!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Strict layout bounds inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var STAGE_X = 10;
  var STAGE_Y = 74;
  var STAGE_W = 340;
  var STAGE_H = 434;

  // Bright yellow projector screen inside theater curtains
  var SCREEN_X = 30;
  var SCREEN_Y = 102;
  var SCREEN_W = 300;
  var SCREEN_H = 318;

  // Bottom 4-player live scoreboard cards (y: 514..626)
  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Puppet rig geometry centered on projector screen
  var RIG_X = 180;
  var RIG_Y = 294;
  var PIVOTS = [
    { x: RIG_X - 24, y: RIG_Y - 8 },  // 0: SOL EKLEM
    { x: RIG_X,      y: RIG_Y - 38 }, // 1: BAS/GOVDE
    { x: RIG_X + 24, y: RIG_Y - 8 }   // 2: SAG EKLEM
  ];
  var LIMB_LEN = [84, 90, 84];
  var ANGLE_MIN = [-1.15, -1.10, -1.15];
  var ANGLE_MAX = [1.45, 1.10, 1.45];

  var JOINT_COLORS = ['#00F0FF', '#FF3366', '#00FF9D'];
  var JOINT_DARK = ['#08495C', '#6E102C', '#0A593B'];
  var JOINT_LABELS = ['SOL', 'BA\u015e', 'SA\u011e'];
  var JOINT_SHORT = ['L', 'B', 'R'];

  var MATCH_THRESHOLD = 0.88;
  var ANGLE_TOLERANCE_SPAN = 1.50; // avg error <= 0.18 rad (~10.3 deg) reaches 88%
  var BASE_POINTS = 28;
  var COMBO_WINDOW = 6.5;

  var HANDLE_VISUAL_R = 19;
  var HANDLE_HIT_R = 46; // generous >=44x44 mobile touch target

  var SEAT_FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // 8 distinct shadow puppet poses: [leftAngle, headAngle, rightAngle]
  // leftAngle: 0=left, +up, -down
  // headAngle: 0=up, -left, +right
  // rightAngle: 0=right, +up, -down
  var POSES = [
    {
      id: 'tavsan',
      name: 'TAV\u015eAN',
      angles: [1.22, 0.28, 1.18],
      hint: 'Uzun kulaklar yukar\u0131!'
    },
    {
      id: 'kus',
      name: 'KU\u015e',
      angles: [0.12, 0.65, 0.18],
      hint: 'Kanatlar\u0131 a\u00e7, u\u00e7u\u015fa ge\u00e7!'
    },
    {
      id: 'robot',
      name: 'ROBOT',
      angles: [0.88, 0.0, -0.78],
      hint: 'Sol selam, sa\u011f a\u015fa\u011f\u0131!'
    },
    {
      id: 'yengec',
      name: 'YENGE\u00c7',
      angles: [-0.45, -0.68, -0.38],
      hint: 'K\u0131ska\u00e7lar yanlara!'
    },
    {
      id: 'kartal',
      name: 'KARTAL',
      angles: [0.95, 0.72, -0.25],
      hint: 'S\u00fcz\u00fclen keskin kanat!'
    },
    {
      id: 'kedi',
      name: 'KED\u0130',
      angles: [-0.82, -0.52, 0.98],
      hint: 'Sa\u011f pati yukar\u0131da!'
    },
    {
      id: 'geyik',
      name: 'GEY\u0130K',
      angles: [0.68, -0.10, 0.75],
      hint: 'Boynuzlar\u0131 g\u00f6ster!'
    },
    {
      id: 'kupa',
      name: 'KUPA',
      angles: [-0.96, 0.0, -0.96],
      hint: '\u015eampiyonluk kupas\u0131!'
    }
  ];

  // Safe helpers for LemonBox & PixelArt global functions
  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
  }

  function getPA() {
    return (typeof window !== 'undefined' && window.PixelArt) ? window.PixelArt : null;
  }

  function pxFillCircle(ctx, cx, cy, r, fillCol, outlineCol, rimCol) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(1, Math.round(r));
    if (PA && typeof PA.fillPixelCircle === 'function') {
      PA.fillPixelCircle(ctx, rx, ry, rr, fillCol, outlineCol, rimCol);
      return;
    }
    var s = 2;
    var gr = Math.max(1, Math.round(rr / s));
    var r2 = gr * gr + Math.floor(gr * 0.4);
    var gx = Math.round(rx / s);
    var gy = Math.round(ry / s);
    ctx.fillStyle = fillCol || '#FFE45E';
    for (var dy = -gr; dy <= gr; dy++) {
      var mx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      ctx.fillRect((gx - mx) * s, (gy + dy) * s, (mx * 2 + 1) * s, s);
    }
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thick) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(1, Math.round(r));
    var t = Math.max(2, Math.round(thick || 2));
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, rx, ry, rr, col, t);
      return;
    }
    var s = 2;
    var steps = Math.max(16, Math.round((Math.PI * 2 * rr) / s));
    var half = Math.floor(t / 2);
    ctx.fillStyle = col || '#FFE600';
    for (var i = 0; i < steps; i++) {
      var a = (Math.PI * 2 * i) / steps;
      var pxX = Math.round((rx + Math.cos(a) * rr) / s) * s;
      var pxY = Math.round((ry + Math.sin(a) * rr) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxArc(ctx, cx, cy, r, startAng, endAng, col, thick) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(1, Math.round(r));
    var t = Math.max(2, Math.round(thick || 2));
    if (PA && typeof PA.drawPixelArc === 'function') {
      PA.drawPixelArc(ctx, rx, ry, rr, startAng, endAng, col, t);
      return;
    }
    var s = 2;
    var steps = Math.max(6, Math.ceil((Math.abs(endAng - startAng) * rr) / s));
    var half = Math.floor(t / 2);
    ctx.fillStyle = col || '#FFE600';
    for (var i = 0; i <= steps; i++) {
      var a = startAng + (endAng - startAng) * (i / steps);
      var pxX = Math.round((rx + Math.cos(a) * rr) / s) * s;
      var pxY = Math.round((ry + Math.sin(a) * rr) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxLine(ctx, x0, y0, x1, y1, col, thick) {
    var PA = getPA();
    var rx0 = Math.round(x0);
    var ry0 = Math.round(y0);
    var rx1 = Math.round(x1);
    var ry1 = Math.round(y1);
    var t = Math.max(2, Math.round(thick || 2));
    if (PA && typeof PA.drawPixelLine === 'function') {
      PA.drawPixelLine(ctx, rx0, ry0, rx1, ry1, col, t);
      return;
    }
    var s = 2;
    var dx = rx1 - rx0;
    var dy = ry1 - ry0;
    var steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / s));
    var half = Math.floor(t / 2);
    ctx.fillStyle = col || '#FFE600';
    for (var i = 0; i <= steps; i++) {
      var f = i / steps;
      var pxX = Math.round((rx0 + dx * f) / s) * s;
      var pxY = Math.round((ry0 + dy * f) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = getPA();
    var rx = Math.round(cx);
    var ry = Math.round(cy);
    var rr = Math.max(2, Math.round(r));
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, rx, ry, rr, col, density);
      return;
    }
    var s = 2;
    var gr = Math.max(1, Math.round(rr / s));
    var gx = Math.round(rx / s);
    var gy = Math.round(ry / s);
    ctx.fillStyle = col || '#FFE600';
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        var d = Math.sqrt(dx * dx + dy * dy) / gr;
        if (d < 0.55 || (d < 0.95 && ((dx + dy) & 1) === 0)) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    var PA = getPA();
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, Math.round(cx), Math.round(cy), Math.round(rx), Math.round(ry));
      return;
    }
    var s = 2;
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(2, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var PA = getPA();
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 3, ry + 3, Math.max(0, rw - 6), Math.max(0, rh - 6));
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 12) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      ctx.fillText(String(text), Math.round(x) + 2, Math.round(y) + 2);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 48484848;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function jointDir(jointIdx, angle) {
    if (jointIdx === 0) {
      return { x: -Math.cos(angle), y: -Math.sin(angle) };
    }
    if (jointIdx === 1) {
      return { x: Math.sin(angle), y: -Math.cos(angle) };
    }
    return { x: Math.cos(angle), y: -Math.sin(angle) };
  }

  function jointTip(jointIdx, angle, customLen) {
    var p = PIVOTS[jointIdx];
    var d = jointDir(jointIdx, angle);
    var len = customLen != null ? customLen : LIMB_LEN[jointIdx];
    return {
      x: p.x + d.x * len,
      y: p.y + d.y * len
    };
  }

  function angleFromPointer(jointIdx, x, y) {
    var p = PIVOTS[jointIdx];
    var dx = x - p.x;
    var dy = y - p.y;
    var raw = 0;
    if (jointIdx === 0) {
      raw = Math.atan2(-dy, -dx);
    } else if (jointIdx === 1) {
      raw = Math.atan2(dx, -dy);
    } else {
      raw = Math.atan2(-dy, dx);
    }
    return clamp(raw, ANGLE_MIN[jointIdx], ANGLE_MAX[jointIdx]);
  }

  function computeJointMatch(curAngle, targetAngle) {
    var diff = Math.abs(curAngle - targetAngle);
    return clamp(1 - diff / ANGLE_TOLERANCE_SPAN, 0, 1);
  }

  function computeMatchDetails(curAngles, targetAngles) {
    var m0 = computeJointMatch(curAngles[0], targetAngles[0]);
    var m1 = computeJointMatch(curAngles[1], targetAngles[1]);
    var m2 = computeJointMatch(curAngles[2], targetAngles[2]);
    var avg = (m0 + m1 + m2) / 3;
    return {
      joints: [m0, m1, m2],
      avg: avg,
      pct: Math.round(avg * 100)
    };
  }

  function distPointToSegment(px, py, ax, ay, bx, by) {
    var vx = bx - ax;
    var vy = by - ay;
    var wx = px - ax;
    var wy = py - ay;
    var c1 = vx * wx + vy * wy;
    if (c1 <= 0) return Math.hypot(px - ax, py - ay);
    var c2 = vx * vx + vy * vy;
    if (c2 <= c1) return Math.hypot(px - bx, py - by);
    var b = c1 / c2;
    var projX = ax + b * vx;
    var projY = ay + b * vy;
    return Math.hypot(px - projX, py - projY);
  }

  function getSpeedBonus(elapsed) {
    if (elapsed <= 2.4) return 10;
    if (elapsed <= 4.2) return 6;
    if (elapsed <= 6.2) return 3;
    return 0;
  }

  function getComboBonus(combo) {
    return Math.min(20, Math.max(0, combo - 1) * 4);
  }

  function buildPoseSequence(rng, count) {
    var seq = [];
    var bag = [];
    var lastIdx = -1;
    for (var n = 0; n < count; n++) {
      if (bag.length === 0) {
        for (var i = 0; i < POSES.length; i++) {
          bag.push(i);
        }
        for (var j = bag.length - 1; j > 0; j--) {
          var k = Math.floor(rng() * (j + 1));
          var tmp = bag[j];
          bag[j] = bag[k];
          bag[k] = tmp;
        }
        if (bag[0] === lastIdx && bag.length > 1) {
          var swap = bag[0];
          bag[0] = bag[1];
          bag[1] = swap;
        }
      }
      var picked = bag.shift();
      lastIdx = picked;
      seq.push(picked);
    }
    return seq;
  }

  function getNeutralAnglesAwayFrom(targetAngles) {
    var cand = [0.0, 0.0, 0.0];
    if (computeMatchDetails(cand, targetAngles).avg > 0.62) {
      cand = [
        targetAngles[0] > 0 ? -0.65 : 0.72,
        targetAngles[1] > 0 ? -0.55 : 0.55,
        targetAngles[2] > 0 ? -0.65 : 0.72
      ];
    }
    return cand;
  }

  // ------------------------------------------------------------------
  // PIXEL SHADOW SILHOUETTE RENDERER FOR ALL 8 POSES
  // Draws both semi-transparent Target Shadow and solid Player Puppet
  // ------------------------------------------------------------------
  function drawRotatedLimb(ctx, pivotX, pivotY, dirX, dirY, drawFn) {
    var screenAng = Math.atan2(dirY, dirX);
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(screenAng);
    drawFn(ctx);
    ctx.restore();
  }

  function fillPixRect(ctx, x, y, w, h) {
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawSilhouetteBody(ctx, poseId, angles, style) {
    var dL = jointDir(0, angles[0]);
    var dH = jointDir(1, angles[1]);
    var dR = jointDir(2, angles[2]);

    ctx.save();
    ctx.fillStyle = style.fill;
    if (style.stroke) {
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = style.lineWidth || 2;
    }

    // Central torso & theater pedestal mount
    fillPixRect(ctx, RIG_X - 24, RIG_Y - 38, 48, 52);
    fillPixRect(ctx, RIG_X - 18, RIG_Y + 12, 36, 22);
    fillPixRect(ctx, RIG_X - 28, RIG_Y - 26, 56, 30);

    // Subtle wooden support pole under puppet torso (theater shadow stick)
    fillPixRect(ctx, RIG_X - 4, RIG_Y + 32, 8, 92);

    // LEFT LIMB (drawn along +X in local rotated coordinates)
    drawRotatedLimb(ctx, PIVOTS[0].x, PIVOTS[0].y, dL.x, dL.y, function (c) {
      if (poseId === 'tavsan') {
        // Tall rabbit ear / paw silhouette
        fillPixRect(c, -4, -9, 54, 18);
        fillPixRect(c, 44, -12, 34, 24);
        fillPixRect(c, 74, -8, 14, 16);
      } else if (poseId === 'kus') {
        // Layered bird wing with feather notches
        fillPixRect(c, -4, -10, 48, 20);
        fillPixRect(c, 36, -15, 36, 26);
        fillPixRect(c, 64, -12, 22, 10);
        fillPixRect(c, 60, 0, 20, 8);
        fillPixRect(c, 52, 8, 16, 7);
      } else if (poseId === 'robot') {
        // Blocky robot arm + square pincer claw
        fillPixRect(c, -4, -9, 44, 18);
        fillPixRect(c, 38, -12, 24, 24);
        fillPixRect(c, 60, -14, 24, 8);
        fillPixRect(c, 60, 6, 24, 8);
      } else if (poseId === 'yengec') {
        // Heavy curved crab claw
        fillPixRect(c, -4, -8, 42, 16);
        fillPixRect(c, 34, -18, 32, 34);
        fillPixRect(c, 62, -18, 22, 11);
        fillPixRect(c, 64, 5, 20, 11);
      } else if (poseId === 'kartal') {
        // Wide dramatic eagle wing with spread primary feathers
        fillPixRect(c, -4, -13, 52, 26);
        fillPixRect(c, 44, -18, 28, 32);
        fillPixRect(c, 68, -18, 22, 7);
        fillPixRect(c, 70, -7, 22, 7);
        fillPixRect(c, 66, 4, 20, 7);
      } else if (poseId === 'kedi') {
        // Curled expressive cat tail on left
        fillPixRect(c, -4, -7, 46, 14);
        fillPixRect(c, 38, -10, 32, 15);
        fillPixRect(c, 64, -18, 16, 18);
      } else if (poseId === 'geyik') {
        // Forked branching antler
        fillPixRect(c, -4, -6, 62, 12);
        fillPixRect(c, 28, -22, 10, 20);
        fillPixRect(c, 48, -24, 10, 24);
        fillPixRect(c, 54, -8, 32, 10);
        fillPixRect(c, 68, -20, 10, 18);
      } else {
        // Kupa: ornate trophy handle
        fillPixRect(c, -4, -8, 52, 14);
        fillPixRect(c, 42, -18, 14, 34);
        fillPixRect(c, 52, -16, 28, 12);
        fillPixRect(c, 68, -8, 14, 22);
      }
    });

    // RIGHT LIMB
    drawRotatedLimb(ctx, PIVOTS[2].x, PIVOTS[2].y, dR.x, dR.y, function (c) {
      if (poseId === 'tavsan') {
        fillPixRect(c, -4, -9, 54, 18);
        fillPixRect(c, 44, -12, 34, 24);
        fillPixRect(c, 74, -8, 14, 16);
      } else if (poseId === 'kus') {
        fillPixRect(c, -4, -10, 48, 20);
        fillPixRect(c, 36, -15, 36, 26);
        fillPixRect(c, 64, -12, 22, 10);
        fillPixRect(c, 60, 0, 20, 8);
        fillPixRect(c, 52, 8, 16, 7);
      } else if (poseId === 'robot') {
        fillPixRect(c, -4, -9, 44, 18);
        fillPixRect(c, 38, -12, 24, 24);
        fillPixRect(c, 60, -14, 24, 8);
        fillPixRect(c, 60, 6, 24, 8);
      } else if (poseId === 'yengec') {
        fillPixRect(c, -4, -8, 42, 16);
        fillPixRect(c, 34, -18, 32, 34);
        fillPixRect(c, 62, -18, 22, 11);
        fillPixRect(c, 64, 5, 20, 11);
      } else if (poseId === 'kartal') {
        fillPixRect(c, -4, -13, 52, 26);
        fillPixRect(c, 44, -18, 28, 32);
        fillPixRect(c, 68, -18, 22, 7);
        fillPixRect(c, 70, -7, 22, 7);
        fillPixRect(c, 66, 4, 20, 7);
      } else if (poseId === 'kedi') {
        // Playful raised cat paw
        fillPixRect(c, -4, -8, 56, 16);
        fillPixRect(c, 48, -13, 28, 26);
        fillPixRect(c, 72, -11, 10, 7);
        fillPixRect(c, 72, 4, 10, 7);
      } else if (poseId === 'geyik') {
        // Mirror branching antler
        fillPixRect(c, -4, -6, 62, 12);
        fillPixRect(c, 28, 2, 10, 20);
        fillPixRect(c, 48, 0, 10, 24);
        fillPixRect(c, 54, -2, 32, 10);
        fillPixRect(c, 68, 2, 10, 18);
      } else {
        // Kupa: mirror ornate trophy handle
        fillPixRect(c, -4, -6, 52, 14);
        fillPixRect(c, 42, -16, 14, 34);
        fillPixRect(c, 52, 4, 28, 12);
        fillPixRect(c, 68, -14, 14, 22);
      }
    });

    // HEAD / CENTRAL LIMB (along +X in local rotated coordinates)
    drawRotatedLimb(ctx, PIVOTS[1].x, PIVOTS[1].y, dH.x, dH.y, function (c) {
      if (poseId === 'tavsan') {
        // Neck + round bunny head + cute nose
        fillPixRect(c, -4, -12, 46, 24);
        fillPixRect(c, 36, -20, 42, 40);
        fillPixRect(c, 74, -10, 14, 20);
        fillPixRect(c, 58, -26, 14, 10);
      } else if (poseId === 'kus') {
        // Bird neck + sleek head + pointed beak
        fillPixRect(c, -4, -10, 44, 20);
        fillPixRect(c, 34, -16, 36, 32);
        fillPixRect(c, 68, -6, 24, 12);
        fillPixRect(c, 50, -24, 14, 10);
      } else if (poseId === 'robot') {
        // Square robot head + antenna mast
        fillPixRect(c, -4, -12, 30, 24);
        fillPixRect(c, 22, -24, 44, 48);
        fillPixRect(c, 66, -4, 22, 8);
        fillPixRect(c, 82, -9, 10, 18);
      } else if (poseId === 'yengec') {
        // Wide crab shell + twin eyestalks
        fillPixRect(c, -4, -22, 48, 44);
        fillPixRect(c, 40, -28, 22, 56);
        fillPixRect(c, 60, -20, 24, 9);
        fillPixRect(c, 60, 11, 24, 9);
      } else if (poseId === 'kartal') {
        // Noble eagle head + hooked beak + crest feathers
        fillPixRect(c, -4, -12, 44, 24);
        fillPixRect(c, 36, -18, 34, 34);
        fillPixRect(c, 68, -8, 20, 14);
        fillPixRect(c, 78, 2, 12, 12);
        fillPixRect(c, 44, -26, 18, 10);
      } else if (poseId === 'kedi') {
        // Cat head with twin pointed pixel ears & whiskers
        fillPixRect(c, -4, -11, 40, 22);
        fillPixRect(c, 30, -20, 42, 40);
        fillPixRect(c, 56, -28, 20, 12);
        fillPixRect(c, 56, 16, 20, 12);
        fillPixRect(c, 70, -10, 14, 20);
      } else if (poseId === 'geyik') {
        // Slender deer neck + elongated head + ears
        fillPixRect(c, -4, -9, 54, 18);
        fillPixRect(c, 44, -15, 36, 30);
        fillPixRect(c, 76, -8, 16, 16);
        fillPixRect(c, 48, -26, 12, 14);
        fillPixRect(c, 48, 12, 12, 14);
      } else {
        // Kupa: gleaming chalice cup + 3-point crown rim
        fillPixRect(c, -4, -10, 36, 20);
        fillPixRect(c, 28, -26, 40, 52);
        fillPixRect(c, 66, -30, 14, 60);
        fillPixRect(c, 78, -26, 14, 12);
        fillPixRect(c, 78, -6, 16, 12);
        fillPixRect(c, 78, 14, 14, 12);
      }
    });

    // Optional bright pixel eyes/emblem on solid puppet head so it feels alive
    if (style.eyeColor) {
      drawRotatedLimb(ctx, PIVOTS[1].x, PIVOTS[1].y, dH.x, dH.y, function (c) {
        c.fillStyle = style.eyeColor;
        if (poseId === 'robot') {
          fillPixRect(c, 40, -14, 8, 28);
        } else if (poseId === 'kupa') {
          fillPixRect(c, 44, -8, 14, 16);
        } else {
          fillPixRect(c, 50, -9, 6, 6);
          fillPixRect(c, 50, 3, 6, 6);
        }
      });
    }

    // Optional crisp outline pass (for target shadow guide)
    if (style.outlineDash) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = style.outlineDash;
      ctx.lineWidth = 2;
      for (var i = 0; i < 3; i++) {
        var tip = jointTip(i, angles[i]);
        ctx.beginPath();
        ctx.moveTo(PIVOTS[i].x, PIVOTS[i].y);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  // ------------------------------------------------------------------
  // REGISTER GAME WITH LEMONBOX
  // ------------------------------------------------------------------
  var LBRef = getLB();
  if (typeof LBRef.registerGame !== 'function') {
    return;
  }

  LBRef.registerGame({
    id: GAME_ID,
    number: GAME_NUMBER,
    title: GAME_TITLE,
    genre: GAME_GENRE,
    category: GAME_CATEGORY,
    duration: GAME_DURATION,
    turnBased: false,
    totalRounds: 0,
    accent: GAME_ACCENT,
    ruleText: GAME_RULE,

    create: function (api) {
      var rng = (api && typeof api.rng === 'function')
        ? api.rng
        : createSeededRng(api && api.seed ? api.seed : 480048);

      var poseSequence = buildPoseSequence(rng, 120);
      var started = false;
      var destroyed = false;
      var animTime = 0;
      var timeLeft = (api && typeof api.duration === 'number') ? api.duration : GAME_DURATION;

      // Build normalized player records
      var rawPlayers = (api && Array.isArray(api.players) && api.players.length > 0)
        ? api.players
        : [{ id: 'local', name: 'Oyuncu', avatarId: 0, color: '#FFE600', isBot: false, difficulty: 'normal' }];

      var localId = (api && api.localPlayerId != null) ? api.localPlayerId : rawPlayers[0].id;

      var players = [];
      for (var i = 0; i < rawPlayers.length && i < 4; i++) {
        var rp = rawPlayers[i];
        var diff = String(rp.difficulty || 'normal').toLowerCase();
        var firstPose = POSES[poseSequence[0]];
        var initAngles = getNeutralAnglesAwayFrom(firstPose.angles);

        // Configure smart bot speeds & reaction cadence by difficulty (human-like 1-finger pacing)
        var botSpeed = 0.42;
        var botPause = 0.75;
        var botJitter = 0.08;
        if (diff === 'easy' || diff === 'kolay') {
          botSpeed = 0.27 + rng() * 0.07;
          botPause = 0.95 + rng() * 0.45;
          botJitter = 0.14;
        } else if (diff === 'hard' || diff === 'zor') {
          botSpeed = 0.54 + rng() * 0.10;
          botPause = 0.42 + rng() * 0.24;
          botJitter = 0.03;
        } else {
          botSpeed = 0.37 + rng() * 0.09;
          botPause = 0.68 + rng() * 0.30;
          botJitter = 0.07;
        }

        var initMatch = computeMatchDetails(initAngles, firstPose.angles);

        players.push({
          id: rp.id,
          name: String(rp.name || ('Oyuncu ' + (i + 1))),
          avatarId: Number.isInteger(rp.avatarId) ? rp.avatarId : i,
          color: rp.color || SEAT_FALLBACK_COLORS[i % SEAT_FALLBACK_COLORS.length],
          isBot: Boolean(rp.isBot),
          isLocal: rp.id === localId,
          difficulty: diff,
          score: 0,
          solved: 0,
          combo: 0,
          poseIndex: 0,
          angles: [initAngles[0], initAngles[1], initAngles[2]],
          matchPct: initMatch.pct,
          poseElapsed: 0,
          lockFlash: 0,
          // Bot internal brain state
          botSpeed: botSpeed,
          botPauseBase: botPause,
          botThinkTimer: botPause * 0.7,
          botJitter: botJitter,
          botNoisePhase: rng() * Math.PI * 2,
          botFocusJoint: Math.floor(rng() * 3),
          botLastSyncedPct: initMatch.pct
        });
      }

      // Local interaction state
      var activeJoint = -1; // -1 none, 0 left, 1 head, 2 right
      var selectedJoint = 0; // for keyboard control
      var pointerDown = false;
      var hasDraggedOnce = false;
      var keysHeld = {};
      var jointWasHigh = [false, false, false];

      // Visual juicy feedback state
      var goldenFlashTimer = 0;
      var goldenGhostPoseId = null;
      var goldenGhostAngles = null;
      var lastLockBannerText = '';
      var lastLockBannerTimer = 0;
      var sparkles = [];
      var dustMotes = [];
      for (var m = 0; m < 16; m++) {
        dustMotes.push({
          x: SCREEN_X + 12 + rng() * (SCREEN_W - 24),
          y: SCREEN_Y + 12 + rng() * (SCREEN_H - 24),
          vx: (rng() - 0.5) * 10,
          vy: -4 - rng() * 8,
          size: rng() > 0.6 ? 3 : 2,
          alpha: 0.16 + rng() * 0.28
        });
      }

      // Network throttling
      var netBroadcastAccum = 0;
      var clientProgressAccum = 0;

      function findPlayer(pid) {
        for (var k = 0; k < players.length; k++) {
          if (players[k].id === pid) return players[k];
        }
        return null;
      }

      function getLocalPlayer() {
        return findPlayer(localId) || players[0];
      }

      function getPoseForPlayer(p) {
        var idx = poseSequence[p.poseIndex % poseSequence.length];
        return POSES[idx];
      }

      function spawnGoldenSparkles(cx, cy, count) {
        for (var s = 0; s < count; s++) {
          var ang = (Math.PI * 2 * s) / count + (rng() - 0.5) * 0.4;
          var spd = 45 + rng() * 120;
          sparkles.push({
            x: cx + (rng() - 0.5) * 30,
            y: cy + (rng() - 0.5) * 30,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 20,
            life: 0.45 + rng() * 0.45,
            maxLife: 0.9,
            size: rng() > 0.4 ? 5 : 3,
            color: rng() > 0.35 ? '#FFE600' : (rng() > 0.5 ? '#FFFFFF' : '#00FF9D')
          });
        }
      }

      function syncHostScore(p) {
        if (api && typeof api.setScore === 'function') {
          api.setScore(p.id, p.score);
        }
      }

      function broadcastHostSnapshot() {
        if (!api || !api.isHost || typeof api.broadcastPublic !== 'function') return;
        var list = [];
        for (var k = 0; k < players.length; k++) {
          var pl = players[k];
          list.push({
            id: pl.id,
            s: pl.score,
            v: pl.solved,
            c: pl.combo,
            m: pl.matchPct,
            p: pl.poseIndex,
            f: pl.lockFlash > 0.1 ? 1 : 0
          });
        }
        api.broadcastPublic({ type: 'snap', players: list });
      }

      function completePoseForPlayer(p, isLocalFeedback, overrideElapsed) {
        var finishedPose = getPoseForPlayer(p);
        var elapsed = overrideElapsed != null ? overrideElapsed : p.poseElapsed;

        if (elapsed <= COMBO_WINDOW) {
          p.combo = p.combo + 1;
        } else {
          p.combo = 1;
        }

        var speedBonus = getSpeedBonus(elapsed);
        var comboBonus = getComboBonus(p.combo);
        var totalPts = BASE_POINTS + speedBonus + comboBonus;

        p.solved += 1;
        p.poseIndex += 1;
        p.poseElapsed = 0;
        p.lockFlash = 0.75;

        var isHost = !api || api.isHost;
        if (isHost) {
          p.score += totalPts;
          syncHostScore(p);
        } else if (isLocalFeedback) {
          // Optimistic local display while waiting for host snapshot
          p.score += totalPts;
        }

        // Visual & audio celebration for local player
        if (isLocalFeedback) {
          goldenFlashTimer = 0.55;
          goldenGhostPoseId = finishedPose.id;
          goldenGhostAngles = [p.angles[0], p.angles[1], p.angles[2]];
          lastLockBannerText = 'ALTIN K\u0130L\u0130T! +' + totalPts + (p.combo >= 2 ? ' (x' + p.combo + ')' : '');
          lastLockBannerTimer = 1.25;

          // Release finger so player doesn't accidentally drag next pose off-target
          activeJoint = -1;
          pointerDown = false;
          jointWasHigh = [false, false, false];

          spawnGoldenSparkles(RIG_X, RIG_Y - 30, 22);

          if (api && typeof api.burst === 'function') {
            api.burst(RIG_X, RIG_Y - 30, '#FFE600', 20);
          }
          if (api && typeof api.popup === 'function') {
            var bonusTag = speedBonus > 0 ? ' HIZ!' : (p.combo >= 2 ? ' x' + p.combo : '');
            api.popup(RIG_X, 178, '+' + totalPts + bonusTag, '#FFE600');
          }
          if (api && typeof api.shake === 'function') {
            api.shake(4, 0.16);
          }
          if (api && api.sfx) {
            if (p.combo >= 2 && typeof api.sfx.combo === 'function') {
              api.sfx.combo(p.combo);
            } else if (typeof api.sfx.good === 'function') {
              api.sfx.good();
            }
          }

          if (api && !api.isHost && typeof api.sendAction === 'function') {
            api.sendAction({
              type: 'lock',
              poseIndex: p.poseIndex - 1,
              elapsed: Math.round(elapsed * 100) / 100
            });
          }
        }

        // Prepare next pose cleanly: ensure starting angles aren't already >= 88%
        var nextPose = getPoseForPlayer(p);
        var nextCheck = computeMatchDetails(p.angles, nextPose.angles);
        if (nextCheck.avg >= 0.78) {
          var fresh = getNeutralAnglesAwayFrom(nextPose.angles);
          p.angles[0] = fresh[0];
          p.angles[1] = fresh[1];
          p.angles[2] = fresh[2];
          nextCheck = computeMatchDetails(p.angles, nextPose.angles);
        }
        p.matchPct = nextCheck.pct;

        if (p.isBot) {
          p.botThinkTimer = p.botPauseBase * (0.75 + rng() * 0.5);
          p.botFocusJoint = Math.floor(rng() * 3);
        }

        if (isHost) {
          broadcastHostSnapshot();
        }
      }

      function checkLocalLock() {
        var lp = getLocalPlayer();
        if (!lp || !started || destroyed) return;
        var pose = getPoseForPlayer(lp);
        var details = computeMatchDetails(lp.angles, pose.angles);
        lp.matchPct = details.pct;

        // Subtle tactile audio tick when an individual joint snaps into >= 92% alignment
        for (var j = 0; j < 3; j++) {
          var isHigh = details.joints[j] >= 0.92;
          if (isHigh && !jointWasHigh[j]) {
            if (api && api.sfx && typeof api.sfx.tick === 'function') {
              api.sfx.tick();
            }
          }
          jointWasHigh[j] = isHigh;
        }

        if (details.avg >= MATCH_THRESHOLD) {
          completePoseForPlayer(lp, true, lp.poseElapsed);
        }
      }

      function updateBots(dt) {
        for (var k = 0; k < players.length; k++) {
          var p = players[k];
          if (!p.isBot) continue;

          p.poseElapsed += dt;
          if (p.botThinkTimer > 0) {
            p.botThinkTimer = Math.max(0, p.botThinkTimer - dt);
            continue;
          }

          var pose = getPoseForPlayer(p);
          var targets = pose.angles;
          p.botNoisePhase += dt * (2.6 + p.botSpeed);

          // Smart bot moves joints toward target angles at difficulty-scaled speed
          // Pick focused joint with largest remaining error if current one is aligned
          if (Math.abs(targets[p.botFocusJoint] - p.angles[p.botFocusJoint]) < 0.11) {
            var worstJ = 0;
            var worstErr = -1;
            for (var c = 0; c < 3; c++) {
              var ce = Math.abs(targets[c] - p.angles[c]);
              if (ce > worstErr) {
                worstErr = ce;
                worstJ = c;
              }
            }
            p.botFocusJoint = worstJ;
          }

          for (var j = 0; j < 3; j++) {
            var diff = targets[j] - p.angles[j];
            var absDiff = Math.abs(diff);
            if (absDiff < 0.015) continue;

            // Human-like focus: mainly drags active joint; hard bots transition smoother
            var jointWeight = 0.0;
            if (j === p.botFocusJoint) {
              jointWeight = 1.0;
            } else if (p.difficulty === 'hard' || p.difficulty === 'zor') {
              jointWeight = 0.22;
            } else if (p.difficulty === 'normal' || p.difficulty === 'orta') {
              jointWeight = 0.10;
            } else {
              jointWeight = 0.04;
            }

            var wobble = Math.sin(p.botNoisePhase + j * 2.1) * p.botJitter * dt;
            var step = Math.min(absDiff, p.botSpeed * jointWeight * dt);
            p.angles[j] = clamp(
              p.angles[j] + (diff > 0 ? step : -step) + wobble,
              ANGLE_MIN[j],
              ANGLE_MAX[j]
            );
          }

          var details = computeMatchDetails(p.angles, targets);
          p.matchPct = details.pct;

          if (details.avg >= MATCH_THRESHOLD) {
            completePoseForPlayer(p, false, p.poseElapsed);
          }
        }
      }

      function updateKeyboardControls(dt) {
        var lp = getLocalPlayer();
        if (!lp || !started || destroyed) return;

        var dir = 0;
        if (keysHeld.ArrowUp || keysHeld.KeyW || keysHeld.w || keysHeld.W) dir += 1;
        if (keysHeld.ArrowDown || keysHeld.KeyS || keysHeld.s || keysHeld.S) dir -= 1;
        if (keysHeld.ArrowRight || keysHeld.KeyD || keysHeld.d || keysHeld.D) {
          dir += (selectedJoint === 1 ? 1 : (selectedJoint === 0 ? -1 : 1));
        }
        if (keysHeld.ArrowLeft || keysHeld.KeyA || keysHeld.a || keysHeld.A) {
          dir += (selectedJoint === 1 ? -1 : (selectedJoint === 0 ? 1 : -1));
        }

        if (dir !== 0) {
          hasDraggedOnce = true;
          var speed = 1.95;
          lp.angles[selectedJoint] = clamp(
            lp.angles[selectedJoint] + Math.sign(dir) * speed * dt,
            ANGLE_MIN[selectedJoint],
            ANGLE_MAX[selectedJoint]
          );
          checkLocalLock();
        }
      }

      // ------------------------------------------------------------------
      // RENDERING PIPELINE (32-bit Modern Pixel Art - Sahne Perdesi)
      // ------------------------------------------------------------------
      function drawTopBanner(ctx) {
        var lp = getLocalPlayer();
        var pose = getPoseForPlayer(lp);

        drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#161128', '#FFE600', '#060710');

        // Subtle stage velvet accent stripe on top inner border
        ctx.fillStyle = '#8F163E';
        ctx.fillRect(BANNER_X + 4, BANNER_Y + 4, BANNER_W - 8, 4);

        // Left: Target pose number & name
        drawText(ctx, 'POZ #' + (lp.poseIndex + 1), 74, BANNER_Y + 22, 9, '#00F0FF', 'center', '#090A14');
        drawText(ctx, pose.name, 74, BANNER_Y + 42, 13, '#FFE600', 'center', '#090A14');

        // Center: Neon Timer Box
        var secs = Math.max(0, Math.ceil(timeLeft));
        var urgent = secs <= 10 && started;
        var timerPulse = urgent && (Math.floor(animTime * 6) % 2 === 0);
        var timerFill = timerPulse ? '#521129' : '#0E0B1C';
        var timerBorder = urgent ? '#FF3366' : '#00F0FF';
        drawBox(ctx, 146, BANNER_Y + 11, 68, 36, timerFill, timerBorder, null);
        drawText(ctx, secs + 's', 180, BANNER_Y + 30, 16, urgent ? '#FF3366' : '#F4F6FF', 'center', '#090A14');

        // Right: Solved count & Combo
        var comboStr = lp.combo >= 2 ? ('x' + lp.combo + ' KOMBO') : ('\u2605 ' + lp.solved + ' POZ');
        var comboCol = lp.combo >= 2 ? '#00FF9D' : '#FF9933';
        drawText(ctx, comboStr, 286, BANNER_Y + 22, 9.5, comboCol, 'center', '#090A14');
        drawText(ctx, lp.score + ' P', 286, BANNER_Y + 42, 13, '#F4F6FF', 'center', '#090A14');
      }

      // Pre-baked Bayer radial-dithered projector canvases
      var screenNormalCache = null;
      var screenFlashCache = null;

      function paintProjectorBackdrop(c, ox, oy, isFlash) {
        var cx = Math.round(ox + (RIG_X - SCREEN_X));
        var cy = Math.round(oy + 148);
        if (isFlash) {
          c.fillStyle = '#FFD000';
          c.fillRect(ox, oy, SCREEN_W, SCREEN_H);
          pxDitherRadial(c, cx, cy, 194, '#FFF59D', 1.15);
          pxFillCircle(c, cx, cy - 2, 112, '#FFF59D', null, null);
          pxDitherRadial(c, cx, cy - 2, 118, '#FFFBE6', 1.0);
          pxFillCircle(c, cx, cy - 3, 58, '#FFFBE6', null, null);
        } else {
          c.fillStyle = '#CFA022';
          c.fillRect(ox, oy, SCREEN_W, SCREEN_H);
          pxDitherRadial(c, cx, cy, 194, '#FFE45E', 1.15);
          pxFillCircle(c, cx, cy - 2, 112, '#FFE45E', null, null);
          pxDitherRadial(c, cx, cy - 2, 122, '#FFF8BE', 0.92);
          pxFillCircle(c, cx, cy - 3, 56, '#FFF8BE', null, null);
          pxDitherRadial(c, cx, cy - 3, 52, '#FFFBE6', 0.55);
        }
      }

      function getProjectorCache(isFlash) {
        if (isFlash && screenFlashCache) return screenFlashCache;
        if (!isFlash && screenNormalCache) return screenNormalCache;
        if (typeof document === 'undefined' || !document.createElement) return null;
        var cv = document.createElement('canvas');
        cv.width = SCREEN_W;
        cv.height = SCREEN_H;
        var c = cv.getContext('2d');
        if (!c) return null;
        c.imageSmoothingEnabled = false;
        var PA = getPA();
        if (PA && typeof PA.enforceCrisp === 'function') PA.enforceCrisp(c);
        paintProjectorBackdrop(c, 0, 0, isFlash);
        if (isFlash) screenFlashCache = cv;
        else screenNormalCache = cv;
        return cv;
      }

      function drawTheaterStage(ctx) {
        // Outer stage container
        drawBox(ctx, STAGE_X, STAGE_Y, STAGE_W, STAGE_H, '#120D22', '#4D2B63', '#121024');

        // Clip strictly inside stage playfield
        ctx.save();
        ctx.beginPath();
        ctx.rect(STAGE_X + 3, STAGE_Y + 3, STAGE_W - 6, STAGE_H - 6);
        ctx.clip();

        // Top crimson proscenium arch & marquee header (y: 74..102)
        ctx.fillStyle = '#520C24';
        ctx.fillRect(STAGE_X + 3, STAGE_Y + 3, STAGE_W - 6, 26);
        ctx.fillStyle = '#7A1233';
        ctx.fillRect(STAGE_X + 3, STAGE_Y + 22, STAGE_W - 6, 7);

        // Animated marquee golden bulbs along top arch
        var bulbPhase = Math.floor(animTime * 3.2) % 2;
        for (var bx = 22; bx <= 338; bx += 22) {
          var lit = (((bx / 22) | 0) % 2) === bulbPhase;
          ctx.fillStyle = '#2B1120';
          ctx.fillRect(bx - 4, STAGE_Y + 6, 8, 8);
          ctx.fillStyle = lit ? '#FFE600' : '#856514';
          ctx.fillRect(bx - 3, STAGE_Y + 7, 6, 6);
          if (lit) {
            ctx.fillStyle = '#FFF9C8';
            ctx.fillRect(bx - 1, STAGE_Y + 8, 2, 2);
          }
        }

        // Marquee center banner text
        var lp = getLocalPlayer();
        var pose = getPoseForPlayer(lp);
        var marqueeMsg = lastLockBannerTimer > 0 ? lastLockBannerText : pose.hint.toUpperCase();
        var marqueeCol = lastLockBannerTimer > 0 ? '#FFE600' : '#FFF3B0';
        drawText(ctx, marqueeMsg, 180, STAGE_Y + 20, 8.5, marqueeCol, 'center', '#1B0712');

        // BRIGHT YELLOW PROJECTOR SCREEN (x: 30..330, y: 102..420)
        // Outer golden wooden screen frame
        ctx.fillStyle = '#2E1E42';
        ctx.fillRect(SCREEN_X - 3, SCREEN_Y - 3, SCREEN_W + 6, SCREEN_H + 6);
        ctx.fillStyle = goldenFlashTimer > 0 ? '#FFFFFF' : '#FFE600';
        ctx.fillRect(SCREEN_X - 1, SCREEN_Y - 1, SCREEN_W + 2, SCREEN_H + 2);

        // Illuminated Bayer-dithered pixel projector backdrop
        var projCache = getProjectorCache(goldenFlashTimer > 0);
        if (projCache) {
          ctx.drawImage(projCache, SCREEN_X, SCREEN_Y);
        } else {
          paintProjectorBackdrop(ctx, SCREEN_X, SCREEN_Y, goldenFlashTimer > 0);
        }

        // Subtle pixel projector scanlines & corner vignette strips
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (var sy = SCREEN_Y + 2; sy < SCREEN_Y + SCREEN_H; sy += 6) {
          ctx.fillRect(SCREEN_X, sy, SCREEN_W, 2);
        }
        ctx.fillStyle = 'rgba(92, 46, 8, 0.16)';
        ctx.fillRect(SCREEN_X, SCREEN_Y, SCREEN_W, 8);
        ctx.fillRect(SCREEN_X, SCREEN_Y + SCREEN_H - 10, SCREEN_W, 10);

        // Golden burst rays during lock celebration
        if (goldenFlashTimer > 0) {
          var rayAlpha = clamp(goldenFlashTimer / 0.55, 0, 1) * 0.45;
          ctx.save();
          ctx.translate(RIG_X, RIG_Y - 30);
          ctx.fillStyle = 'rgba(255, 255, 255, ' + rayAlpha.toFixed(3) + ')';
          for (var r = 0; r < 12; r++) {
            ctx.save();
            ctx.rotate((r * Math.PI) / 6 + animTime * 1.4);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(185, -14);
            ctx.lineTo(185, 14);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // Drifting projector dust motes
        for (var m = 0; m < dustMotes.length; m++) {
          var dm = dustMotes[m];
          ctx.fillStyle = 'rgba(255, 255, 240, ' + dm.alpha.toFixed(2) + ')';
          ctx.fillRect(Math.round(dm.x), Math.round(dm.y), dm.size, dm.size);
        }

        // Subtle stage floor sill at bottom of screen
        ctx.fillStyle = '#361C3B';
        ctx.fillRect(SCREEN_X, SCREEN_Y + SCREEN_H - 14, SCREEN_W, 14);
        ctx.fillStyle = '#63326B';
        ctx.fillRect(SCREEN_X, SCREEN_Y + SCREEN_H - 14, SCREEN_W, 3);
        pxContactShadow(ctx, RIG_X, SCREEN_Y + SCREEN_H - 8, 30, 4);

        // Footlight bulbs along stage floor
        for (var fx = 52; fx <= 308; fx += 32) {
          ctx.fillStyle = '#1E122B';
          ctx.fillRect(fx - 5, SCREEN_Y + SCREEN_H - 10, 10, 7);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(fx - 3, SCREEN_Y + SCREEN_H - 9, 6, 4);
        }

        // Left & right velvet theater curtains (3-tone pixel folds)
        drawCurtainSide(ctx, STAGE_X + 3, SCREEN_Y - 4, 17, SCREEN_H + 8, true);
        drawCurtainSide(ctx, SCREEN_X + SCREEN_W, SCREEN_Y - 4, 17, SCREEN_H + 8, false);

        // Scalloped pixel valance arches across top of projector screen
        for (var vx = SCREEN_X; vx < SCREEN_X + SCREEN_W; vx += 30) {
          ctx.fillStyle = '#7A1233';
          ctx.fillRect(vx + 2, SCREEN_Y, 26, 7);
          ctx.fillStyle = '#9E1B46';
          ctx.fillRect(vx + 6, SCREEN_Y + 4, 18, 5);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(vx + 8, SCREEN_Y + 8, 14, 2);
        }

        ctx.restore();
      }

      function drawCurtainSide(ctx, x, y, w, h, isLeft) {
        ctx.fillStyle = '#47091E';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#7A1233';
        ctx.fillRect(isLeft ? x + 3 : x + 2, y, 5, h);
        ctx.fillRect(isLeft ? x + 11 : x + 10, y, 4, h);
        ctx.fillStyle = '#B31D4B';
        ctx.fillRect(isLeft ? x + 5 : x + 4, y, 2, h);
        ctx.fillRect(isLeft ? x + 12 : x + 11, y, 2, h);
        // Golden tie-back band
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(x, y + 186, w, 6);
        ctx.fillStyle = '#996C00';
        ctx.fillRect(x, y + 190, w, 2);
      }

      function drawShadowAndPuppet(ctx) {
        var lp = getLocalPlayer();
        var pose = getPoseForPlayer(lp);
        var details = computeMatchDetails(lp.angles, pose.angles);

        // Clip cleanly inside projector screen
        ctx.save();
        ctx.beginPath();
        ctx.rect(SCREEN_X, SCREEN_Y, SCREEN_W, SCREEN_H);
        ctx.clip();

        // 1) Fading golden afterimage of just-completed pose
        if (goldenFlashTimer > 0 && goldenGhostPoseId && goldenGhostAngles) {
          ctx.save();
          ctx.globalAlpha = clamp(goldenFlashTimer / 0.55, 0, 1) * 0.75;
          drawSilhouetteBody(ctx, goldenGhostPoseId, goldenGhostAngles, {
            fill: '#FFE600',
            eyeColor: '#FFFFFF'
          });
          ctx.restore();
        }

        // 2) TARGET SHADOW SILHOUETTE (semi-transparent dark shadow projected on screen)
        drawSilhouetteBody(ctx, pose.id, pose.angles, {
          fill: 'rgba(34, 20, 62, 0.34)',
          outlineDash: 'rgba(54, 30, 96, 0.42)'
        });

        // Draw target tip pixel guide rings so player can clearly read exact target positions (zero ctx.arc)
        for (var t = 0; t < 3; t++) {
          var tTip = jointTip(t, pose.angles[t]);
          var ttx = Math.round(tTip.x);
          var tty = Math.round(tTip.y);
          var matched = details.joints[t] >= 0.90;
          var pulse = Math.round(Math.sin(animTime * 5 + t * 1.4) * 2);
          var ringRad = 14 + pulse;

          ctx.save();
          ctx.globalAlpha = matched ? 0.94 : 0.72;
          if (matched) {
            pxStrokeCircle(ctx, ttx, tty, ringRad, '#FFE600', 4);
          } else {
            var segs = 8;
            var segStep = (Math.PI * 2) / segs;
            for (var sg = 0; sg < segs; sg++) {
              var sa0 = sg * segStep + animTime * 0.6;
              pxArc(ctx, ttx, tty, ringRad, sa0, sa0 + segStep * 0.52, JOINT_COLORS[t], 2);
            }
          }

          // Small target dot inside ghost ring
          ctx.fillStyle = matched ? '#FFE600' : JOINT_COLORS[t];
          ctx.fillRect(ttx - 3, tty - 3, 6, 6);
          ctx.restore();
        }

        // 3) PLAYER'S ARTICULATED PIXEL PUPPET SILHOUETTE
        var isNearGold = details.avg >= 0.78;
        var puppetFill = goldenFlashTimer > 0.25
          ? '#D99B00'
          : (isNearGold ? '#21153D' : '#140E26');

        // Glow aura around player puppet when getting close (>= 76%)
        if (details.avg >= 0.76) {
          ctx.save();
          ctx.globalAlpha = clamp((details.avg - 0.76) / 0.14, 0, 1) * 0.45;
          drawSilhouetteBody(ctx, pose.id, lp.angles, {
            fill: '#FFE600'
          });
          ctx.restore();
        }

        drawSilhouetteBody(ctx, pose.id, lp.angles, {
          fill: puppetFill,
          eyeColor: isNearGold ? '#FFE600' : '#00F0FF'
        });

        // 4) Mechanical hinge pins on the 3 joints
        for (var h = 0; h < 3; h++) {
          var pv = PIVOTS[h];
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(pv.x - 6, pv.y - 6, 12, 12);
          ctx.fillStyle = JOINT_COLORS[h];
          ctx.fillRect(pv.x - 4, pv.y - 4, 8, 8);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(pv.x - 2, pv.y - 2, 3, 3);
        }

        // 5) Active drag guide pixel arc for the currently dragged joint
        if (activeJoint >= 0 && activeJoint <= 2) {
          var aj = activeJoint;
          var ar = LIMB_LEN[aj];
          ctx.save();
          ctx.globalAlpha = 0.62;
          var steps = 16;
          for (var s = 0; s < steps; s += 2) {
            var a0 = ANGLE_MIN[aj] + (ANGLE_MAX[aj] - ANGLE_MIN[aj]) * (s / steps);
            var a1 = ANGLE_MIN[aj] + (ANGLE_MAX[aj] - ANGLE_MIN[aj]) * (Math.min(steps, s + 1) / steps);
            var pt0 = jointTip(aj, a0, ar);
            var pt1 = jointTip(aj, a1, ar);
            pxLine(ctx, pt0.x, pt0.y, pt1.x, pt1.y, JOINT_COLORS[aj], 2);
          }
          ctx.restore();
        }

        // 6) THREE LARGE GLOWING TOUCH HANDLES (SOL #00F0FF, BAS #FF3366, SAG #00FF9D)
        for (var j = 0; j < 3; j++) {
          var tip = jointTip(j, lp.angles[j]);
          var tx = Math.round(tip.x);
          var ty = Math.round(tip.y);
          var isActive = (activeJoint === j);
          var isLockedJoint = details.joints[j] >= 0.90;
          var col = JOINT_COLORS[j];
          var darkCol = JOINT_DARK[j];
          var r = isActive ? HANDLE_VISUAL_R + 3 : HANDLE_VISUAL_R;

          // Subtle pixel theater control string from pivot to handle
          ctx.save();
          pxLine(ctx, PIVOTS[j].x, PIVOTS[j].y, tx, ty, 'rgba(20, 14, 38, 0.35)', 2);

          // Pulsing outer Bayer-dithered neon halo (zero ctx.arc)
          var haloR = Math.round(r + 6 + Math.sin(animTime * 6 + j) * 2);
          ctx.globalAlpha = isActive ? 0.65 : 0.45;
          pxDitherRadial(ctx, tx, ty, haloR, isLockedJoint ? '#FFE600' : col, isActive ? 0.72 : 0.52);
          ctx.globalAlpha = 1;

          // Crisp pixel-styled octagonal touch medallion
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(tx - r, ty - r + 4, r * 2, r * 2 - 8);
          ctx.fillRect(tx - r + 4, ty - r, r * 2 - 8, r * 2);

          // Colored neon ring
          ctx.fillStyle = isLockedJoint ? '#FFE600' : col;
          ctx.fillRect(tx - r + 2, ty - r + 5, r * 2 - 4, r * 2 - 10);
          ctx.fillRect(tx - r + 5, ty - r + 2, r * 2 - 10, r * 2 - 4);

          // Inner dark face
          ctx.fillStyle = isActive ? '#1C1638' : darkCol;
          ctx.fillRect(tx - r + 6, ty - r + 6, r * 2 - 12, r * 2 - 12);

          // Specular pixel glint
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(tx - r + 7, ty - r + 7, 4, 4);

          // Handle label (L / B / R or checkmark when >=90%)
          drawText(
            ctx,
            isLockedJoint ? '\u2713' : JOINT_SHORT[j],
            tx,
            ty + 1,
            isLockedJoint ? 13 : 11,
            isLockedJoint ? '#FFE600' : '#FFFFFF',
            'center',
            '#0B0C18'
          );
          ctx.restore();
        }

        // 7) First-time gentle drag prompt inside screen until player moves a handle
        if (!hasDraggedOnce && started && animTime < 8) {
          var bob = Math.round(Math.sin(animTime * 5) * 3);
          drawBox(ctx, 74, SCREEN_Y + 18 + bob, 212, 24, 'rgba(15,12,30,0.88)', '#FFE600', null);
          drawText(ctx, '3 TUTAMACI S\u00dcR\u00dcKLE!', 180, SCREEN_Y + 30 + bob, 9, '#FFE600', 'center', '#0B0C18');
        }

        // 8) Local golden sparkle particles
        for (var sp = 0; sp < sparkles.length; sp++) {
          var sk = sparkles[sp];
          var aSp = clamp(sk.life / sk.maxLife, 0, 1);
          ctx.save();
          ctx.globalAlpha = aSp;
          ctx.fillStyle = sk.color;
          ctx.fillRect(Math.round(sk.x - sk.size / 2), Math.round(sk.y - sk.size / 2), sk.size, sk.size);
          ctx.restore();
        }

        ctx.restore();
      }

      function drawTelemetryPanel(ctx) {
        var lp = getLocalPlayer();
        var pose = getPoseForPlayer(lp);
        var details = computeMatchDetails(lp.angles, pose.angles);
        var pct = details.pct;

        // Top row (y: 428..458): Live Overall Accuracy Bar with 88% Golden Threshold
        var barBoxX = 18;
        var barBoxY = 428;
        var barBoxW = 324;
        var barBoxH = 30;
        drawBox(ctx, barBoxX, barBoxY, barBoxW, barBoxH, '#0F0B1F', pct >= 88 ? '#FFE600' : '#3E3366', null);

        drawText(ctx, 'UYUM', 44, barBoxY + 15, 9, '#C2C8F0', 'center', '#080912');

        // Meter track
        var trackX = 72;
        var trackY = barBoxY + 7;
        var trackW = 208;
        var trackH = 16;
        ctx.fillStyle = '#1B1533';
        ctx.fillRect(trackX, trackY, trackW, trackH);

        // Filled meter bar
        var fillW = Math.round(trackW * clamp(details.avg, 0, 1));
        var barCol = pct >= 88 ? '#FFE600' : (pct >= 72 ? '#00F0FF' : (pct >= 52 ? '#FF9933' : '#FF3366'));
        if (fillW > 0) {
          ctx.fillStyle = barCol;
          ctx.fillRect(trackX, trackY, fillW, trackH);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(trackX, trackY, fillW, 4);
        }

        // 88% Golden Lock Threshold Line
        var threshX = trackX + Math.round(trackW * MATCH_THRESHOLD);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(threshX - 1, trackY - 3, 3, trackH + 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(threshX, trackY - 2, 1, trackH + 4);

        // Right percentage readout
        drawText(ctx, '%' + pct, 311, barBoxY + 15, 12, pct >= 88 ? '#FFE600' : '#F4F6FF', 'center', '#080912');

        // Bottom row (y: 463..501): 3 Individual Joint Status Badges (SOL, BAS, SAG)
        var pillY = 463;
        var pillH = 38;
        var pillW = 104;
        var pillGap = 6;
        var startX = 18;

        for (var j = 0; j < 3; j++) {
          var px = startX + j * (pillW + pillGap);
          var jPct = Math.round(details.joints[j] * 100);
          var jOk = details.joints[j] >= 0.90;
          var isSel = (activeJoint === j) || (activeJoint === -1 && selectedJoint === j && Object.keys(keysHeld).length > 0);
          var borderCol = jOk ? '#FFE600' : (isSel ? '#FFFFFF' : JOINT_COLORS[j]);
          var fillCol = isSel ? '#231A44' : '#141028';

          drawBox(ctx, px, pillY, pillW, pillH, fillCol, borderCol, null);

          // Color pip on left
          ctx.fillStyle = JOINT_COLORS[j];
          ctx.fillRect(px + 6, pillY + 6, 6, pillH - 12);

          drawText(
            ctx,
            JOINT_LABELS[j],
            px + 38,
            pillY + 13,
            8.5,
            JOINT_COLORS[j],
            'center',
            '#080912'
          );
          drawText(
            ctx,
            jOk ? ('%' + jPct + ' \u2713') : ('%' + jPct),
            px + 54,
            pillY + 26,
            9.5,
            jOk ? '#FFE600' : '#F4F6FF',
            'center',
            '#080912'
          );
        }
      }

      function drawPlayerCards(ctx) {
        // Determine live rank order by score
        var sorted = players.slice().sort(function (a, b) {
          if (b.score !== a.score) return b.score - a.score;
          return b.solved - a.solved;
        });

        for (var i = 0; i < 4; i++) {
          var cx = 10 + i * CARD_STEP_X;
          var p = i < players.length ? players[i] : null;
          if (!p) {
            drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, '#121324', '#262C4F', '#070812');
            drawText(ctx, '---', cx + CARD_W / 2, CARD_Y + CARD_H / 2, 10, '#4C5696', 'center', '#0B0C18');
            continue;
          }

          var rank = 1;
          for (var r = 0; r < sorted.length; r++) {
            if (sorted[r].id === p.id) {
              rank = r + 1;
              break;
            }
          }

          var flashing = p.lockFlash > 0.1;
          var borderCol = flashing ? '#FFE600' : (p.isLocal ? '#FFE600' : p.color);
          var fillCol = flashing ? '#302612' : (p.isLocal ? '#1D2140' : '#14172D');

          drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, fillCol, borderCol, '#070812');

          // Seat accent strip
          ctx.fillStyle = flashing ? '#FFE600' : p.color;
          ctx.fillRect(cx + 4, CARD_Y + 4, CARD_W - 8, 4);

          // Rank / Combo header (y = 528 -> 14px from top 514)
          var badgeTxt = flashing
            ? 'ALTIN!'
            : (p.combo >= 2 ? ('#' + rank + ' x' + p.combo) : ('#' + rank + (p.isBot ? ' BOT' : ' SEN')));
          var badgeCol = flashing ? '#FFE600' : (p.combo >= 2 ? '#00FF9D' : (rank === 1 ? '#FFE600' : '#9AA6D6'));
          drawText(ctx, badgeTxt, cx + CARD_W / 2, CARD_Y + 14, 7.5, badgeCol, 'center', '#0B0C18');

          // Avatar (24x24) using p.avatarId
          var avX = Math.round(cx + (CARD_W - 24) / 2);
          var avY = CARD_Y + 22;
          if (api && typeof api.drawAvatar === 'function') {
            api.drawAvatar(ctx, p.avatarId, avX, avY, 24);
          } else {
            ctx.fillStyle = p.color;
            ctx.fillRect(avX, avY, 24, 24);
          }

          // Truncated player name (<= 7 chars)
          drawText(ctx, p.name.slice(0, 7), cx + CARD_W / 2, CARD_Y + 55, 8.5, p.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

          // Live score
          drawText(ctx, String(p.score), cx + CARD_W / 2, CARD_Y + 72, 13, p.color, 'center', '#0B0C18');

          // Live shadow match progress mini-bar (shows bots & players approaching 88%!)
          var mbX = cx + 8;
          var mbY = CARD_Y + 83;
          var mbW = CARD_W - 16;
          var mbH = 5;
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(mbX, mbY, mbW, mbH);
          var mFill = Math.round(mbW * clamp(p.matchPct / 100, 0, 1));
          ctx.fillStyle = flashing ? '#FFE600' : (p.matchPct >= 75 ? '#00FF9D' : p.color);
          ctx.fillRect(mbX, mbY, mFill, mbH);
          // Mini 88% tick
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(mbX + Math.round(mbW * MATCH_THRESHOLD), mbY - 1, 2, mbH + 2);

          // Solved poses stat (y = 612 -> 14px from bottom 626)
          drawText(ctx, '\u2605' + p.solved + '  %' + p.matchPct, cx + CARD_W / 2, CARD_Y + 98, 7.5, '#C2C8F0', 'center', '#0B0C18');
        }
      }

      // ------------------------------------------------------------------
      // PUBLIC INSTANCE INTERFACE
      // ------------------------------------------------------------------
      var instance = {
        start: function () {
          started = true;
          activeJoint = -1;
          pointerDown = false;
          hasDraggedOnce = false;
          goldenFlashTimer = 0;
          lastLockBannerTimer = 0;
          sparkles = [];
          if (api && api.sfx && typeof api.sfx.start === 'function') {
            api.sfx.start();
          }
          if (api && api.isHost) {
            broadcastHostSnapshot();
          }
        },

        update: function (dt, tl) {
          if (destroyed) return;
          var safeDt = clamp(Number(dt) || 0.016, 0, 0.05);
          animTime += safeDt;

          if (typeof tl === 'number' && !isNaN(tl)) {
            timeLeft = Math.max(0, tl);
          }

          if (goldenFlashTimer > 0) {
            goldenFlashTimer = Math.max(0, goldenFlashTimer - safeDt);
          }
          if (lastLockBannerTimer > 0) {
            lastLockBannerTimer = Math.max(0, lastLockBannerTimer - safeDt);
          }

          // Update card lock flash timers
          for (var i = 0; i < players.length; i++) {
            if (players[i].lockFlash > 0) {
              players[i].lockFlash = Math.max(0, players[i].lockFlash - safeDt);
            }
          }

          // Update drifting projector dust motes
          for (var m = 0; m < dustMotes.length; m++) {
            var dm = dustMotes[m];
            dm.x += dm.vx * safeDt;
            dm.y += dm.vy * safeDt;
            if (dm.y < SCREEN_Y + 6) {
              dm.y = SCREEN_Y + SCREEN_H - 18;
              dm.x = SCREEN_X + 12 + rng() * (SCREEN_W - 24);
            }
            if (dm.x < SCREEN_X + 8) dm.x = SCREEN_X + SCREEN_W - 8;
            if (dm.x > SCREEN_X + SCREEN_W - 8) dm.x = SCREEN_X + 8;
          }

          // Update golden sparkles
          for (var sp = sparkles.length - 1; sp >= 0; sp--) {
            var sk = sparkles[sp];
            sk.x += sk.vx * safeDt;
            sk.y += sk.vy * safeDt;
            sk.vy += 120 * safeDt;
            sk.life -= safeDt;
            if (sk.life <= 0) {
              sparkles.splice(sp, 1);
            }
          }

          if (!started) return;

          // Track local player's elapsed pose time
          var lp = getLocalPlayer();
          if (lp && !lp.isBot) {
            lp.poseElapsed += safeDt;
          }

          updateKeyboardControls(safeDt);

          var isHost = !api || api.isHost;
          if (isHost) {
            updateBots(safeDt);
            netBroadcastAccum += safeDt;
            if (netBroadcastAccum >= 0.22) {
              netBroadcastAccum = 0;
              broadcastHostSnapshot();
            }
          } else if (lp) {
            clientProgressAccum += safeDt;
            if (clientProgressAccum >= 0.25 && lp.matchPct !== lp.botLastSyncedPct) {
              clientProgressAccum = 0;
              lp.botLastSyncedPct = lp.matchPct;
              if (api && typeof api.sendAction === 'function') {
                api.sendAction({
                  type: 'progress',
                  matchPct: lp.matchPct,
                  poseIndex: lp.poseIndex
                });
              }
            }
          }
        },

        render: function (ctx) {
          if (!ctx) return;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          var PA = getPA();
          if (PA && typeof PA.enforceCrisp === 'function') PA.enforceCrisp(ctx);

          // Deep neon midnight backdrop
          ctx.fillStyle = '#121024';
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

          drawTopBanner(ctx);
          drawTheaterStage(ctx);
          drawShadowAndPuppet(ctx);
          drawTelemetryPanel(ctx);
          drawPlayerCards(ctx);

          ctx.restore();
        },

        onPointerDown: function (x, y, playerId) {
          if (!started || destroyed) return;
          if (playerId != null && playerId !== localId) return;
          if (y < STAGE_Y || y > STAGE_Y + STAGE_H) return;

          var lp = getLocalPlayer();
          if (!lp || lp.isBot) return;

          // Check if user tapped one of the 3 telemetry joint pills at bottom (y: 463..501)
          if (y >= 460 && y <= 504 && x >= 18 && x <= 342) {
            var idx = Math.floor((x - 18) / 110);
            if (idx >= 0 && idx <= 2) {
              selectedJoint = idx;
              if (api && api.sfx && typeof api.sfx.tap === 'function') {
                api.sfx.tap();
              }
            }
            return;
          }

          // Find closest joint handle within generous mobile touch radius (>= 44x44px)
          var bestJoint = -1;
          var bestDist = HANDLE_HIT_R;
          for (var j = 0; j < 3; j++) {
            var tip = jointTip(j, lp.angles[j]);
            var d = Math.hypot(x - tip.x, y - tip.y);
            if (d < bestDist) {
              bestDist = d;
              bestJoint = j;
            }
          }

          // Fallback: check proximity to limb shaft if handle wasn't directly hit
          if (bestJoint === -1) {
            var bestSegDist = 30;
            for (var s = 0; s < 3; s++) {
              var sTip = jointTip(s, lp.angles[s]);
              var sd = distPointToSegment(x, y, PIVOTS[s].x, PIVOTS[s].y, sTip.x, sTip.y);
              if (sd < bestSegDist) {
                bestSegDist = sd;
                bestJoint = s;
              }
            }
          }

          if (bestJoint !== -1) {
            activeJoint = bestJoint;
            selectedJoint = bestJoint;
            pointerDown = true;
            hasDraggedOnce = true;

            if (api && api.sfx && typeof api.sfx.tap === 'function') {
              api.sfx.tap();
            }

            lp.angles[activeJoint] = angleFromPointer(activeJoint, x, y);
            checkLocalLock();
          }
        },

        onPointerMove: function (x, y, playerId) {
          if (!started || destroyed || !pointerDown || activeJoint === -1) return;
          if (playerId != null && playerId !== localId) return;

          var lp = getLocalPlayer();
          if (!lp || lp.isBot) return;

          lp.angles[activeJoint] = angleFromPointer(activeJoint, x, y);
          checkLocalLock();
        },

        onPointerUp: function (x, y, playerId) {
          if (playerId != null && playerId !== localId) return;
          pointerDown = false;
          activeJoint = -1;
        },

        onRemoteAction: function (playerId, action) {
          if (destroyed || !api || !api.isHost || !action) return;
          var p = findPlayer(playerId);
          if (!p || p.isBot) return;

          if (action.type === 'progress') {
            p.matchPct = clamp(Math.round(Number(action.matchPct) || 0), 0, 100);
          } else if (action.type === 'lock') {
            var idx = Number(action.poseIndex);
            if (idx === p.poseIndex) {
              var el = clamp(Number(action.elapsed) || 3.0, 0.25, 45);
              completePoseForPlayer(p, false, el);
            }
          }
        },

        onPrivateData: function () {
          // Not needed for public party shadow race
        },

        onPublicData: function (payload) {
          if (destroyed || !payload || payload.type !== 'snap' || !Array.isArray(payload.players)) return;
          for (var i = 0; i < payload.players.length; i++) {
            var item = payload.players[i];
            var p = findPlayer(item.id);
            if (!p) continue;
            p.score = Number(item.s) || 0;
            p.solved = Number(item.v) || 0;
            p.combo = Number(item.c) || 0;
            if (!p.isLocal) {
              p.matchPct = clamp(Number(item.m) || 0, 0, 100);
              p.poseIndex = Number(item.p) || 0;
              if (item.f) {
                p.lockFlash = Math.max(p.lockFlash, 0.55);
              }
            }
          }
        },

        onKeyDown: function (key) {
          if (!started || destroyed) return;
          if (key === '1') { selectedJoint = 0; return; }
          if (key === '2') { selectedJoint = 1; return; }
          if (key === '3') { selectedJoint = 2; return; }
          if (key === 'Tab') { selectedJoint = (selectedJoint + 1) % 3; return; }
          keysHeld[key] = true;
        },

        onKeyUp: function (key) {
          delete keysHeld[key];
        },

        destroy: function () {
          destroyed = true;
          started = false;
          pointerDown = false;
          activeJoint = -1;
          keysHeld = {};
          sparkles = [];
        }
      };

      return instance;
    }
  });
})();
