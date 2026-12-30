/* Lemon Interactive - Social Box
 * Mini Game 34: Dev Meka-Limon (Asimetrik 1v3 Meka Arena)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'dev-meka-limon';
  var GAME_NUMBER = '34';
  var GAME_TITLE = 'Dev Meka-Limon';
  var GAME_GENRE = 'Refleks';
  var GAME_CATEGORY = 'Refleks';
  var GAME_DURATION = 50;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = '1v3 Boss Sava\u015f\u0131! Avc\u0131lar s\u0131rt bataryas\u0131n\u0131 vurur, Boss ezer! Devre aras\u0131 de\u011fi\u015fir!';

  // Canvas & Layout Constants (strictly inside x:[10..350], y:[8..630])
  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var SUBHUD_X = 20;
  var SUBHUD_Y = 74;
  var SUBHUD_W = 320;
  var SUBHUD_H = 30;

  // Arena is exactly 320 x 360 pixels
  var ARENA_X = 20;
  var ARENA_Y = 108;
  var ARENA_W = 320;
  var ARENA_H = 360;

  var FOOT_X = 20;
  var FOOT_Y = 474;
  var FOOT_W = 320;
  var FOOT_H = 32;

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_START_X = 10;
  var CARD_STEP_X = 86;

  // Core Gameplay Tuning
  var HALFTIME_SEC = 25;
  var HALFTIME_FREEZE = 1.45;

  var BOSS_RADIUS = 27;
  var BOSS_MOVE_SPEED = 66;
  var BOSS_TURN_SPEED = 3.15;
  var BOSS_RECOVERY_TURN = 1.25;
  var BOSS_SLAM_DELAY = 0.65;      // 0.65s red warning ring -> CRUSH SLAM
  var BOSS_SLAM_RADIUS = 48;
  var BOSS_SLAM_RECOVERY = 0.36;
  var BOSS_SLAM_COOLDOWN = 0.32;
  var BOSS_BATTERY_SHIELD = 0.50;  // Brief electric discharge shield after a battery hit
  var BOSS_MAX_OVERLOAD = 5;       // Every 5 battery hits triggers brief steam overload

  var BATTERY_OFFSET = 27;
  var BATTERY_RADIUS = 13;
  var BATTERY_HIT_RADIUS = 16;

  var HUNTER_RADIUS = 12;
  var HUNTER_WALK_SPEED = 112;
  var HUNTER_DASH_SPEED = 365;
  var HUNTER_DASH_TIME = 0.21;
  var HUNTER_DASH_CD = 0.42;
  var HUNTER_STUN_TIME = 0.58;
  var HUNTER_INVULN_TIME = 0.85;
  var HUNTER_BATTERY_CD = 1.35;

  var SCORE_BOSS_CRUSH = 18;
  var SCORE_HUNTER_CRUSHED = -8;
  var SCORE_HUNTER_BATTERY = 16;

  var BOT_BOSS_CFG = {
    easy:   { pauseMin: 0.68, pauseMax: 1.05, lead: 0.14, scatter: 26, clusterR: 92 },
    normal: { pauseMin: 0.40, pauseMax: 0.66, lead: 0.36, scatter: 12, clusterR: 96 },
    hard:   { pauseMin: 0.18, pauseMax: 0.34, lead: 0.55, scatter: 4,  clusterR: 100 }
  };

  var BOT_HUNTER_CFG = {
    easy:   { reactDelay: 0.24, dashRate: 0.62, flankJitter: 28, aimSpread: 18 },
    normal: { reactDelay: 0.13, dashRate: 0.84, flankJitter: 12, aimSpread: 8 },
    hard:   { reactDelay: 0.05, dashRate: 0.96, flankJitter: 4,  aimSpread: 3 }
  };

  // Helper accessors with safe fallbacks
  function getLB() {
    return window.LemonBox || {};
  }

  function getPA() {
    return window.PixelArt || null;
  }

  function pxScale() {
    var PA = getPA();
    return (PA && PA.PIXEL_SCALE) || 2;
  }

  function pxFillCircle(ctx, cx, cy, r, fillCol, outlineCol, rimHighlightCol) {
    var PA = getPA();
    if (PA && typeof PA.fillPixelCircle === 'function') {
      PA.fillPixelCircle(ctx, Math.round(cx), Math.round(cy), r, fillCol, outlineCol, rimHighlightCol);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var r2 = gr * gr + Math.floor(gr * 0.45);
    ctx.fillStyle = fillCol || '#1EE3F2';
    for (var dy = -gr; dy <= gr; dy++) {
      var maxDx = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
      ctx.fillRect((gx - maxDx) * s, (gy + dy) * s, (maxDx * 2 + 1) * s, s);
    }
    if (outlineCol) {
      pxStrokeCircle(ctx, cx, cy, r, outlineCol, s);
    }
  }

  function pxStrokeCircle(ctx, cx, cy, r, col, thicknessPx) {
    var PA = getPA();
    if (PA && typeof PA.strokePixelCircle === 'function') {
      PA.strokePixelCircle(ctx, Math.round(cx), Math.round(cy), r, col, thicknessPx);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(1, Math.round(r / s));
    var thick = Math.max(1, Math.round((thicknessPx || s) / s));
    var oR = gr + (thick - 1) * 0.5;
    var iR = Math.max(0, gr - (thick + 1) * 0.5);
    var o2 = (oR + 0.35) * (oR + 0.35);
    var i2 = Math.max(0, iR - 0.15) * Math.max(0, iR - 0.15);
    var b = Math.ceil(oR);
    ctx.fillStyle = col || '#1EE3F2';
    for (var dy = -b; dy <= b; dy++) {
      for (var dx = -b; dx <= b; dx++) {
        var d2 = dx * dx + dy * dy;
        if (d2 <= o2 && d2 >= i2) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxContactShadow(ctx, cx, cy, rx, ry) {
    var PA = getPA();
    if (PA && typeof PA.drawContactShadow === 'function') {
      PA.drawContactShadow(ctx, Math.round(cx), Math.round(cy), rx, ry);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var grx = Math.max(1, Math.round(rx / s));
    var gry = Math.max(1, Math.round(ry / s));
    ctx.fillStyle = '#16112E';
    for (var dy = -gry; dy <= gry; dy++) {
      var frac = 1 - (dy * dy) / (gry * gry + 0.25);
      if (frac < 0) continue;
      var span = Math.floor(grx * Math.sqrt(frac));
      ctx.fillRect((gx - span) * s, (gy + dy) * s, (span * 2 + 1) * s, s);
    }
  }

  function pxDitherRadial(ctx, cx, cy, r, col, density) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherRadial === 'function') {
      PA.fillDitherRadial(ctx, Math.round(cx), Math.round(cy), r, col, density);
      return;
    }
    var s = pxScale();
    var gx = Math.round(cx / s);
    var gy = Math.round(cy / s);
    var gr = Math.max(2, Math.round(r / s));
    ctx.fillStyle = col || '#FF3366';
    for (var dy = -gr; dy <= gr; dy++) {
      for (var dx = -gr; dx <= gr; dx++) {
        if (dx * dx + dy * dy <= gr * gr && ((gx + dx + gy + dy) & 1) === 0) {
          ctx.fillRect((gx + dx) * s, (gy + dy) * s, s, s);
        }
      }
    }
  }

  function pxTileTexture(ctx, x, y, w, h, tileName) {
    var PA = getPA();
    if (PA && typeof PA.fillTileTexture === 'function') {
      PA.fillTileTexture(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), tileName);
      return;
    }
    ctx.fillStyle = '#121024';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var PA = getPA();
    if (PA && typeof PA.drawNotchedBox === 'function') {
      PA.drawNotchedBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
      return;
    }
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, Math.round(x), Math.round(y), Math.round(w), Math.round(h), fill, border, shadow);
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
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1936';
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 12);
    ctx.save();
    ctx.font = '900 ' + px + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function hypot(dx, dy) {
    return Math.sqrt(dx * dx + dy * dy);
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function moveAngleToward(cur, target, maxStep) {
    var diff = normAngle(target - cur);
    if (Math.abs(diff) <= maxStep) return target;
    return cur + (diff > 0 ? maxStep : -maxStep);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function createInstance(api) {
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;
    var players = Array.isArray(api.players) ? api.players : [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var duration = Number(api.duration) || GAME_DURATION;

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var currentTimeLeft = duration;
    var animTime = 0;

    // Role / Halftime State
    var half = 1; // 1 or 2
    var halftimeDone = false;
    var halftimeBannerTimer = 0;
    var half1BossId = null;
    var half2BossId = null;
    var bossId = null;

    // Determine initial Boss IDs:
    // Half 1: Local player is Hunter (a non-local player/bot is Boss).
    // Half 2: Local player becomes Boss!
    function pickBossIds() {
      if (players.length === 0) return;
      var localPlayer = null;
      var firstNonLocal = null;
      var firstBot = null;
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (pl.id === localId || pl.isLocal) {
          localPlayer = pl;
        } else {
          if (!firstNonLocal) firstNonLocal = pl;
          if (pl.isBot && !firstBot) firstBot = pl;
        }
      }
      if (!localPlayer) localPlayer = players[0];
      half2BossId = localPlayer.id;
      if (firstBot) {
        half1BossId = firstBot.id;
      } else if (firstNonLocal) {
        half1BossId = firstNonLocal.id;
      } else {
        half1BossId = localPlayer.id;
      }
      bossId = half1BossId;
    }

    // Boss entity (coordinates are in arena-local space: [0..ARENA_W], [0..ARENA_H])
    var boss = {
      x: ARENA_W * 0.5,
      y: ARENA_H * 0.44,
      vx: 0,
      vy: 0,
      angle: Math.PI * 0.5, // Facing downward initially
      targetX: ARENA_W * 0.5,
      targetY: ARENA_H * 0.44,
      hasMoveTarget: false,
      slam: null, // { tx, ty, startX, startY, timer, duration, hitIds }
      slamCd: 0.4,
      recoveryTimer: 0,
      overloadTimer: 0,
      batteryShield: 0,
      batteryHits: 0,
      hitFlash: 0,
      stompSquash: 0,
      stepPhase: 0,
      queuedSlam: null, // { x, y, timer }
      botPause: 0.45
    };

    // Hunter entities keyed by playerId
    var hunters = {};

    // Visual effects inside arena (arena-local coordinates)
    var craters = [];      // { x, y, life, maxLife, r }
    var shockwaves = [];   // { x, y, r, maxR, color, life, maxLife }
    var tapRipples = [];   // { x, y, color, life, maxLife }
    var sparks = [];       // { x, y, vx, vy, color, size, life, maxLife }

    // Per-player UI stats for score cards
    var cardFlash = {};    // pid -> { timer, color, deltaText }

    // Local input tracking
    var pointerDown = false;
    var pointerArenaX = ARENA_W * 0.5;
    var pointerArenaY = ARENA_H * 0.5;
    var syncAccum = 0;

    function getPlayerById(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getBatteryPos() {
      var backAngle = boss.angle + Math.PI;
      return {
        x: boss.x + Math.cos(backAngle) * BATTERY_OFFSET,
        y: boss.y + Math.sin(backAngle) * BATTERY_OFFSET,
        angle: backAngle
      };
    }

    function addSparkBurst(ax, ay, color, count, speed) {
      var n = count || 10;
      var spdBase = speed || 90;
      for (var i = 0; i < n; i++) {
        var a = (Math.PI * 2 * i) / n + (rng() - 0.5) * 0.6;
        var s = spdBase * (0.45 + rng() * 0.9);
        sparks.push({
          x: ax,
          y: ay,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          color: color,
          size: 3 + Math.floor(rng() * 3),
          life: 0.25 + rng() * 0.28,
          maxLife: 0.53
        });
      }
    }

    function flashCard(pid, color, deltaText) {
      cardFlash[pid] = {
        timer: 0.65,
        color: color,
        deltaText: deltaText
      };
    }

    function resetArenaEntities() {
      boss.x = ARENA_W * 0.5;
      boss.y = ARENA_H * 0.44;
      boss.vx = 0;
      boss.vy = 0;
      boss.angle = Math.PI * 0.5;
      boss.targetX = boss.x;
      boss.targetY = boss.y;
      boss.hasMoveTarget = false;
      boss.slam = null;
      boss.slamCd = 0.45;
      boss.recoveryTimer = 0;
      boss.overloadTimer = 0;
      boss.batteryShield = 0;
      boss.batteryHits = 0;
      boss.hitFlash = 0;
      boss.stompSquash = 0;
      boss.queuedSlam = null;
      boss.botPause = 0.55;

      // Spawn hunters in an agile triangle around the boss (safe distance)
      var spawnPoints = [
        { x: ARENA_W * 0.22, y: ARENA_H * 0.80 },
        { x: ARENA_W * 0.50, y: ARENA_H * 0.84 },
        { x: ARENA_W * 0.78, y: ARENA_H * 0.80 },
        { x: ARENA_W * 0.50, y: ARENA_H * 0.16 }
      ];
      hunters = {};
      var hIdx = 0;
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (pl.id === bossId) continue;
        var sp = spawnPoints[hIdx % spawnPoints.length];
        hIdx++;
        hunters[pl.id] = {
          id: pl.id,
          x: sp.x,
          y: sp.y,
          vx: 0,
          vy: 0,
          angle: Math.atan2(boss.y - sp.y, boss.x - sp.x),
          targetX: sp.x,
          targetY: sp.y,
          hasTarget: false,
          dashTimer: 0,
          dashCd: 0,
          dashDirX: 0,
          dashDirY: -1,
          dashBuffer: null, // { x, y, timer }
          stunTimer: 0,
          invulnTimer: 0.4,
          batteryCd: 0,
          hitFlash: 0,
          trail: [],
          // Bot AI state
          botDodgeWait: 0,
          botSlamSeen: null,
          botFlankSign: (hIdx % 2 === 0 ? 1 : -1),
          botThinkTimer: 0.15 + rng() * 0.2
        };
      }
      craters = [];
      shockwaves = [];
    }

    // Initialize immediately so render(ctx) looks complete before start()
    pickBossIds();
    for (var ci = 0; ci < players.length; ci++) {
      cardFlash[players[ci].id] = { timer: 0, color: '#FFE600', deltaText: '' };
    }
    resetArenaEntities();

    function toArenaCoords(canvasX, canvasY) {
      var ax = clamp(canvasX - ARENA_X, 14, ARENA_W - 14);
      var ay = clamp(canvasY - ARENA_Y, 14, ARENA_H - 14);
      return { x: ax, y: ay };
    }

    function isInsidePlayfield(canvasX, canvasY) {
      return canvasX >= 10 && canvasX <= 350 && canvasY >= 74 && canvasY <= 508;
    }

    function triggerBossSlam(tx, ty) {
      if (halftimeBannerTimer > 0) return false;
      var cx = clamp(tx, BOSS_RADIUS + 4, ARENA_W - BOSS_RADIUS - 4);
      var cy = clamp(ty, BOSS_RADIUS + 4, ARENA_H - BOSS_RADIUS - 4);

      if (boss.slam || boss.slamCd > 0 || boss.recoveryTimer > 0) {
        // Buffer latest tap briefly for snappy touch response
        boss.queuedSlam = { x: cx, y: cy, timer: 0.25 };
        boss.targetX = cx;
        boss.targetY = cy;
        boss.hasMoveTarget = true;
        return false;
      }

      boss.slam = {
        tx: cx,
        ty: cy,
        startX: boss.x,
        startY: boss.y,
        timer: BOSS_SLAM_DELAY,
        duration: BOSS_SLAM_DELAY,
        hitIds: {}
      };
      boss.queuedSlam = null;
      boss.targetX = cx;
      boss.targetY = cy;
      boss.hasMoveTarget = true;
      if (api.sfx && api.sfx.tap) api.sfx.tap();
      tapRipples.push({
        x: cx,
        y: cy,
        color: '#FF3366',
        life: 0.35,
        maxLife: 0.35
      });
      return true;
    }

    function triggerHunterAction(pid, tx, ty, wantDash) {
      if (halftimeBannerTimer > 0) return;
      var h = hunters[pid];
      if (!h || h.stunTimer > 0) return;

      var cx = clamp(tx, HUNTER_RADIUS + 2, ARENA_W - HUNTER_RADIUS - 2);
      var cy = clamp(ty, HUNTER_RADIUS + 2, ARENA_H - HUNTER_RADIUS - 2);
      h.targetX = cx;
      h.targetY = cy;
      h.hasTarget = true;

      var dx = cx - h.x;
      var dy = cy - h.y;
      var dist = hypot(dx, dy);
      if (dist > 2) {
        h.angle = Math.atan2(dy, dx);
      }

      if (wantDash) {
        if (h.dashCd <= 0 && h.dashTimer <= 0) {
          var nx = dist > 2 ? dx / dist : Math.cos(h.angle);
          var ny = dist > 2 ? dy / dist : Math.sin(h.angle);
          h.dashDirX = nx;
          h.dashDirY = ny;
          h.dashTimer = HUNTER_DASH_TIME;
          h.dashCd = HUNTER_DASH_CD;
          h.dashBuffer = null;
          if (pid === localId && api.sfx && api.sfx.tap) {
            api.sfx.tap();
          }
          var pl = getPlayerById(pid);
          addSparkBurst(h.x, h.y, (pl && pl.color) || '#00F0FF', 6, 70);
        } else {
          h.dashBuffer = { x: cx, y: cy, timer: 0.18 };
        }
      }
    }

    function executeBossSlamImpact() {
      var sl = boss.slam;
      if (!sl) return;
      var ix = sl.tx;
      var iy = sl.ty;

      // Boss lands on target point
      boss.x = ix;
      boss.y = iy;
      boss.slam = null;
      boss.recoveryTimer = BOSS_SLAM_RECOVERY;
      boss.slamCd = BOSS_SLAM_COOLDOWN;
      boss.stompSquash = 1.0;

      // Visual shockwaves & ground crater
      craters.push({
        x: ix,
        y: iy,
        r: BOSS_SLAM_RADIUS,
        life: 3.4,
        maxLife: 3.4
      });
      if (craters.length > 6) craters.shift();

      shockwaves.push({
        x: ix,
        y: iy,
        r: 12,
        maxR: BOSS_SLAM_RADIUS + 14,
        color: '#FF3366',
        life: 0.34,
        maxLife: 0.34
      });
      shockwaves.push({
        x: ix,
        y: iy,
        r: 8,
        maxR: BOSS_SLAM_RADIUS + 4,
        color: '#FFE600',
        life: 0.24,
        maxLife: 0.24
      });

      addSparkBurst(ix, iy, '#FF3366', 14, 150);
      addSparkBurst(ix, iy, '#FFE600', 8, 110);
      if (api.burst) api.burst(ARENA_X + ix, ARENA_Y + iy, '#FF3366', 12);
      if (api.shake) api.shake(7);

      // Evaluate hit against all hunters
      var crushedCount = 0;
      var hKeys = Object.keys(hunters);
      for (var i = 0; i < hKeys.length; i++) {
        var h = hunters[hKeys[i]];
        if (!h || h.invulnTimer > 0) continue;
        var dx = h.x - ix;
        var dy = h.y - iy;
        var dist = hypot(dx, dy);
        if (dist <= BOSS_SLAM_RADIUS + HUNTER_RADIUS * 0.65) {
          crushedCount++;
          h.stunTimer = HUNTER_STUN_TIME;
          h.invulnTimer = HUNTER_INVULN_TIME;
          h.dashTimer = 0;
          h.hitFlash = 0.55;
          // Knockback away from impact center
          var ka = dist > 1 ? Math.atan2(dy, dx) : rng() * Math.PI * 2;
          h.vx = Math.cos(ka) * 230;
          h.vy = Math.sin(ka) * 230;

          if (isHost) {
            api.addScore(h.id, SCORE_HUNTER_CRUSHED);
            api.addScore(bossId, SCORE_BOSS_CRUSH);
          }
          flashCard(h.id, '#FF3366', '-8');
          if (api.popup) {
            api.popup(ARENA_X + h.x, ARENA_Y + h.y - 16, 'EZ\u0130LD\u0130! -8', '#FF3366');
          }
          if (api.burst) {
            api.burst(ARENA_X + h.x, ARENA_Y + h.y, '#FF3366', 10);
          }
        }
      }

      if (crushedCount > 0) {
        var totalBossGain = crushedCount * SCORE_BOSS_CRUSH;
        flashCard(bossId, '#FFE600', '+' + totalBossGain);
        if (api.popup) {
          var label = crushedCount > 1
            ? crushedCount + 'x EZME! +' + totalBossGain
            : 'EZME! +' + totalBossGain;
          api.popup(ARENA_X + ix, ARENA_Y + iy - 34, label, '#FFE600');
        }
        if (api.sfx) {
          if (bossId === localId) {
            if (crushedCount > 1 && api.sfx.combo) api.sfx.combo(crushedCount);
            else if (api.sfx.good) api.sfx.good();
          } else if (api.sfx.bad) {
            api.sfx.bad();
          }
        }
        if (api.shake) api.shake(10);
      } else {
        if (api.sfx && api.sfx.tap) api.sfx.tap();
      }

      // Broadcast impact event to peers
      if (isHost && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'slam',
          x: Math.round(ix),
          y: Math.round(iy),
          hits: crushedCount
        });
      }
    }

    function checkBatteryAndChassisCollisions() {
      var bat = getBatteryPos();
      var hKeys = Object.keys(hunters);
      for (var i = 0; i < hKeys.length; i++) {
        var h = hunters[hKeys[i]];
        if (!h || h.stunTimer > 0) continue;

        // 1. Check Sırt Bataryası (Back Weak Point) hit first!
        var bdx = h.x - bat.x;
        var bdy = h.y - bat.y;
        var bDist = hypot(bdx, bdy);
        var hitThresh = HUNTER_RADIUS + BATTERY_HIT_RADIUS + (h.dashTimer > 0 ? 4 : 0);

        if (bDist <= hitThresh && h.batteryCd <= 0 && boss.batteryShield <= 0) {
          // Successful Back Battery Strike!
          h.batteryCd = HUNTER_BATTERY_CD;
          boss.batteryShield = BOSS_BATTERY_SHIELD;
          h.invulnTimer = Math.max(h.invulnTimer, 0.42);
          h.dashTimer = 0;
          // Crisp elastic recoil outward from battery
          var rAng = bDist > 1 ? Math.atan2(bdy, bdx) : bat.angle;
          h.vx = Math.cos(rAng) * 195;
          h.vy = Math.sin(rAng) * 195;

          boss.hitFlash = 0.35;
          boss.batteryHits++;
          if (boss.batteryHits >= BOSS_MAX_OVERLOAD) {
            boss.batteryHits = 0;
            boss.overloadTimer = 1.25;
            if (api.popup) {
              api.popup(ARENA_X + boss.x, ARENA_Y + boss.y - 42, 'A\u015eIRI Y\u00dcK!', '#00F0FF');
            }
          }

          if (isHost) {
            api.addScore(h.id, SCORE_HUNTER_BATTERY);
          }
          flashCard(h.id, '#00FF9D', '+16');

          shockwaves.push({
            x: bat.x,
            y: bat.y,
            r: 6,
            maxR: 34,
            color: '#00FF9D',
            life: 0.28,
            maxLife: 0.28
          });
          addSparkBurst(bat.x, bat.y, '#00FF9D', 12, 140);
          addSparkBurst(bat.x, bat.y, '#00F0FF', 8, 120);

          if (api.burst) api.burst(ARENA_X + bat.x, ARENA_Y + bat.y, '#00FF9D', 12);
          if (api.popup) {
            api.popup(ARENA_X + bat.x, ARENA_Y + bat.y - 18, '+16 BATARYA!', '#00FF9D');
          }
          if (api.shake) api.shake(5);
          if (api.sfx) {
            if (h.id === localId) {
              if (api.sfx.good) api.sfx.good();
            } else if (bossId === localId) {
              if (api.sfx.bad) api.sfx.bad();
            } else if (api.sfx.tap) {
              api.sfx.tap();
            }
          }

          if (isHost && api.broadcastPublic) {
            api.broadcastPublic({
              ev: 'battery',
              pid: h.id,
              x: Math.round(bat.x),
              y: Math.round(bat.y)
            });
          }
          continue;
        }

        // 2. Check solid armored Boss body pushback (prevents overlapping through front)
        var cdx = h.x - boss.x;
        var cdy = h.y - boss.y;
        var cDist = hypot(cdx, cdy);
        var minSep = BOSS_RADIUS + HUNTER_RADIUS;
        if (cDist < minSep && cDist > 0.01) {
          var nx = cdx / cDist;
          var ny = cdy / cDist;
          var push = minSep - cDist;
          h.x = clamp(h.x + nx * push, HUNTER_RADIUS + 2, ARENA_W - HUNTER_RADIUS - 2);
          h.y = clamp(h.y + ny * push, HUNTER_RADIUS + 2, ARENA_H - HUNTER_RADIUS - 2);
          // Slight metallic clang bounce if dashing into armored front
          if (h.dashTimer > 0) {
            h.dashTimer = 0;
            h.vx = nx * 130;
            h.vy = ny * 130;
            addSparkBurst(boss.x + nx * BOSS_RADIUS, boss.y + ny * BOSS_RADIUS, '#FFE600', 5, 80);
            if (h.id === localId && api.sfx && api.sfx.tap) {
              api.sfx.tap();
            }
          }
        }
      }
    }

    // Smart Bot Logic: Boss Bot targets the densest cluster centroid (ağırlık merkezi)
    function updateBossBot(dt) {
      var bossPlayer = getPlayerById(bossId);
      if (!bossPlayer || !bossPlayer.isBot) return;
      if (halftimeBannerTimer > 0) return;

      var cfg = BOT_BOSS_CFG[bossPlayer.difficulty] || BOT_BOSS_CFG.normal;

      // Gather active hunters
      var list = [];
      var hKeys = Object.keys(hunters);
      for (var i = 0; i < hKeys.length; i++) {
        var h = hunters[hKeys[i]];
        if (h) list.push(h);
      }
      if (list.length === 0) return;

      // Compute densest cluster centroid (ağırlık merkezi)
      var bestGroup = null;
      var bestScore = -1;
      for (var a = 0; a < list.length; a++) {
        var anchor = list[a];
        var members = [anchor];
        for (var b = 0; b < list.length; b++) {
          if (a === b) continue;
          var d = hypot(list[b].x - anchor.x, list[b].y - anchor.y);
          if (d <= cfg.clusterR) {
            members.push(list[b]);
          }
        }
        // Score cluster by member count primarily, then proximity to boss
        var avgDist = 0;
        for (var m = 0; m < members.length; m++) {
          avgDist += hypot(members[m].x - boss.x, members[m].y - boss.y);
        }
        avgDist /= members.length;
        var cScore = members.length * 1000 - avgDist;
        if (cScore > bestScore) {
          bestScore = cScore;
          bestGroup = members;
        }
      }

      var cx = 0;
      var cy = 0;
      for (var k = 0; k < bestGroup.length; k++) {
        var hm = bestGroup[k];
        var leadX = hm.x + hm.vx * cfg.lead;
        var leadY = hm.y + hm.vy * cfg.lead;
        cx += leadX;
        cy += leadY;
      }
      cx /= bestGroup.length;
      cy /= bestGroup.length;

      // Boss gently stalks toward the cluster centroid while waiting
      boss.targetX = clamp(cx, BOSS_RADIUS + 8, ARENA_W - BOSS_RADIUS - 8);
      boss.targetY = clamp(cy, BOSS_RADIUS + 8, ARENA_H - BOSS_RADIUS - 8);
      boss.hasMoveTarget = true;

      if (boss.slam || boss.recoveryTimer > 0 || boss.slamCd > 0) return;

      boss.botPause -= dt;
      if (boss.botPause <= 0) {
        var aimX = cx + (rng() - 0.5) * 2 * cfg.scatter;
        var aimY = cy + (rng() - 0.5) * 2 * cfg.scatter;
        triggerBossSlam(aimX, aimY);
        boss.botPause = cfg.pauseMin + rng() * (cfg.pauseMax - cfg.pauseMin);
      }
    }

    // Smart Bot Logic: Hunter Bots instantly dodge red warning ring, then flank behind Boss to hit Back Battery
    function updateHunterBots(dt) {
      if (halftimeBannerTimer > 0) return;
      var bat = getBatteryPos();
      var hKeys = Object.keys(hunters);

      for (var i = 0; i < hKeys.length; i++) {
        var pid = hKeys[i];
        var pl = getPlayerById(pid);
        if (!pl || !pl.isBot) continue;
        var h = hunters[pid];
        if (!h || h.stunTimer > 0) continue;

        var cfg = BOT_HUNTER_CFG[pl.difficulty] || BOT_HUNTER_CFG.normal;

        // Priority 1: Instant escape from red warning ring!
        if (boss.slam) {
          var sx = boss.slam.tx;
          var sy = boss.slam.ty;
          var dSlam = hypot(h.x - sx, h.y - sy);
          if (dSlam < BOSS_SLAM_RADIUS + HUNTER_RADIUS + 18) {
            if (h.botSlamSeen !== boss.slam) {
              h.botSlamSeen = boss.slam;
              h.botDodgeWait = cfg.reactDelay;
            }
            if (h.botDodgeWait > 0) {
              h.botDodgeWait -= dt;
            } else {
              // Escape radially outward, preferring direction with arena clearance & toward Boss back
              var baseEsc = dSlam > 1 ? Math.atan2(h.y - sy, h.x - sx) : Math.atan2(bat.y - sy, bat.x - sx);
              var bestEscX = h.x + Math.cos(baseEsc) * 95;
              var bestEscY = h.y + Math.sin(baseEsc) * 95;
              var bestEscScore = -9999;
              var offsets = [0, 0.55, -0.55, 1.1, -1.1, 1.7, -1.7];
              for (var oi = 0; oi < offsets.length; oi++) {
                var ang = baseEsc + offsets[oi];
                var candX = clamp(h.x + Math.cos(ang) * 96, 18, ARENA_W - 18);
                var candY = clamp(h.y + Math.sin(ang) * 96, 18, ARENA_H - 18);
                var clearSlam = hypot(candX - sx, candY - sy);
                var distToBat = hypot(candX - bat.x, candY - bat.y);
                var score = clearSlam * 2.2 - distToBat * 0.45;
                if (score > bestEscScore) {
                  bestEscScore = score;
                  bestEscX = candX;
                  bestEscY = candY;
                }
              }
              triggerHunterAction(pid, bestEscX, bestEscY, true);
              continue;
            }
          }
        } else {
          h.botSlamSeen = null;
        }

        // Priority 2: Flank around to Boss's back angle and strike the Sırt Bataryası!
        h.botThinkTimer -= dt;
        if (h.botThinkTimer > 0) continue;
        h.botThinkTimer = 0.09 + rng() * 0.07;

        var backAngle = boss.angle + Math.PI;
        var hunterAngleFromBoss = Math.atan2(h.y - boss.y, h.x - boss.x);
        var angleToBack = normAngle(backAngle - hunterAngleFromBoss);
        var distToBat = hypot(bat.x - h.x, bat.y - h.y);

        // If on cooldown right after scoring a battery hit, orbit safely slightly outside
        if (h.batteryCd > 0.15) {
          var orbitAng = backAngle + h.botFlankSign * 0.9;
          var orbitX = clamp(boss.x + Math.cos(orbitAng) * 86, 20, ARENA_W - 20);
          var orbitY = clamp(boss.y + Math.sin(orbitAng) * 86, 20, ARENA_H - 20);
          triggerHunterAction(pid, orbitX, orbitY, false);
          continue;
        }

        // If Hunter is in front of Boss (|angleToBack| > 0.95 rad), curve around flank!
        if (Math.abs(angleToBack) > 0.95) {
          var stepSign = angleToBack >= 0 ? 1 : -1;
          var flankAng = hunterAngleFromBoss + stepSign * 0.85;
          var flankR = BOSS_RADIUS + 56;
          var fx = clamp(boss.x + Math.cos(flankAng) * flankR + (rng() - 0.5) * cfg.flankJitter, 20, ARENA_W - 20);
          var fy = clamp(boss.y + Math.sin(flankAng) * flankR + (rng() - 0.5) * cfg.flankJitter, 20, ARENA_H - 20);
          // Avoid dashing directly into an active slam zone
          var safeFlank = !boss.slam || hypot(fx - boss.slam.tx, fy - boss.slam.ty) > BOSS_SLAM_RADIUS + 14;
          var shouldDashFlank = safeFlank && distToBat > 68 && rng() < cfg.dashRate * 0.65;
          triggerHunterAction(pid, fx, fy, shouldDashFlank);
        } else {
          // Aligned behind Boss! Strike the Back Battery!
          var strikeX = clamp(bat.x + (rng() - 0.5) * cfg.aimSpread, 16, ARENA_W - 16);
          var strikeY = clamp(bat.y + (rng() - 0.5) * cfg.aimSpread, 16, ARENA_H - 16);
          var safeStrike = !boss.slam || hypot(strikeX - boss.slam.tx, strikeY - boss.slam.ty) > BOSS_SLAM_RADIUS + 10;
          if (safeStrike) {
            var shouldDash = (distToBat < 115 && rng() < cfg.dashRate) || boss.recoveryTimer > 0;
            triggerHunterAction(pid, strikeX, strikeY, shouldDash);
          }
        }
      }
    }

    function performHalftimeSwap() {
      halftimeDone = true;
      half = 2;
      bossId = half2BossId;
      halftimeBannerTimer = HALFTIME_FREEZE;
      resetArenaEntities();

      if (api.sfx && api.sfx.start) api.sfx.start();
      if (api.shake) api.shake(8);
      if (api.burst) {
        api.burst(LOGICAL_W * 0.5, ARENA_Y + ARENA_H * 0.5, '#FFE600', 18);
        api.burst(LOGICAL_W * 0.5, ARENA_Y + ARENA_H * 0.5, '#FF3366', 14);
      }
      if (isHost && api.broadcastPublic) {
        api.broadcastPublic({
          ev: 'halftime',
          bossId: bossId,
          half: 2
        });
      }
    }

    function applyKeyStep(dx, dy) {
      if (halftimeBannerTimer > 0) return;
      var len = hypot(dx, dy);
      if (len === 0) return;
      dx /= len;
      dy /= len;

      if (localId === bossId) {
        var bx = clamp(boss.x + dx * 68, BOSS_RADIUS + 4, ARENA_W - BOSS_RADIUS - 4);
        var by = clamp(boss.y + dy * 68, BOSS_RADIUS + 4, ARENA_H - BOSS_RADIUS - 4);
        pointerArenaX = bx;
        pointerArenaY = by;
        if (isHost) {
          boss.targetX = bx;
          boss.targetY = by;
          boss.hasMoveTarget = true;
        } else if (api.sendAction) {
          api.sendAction({ type: 'bossMove', x: Math.round(bx), y: Math.round(by) });
        }
      } else {
        var h = hunters[localId];
        if (!h || h.stunTimer > 0) return;
        var hx = clamp(h.x + dx * 76, HUNTER_RADIUS + 2, ARENA_W - HUNTER_RADIUS - 2);
        var hy = clamp(h.y + dy * 76, HUNTER_RADIUS + 2, ARENA_H - HUNTER_RADIUS - 2);
        if (isHost) {
          triggerHunterAction(localId, hx, hy, true);
        } else if (api.sendAction) {
          api.sendAction({ type: 'tap', x: Math.round(hx), y: Math.round(hy) });
        }
      }
    }

    function updateBossPhysics(dt) {
      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
      if (boss.stompSquash > 0) boss.stompSquash = Math.max(0, boss.stompSquash - dt * 3.4);
      if (boss.overloadTimer > 0) boss.overloadTimer = Math.max(0, boss.overloadTimer - dt);
      if (boss.batteryShield > 0) boss.batteryShield = Math.max(0, boss.batteryShield - dt);
      if (boss.recoveryTimer > 0) boss.recoveryTimer = Math.max(0, boss.recoveryTimer - dt);
      if (boss.slamCd > 0 && !boss.slam && boss.recoveryTimer <= 0) {
        boss.slamCd = Math.max(0, boss.slamCd - dt);
      }

      if (boss.queuedSlam) {
        boss.queuedSlam.timer -= dt;
        if (boss.queuedSlam.timer <= 0) {
          boss.queuedSlam = null;
        } else if (!boss.slam && boss.slamCd <= 0 && boss.recoveryTimer <= 0) {
          var q = boss.queuedSlam;
          boss.queuedSlam = null;
          triggerBossSlam(q.x, q.y);
        }
      }

      if (boss.slam) {
        boss.slam.timer -= dt;
        // Turn toward slam target during early windup, then lock orientation!
        var progress = 1 - Math.max(0, boss.slam.timer) / boss.slam.duration;
        if (progress < 0.45) {
          var toTargetAng = Math.atan2(boss.slam.ty - boss.y, boss.slam.tx - boss.x);
          boss.angle = moveAngleToward(boss.angle, toTargetAng, BOSS_TURN_SPEED * 1.4 * dt);
        }
        // Leap arc during final 0.22s of windup
        if (progress > 0.65) {
          var leapT = (progress - 0.65) / 0.35;
          var smooth = leapT * leapT * (3 - 2 * leapT);
          boss.x = lerp(boss.slam.startX, boss.slam.tx, smooth);
          boss.y = lerp(boss.slam.startY, boss.slam.ty, smooth);
        }
        if (boss.slam.timer <= 0) {
          executeBossSlamImpact();
        }
        return;
      }

      // Normal stalking movement & turning
      var turnRate = (boss.recoveryTimer > 0 || boss.overloadTimer > 0)
        ? BOSS_RECOVERY_TURN
        : BOSS_TURN_SPEED;
      var moveRate = boss.overloadTimer > 0 ? BOSS_MOVE_SPEED * 0.55 : BOSS_MOVE_SPEED;

      if (boss.hasMoveTarget) {
        var dx = boss.targetX - boss.x;
        var dy = boss.targetY - boss.y;
        var dist = hypot(dx, dy);
        if (dist > 6) {
          var desiredAng = Math.atan2(dy, dx);
          boss.angle = moveAngleToward(boss.angle, desiredAng, turnRate * dt);
          if (boss.recoveryTimer <= 0) {
            var step = Math.min(dist, moveRate * dt);
            boss.x = clamp(boss.x + (dx / dist) * step, BOSS_RADIUS + 4, ARENA_W - BOSS_RADIUS - 4);
            boss.y = clamp(boss.y + (dy / dist) * step, BOSS_RADIUS + 4, ARENA_H - BOSS_RADIUS - 4);
            boss.stepPhase += dt * 7;
          }
        }
      }
    }

    function updateHuntersPhysics(dt) {
      var hKeys = Object.keys(hunters);
      for (var i = 0; i < hKeys.length; i++) {
        var h = hunters[hKeys[i]];
        if (!h) continue;

        if (h.stunTimer > 0) h.stunTimer = Math.max(0, h.stunTimer - dt);
        if (h.invulnTimer > 0) h.invulnTimer = Math.max(0, h.invulnTimer - dt);
        if (h.batteryCd > 0) h.batteryCd = Math.max(0, h.batteryCd - dt);
        if (h.dashCd > 0) h.dashCd = Math.max(0, h.dashCd - dt);
        if (h.hitFlash > 0) h.hitFlash = Math.max(0, h.hitFlash - dt);

        // Execute buffered dash immediately when cooldown finishes
        if (h.dashBuffer) {
          h.dashBuffer.timer -= dt;
          if (h.dashBuffer.timer <= 0) {
            h.dashBuffer = null;
          } else if (h.dashCd <= 0 && h.dashTimer <= 0 && h.stunTimer <= 0) {
            var buf = h.dashBuffer;
            h.dashBuffer = null;
            triggerHunterAction(h.id, buf.x, buf.y, true);
          }
        }

        if (h.dashTimer > 0 && h.stunTimer <= 0) {
          h.dashTimer = Math.max(0, h.dashTimer - dt);
          h.vx = h.dashDirX * HUNTER_DASH_SPEED;
          h.vy = h.dashDirY * HUNTER_DASH_SPEED;
          // Record dash afterimage trail
          h.trail.push({ x: h.x, y: h.y, life: 0.16 });
          if (h.trail.length > 6) h.trail.shift();
        } else if (h.stunTimer > 0) {
          // Knockback friction while stunned
          h.vx *= Math.pow(0.06, dt);
          h.vy *= Math.pow(0.06, dt);
        } else if (h.hasTarget) {
          var dx = h.targetX - h.x;
          var dy = h.targetY - h.y;
          var dist = hypot(dx, dy);
          if (dist > 5) {
            var targetVx = (dx / dist) * HUNTER_WALK_SPEED;
            var targetVy = (dy / dist) * HUNTER_WALK_SPEED;
            h.vx = lerp(h.vx, targetVx, Math.min(1, dt * 11));
            h.vy = lerp(h.vy, targetVy, Math.min(1, dt * 11));
            h.angle = Math.atan2(dy, dx);
          } else {
            h.vx *= Math.pow(0.01, dt);
            h.vy *= Math.pow(0.01, dt);
            h.hasTarget = false;
          }
        } else {
          h.vx *= Math.pow(0.01, dt);
          h.vy *= Math.pow(0.01, dt);
        }

        h.x = clamp(h.x + h.vx * dt, HUNTER_RADIUS + 2, ARENA_W - HUNTER_RADIUS - 2);
        h.y = clamp(h.y + h.vy * dt, HUNTER_RADIUS + 2, ARENA_H - HUNTER_RADIUS - 2);

        // Update trail decay
        for (var ti = h.trail.length - 1; ti >= 0; ti--) {
          h.trail[ti].life -= dt;
          if (h.trail[ti].life <= 0) h.trail.splice(ti, 1);
        }
      }
    }

    function updateEffects(dt) {
      var i;
      for (i = craters.length - 1; i >= 0; i--) {
        craters[i].life -= dt;
        if (craters[i].life <= 0) craters.splice(i, 1);
      }
      for (i = shockwaves.length - 1; i >= 0; i--) {
        var sw = shockwaves[i];
        sw.life -= dt;
        var t = 1 - Math.max(0, sw.life) / sw.maxLife;
        sw.r = lerp(8, sw.maxR, t);
        if (sw.life <= 0) shockwaves.splice(i, 1);
      }
      for (i = tapRipples.length - 1; i >= 0; i--) {
        tapRipples[i].life -= dt;
        if (tapRipples[i].life <= 0) tapRipples.splice(i, 1);
      }
      for (i = sparks.length - 1; i >= 0; i--) {
        var sp = sparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.15, dt);
        sp.vy *= Math.pow(0.15, dt);
        if (sp.life <= 0) sparks.splice(i, 1);
      }
      var fKeys = Object.keys(cardFlash);
      for (i = 0; i < fKeys.length; i++) {
        var cf = cardFlash[fKeys[i]];
        if (cf && cf.timer > 0) cf.timer = Math.max(0, cf.timer - dt);
      }
    }

    function broadcastSnapshot() {
      if (!isHost || !api.broadcastPublic) return;
      var hArr = [];
      var hKeys = Object.keys(hunters);
      for (var i = 0; i < hKeys.length; i++) {
        var h = hunters[hKeys[i]];
        hArr.push({
          id: h.id,
          x: Math.round(h.x),
          y: Math.round(h.y),
          a: Number(h.angle.toFixed(2)),
          d: h.dashTimer > 0 ? 1 : 0,
          s: h.stunTimer > 0 ? 1 : 0
        });
      }
      api.broadcastPublic({
        ev: 'sync',
        half: half,
        bossId: bossId,
        h1Boss: half1BossId,
        h2Boss: half2BossId,
        ht: Number(halftimeBannerTimer.toFixed(2)),
        bx: Math.round(boss.x),
        by: Math.round(boss.y),
        ba: Number(boss.angle.toFixed(2)),
        bh: boss.batteryHits,
        bo: boss.overloadTimer > 0 ? 1 : 0,
        slam: boss.slam ? {
          tx: Math.round(boss.slam.tx),
          ty: Math.round(boss.slam.ty),
          t: Number(boss.slam.timer.toFixed(2))
        } : null,
        hunters: hArr
      });
    }

    // ==================== RENDERING HELPERS ====================

    function renderTopBanner(ctx) {
      var localIsBoss = localId === bossId;
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 7);
      var roleColor = localIsBoss ? '#FF3366' : '#00F0FF';
      var borderColor = halftimeBannerTimer > 0
        ? '#FFE600'
        : (localIsBoss ? (pulse > 0.5 ? '#FF3366' : '#FFE600') : (pulse > 0.5 ? '#00F0FF' : '#00FF9D'));

      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#121428', borderColor, '#070812');

      // Glowing top neon strip inside banner
      ctx.fillStyle = roleColor;
      ctx.fillRect(BANNER_X + 4, BANNER_Y + 4, BANNER_W - 8, 3);

      // Left Role Pill (y center = 28 -> 12px from pill top/bottom, 18px from banner top)
      var roleText = localIsBoss ? 'ROL: DEV BOSS' : 'ROL: AVCI';
      drawBox(ctx, 18, 16, 134, 24, localIsBoss ? '#3B0F24' : '#0C2D3D', roleColor, null);
      drawText(ctx, roleText, 85, 28, 10, localIsBoss ? '#FFE600' : '#00F0FF', 'center', '#0B0C18');

      // Right Half & Swap Indicator Pill
      var halfText;
      if (half === 1) {
        var toSwap = Math.max(0, Math.ceil(currentTimeLeft - HALFTIME_SEC));
        halfText = '1.YARI • DE\u011e\u0130\u015e: ' + toSwap + 's';
      } else {
        halfText = '2.YARI • SON RAUND';
      }
      drawBox(ctx, 162, 16, 180, 24, '#1A1E3A', half === 2 ? '#FFE600' : '#B366FF', null);
      drawText(ctx, halfText, 252, 28, 9, half === 2 ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

      // Bottom tactical line inside banner (y = 53 -> 15px from bottom border >= 12px)
      var tipText = localIsBoss
        ? 'DOKUN & KIRMIZI HALKAYLA AVCILARI EZ! (+18)'
        : 'DOKUN & ATIL! BOSS SIRT BATARYASINI VUR! (+16)';
      drawText(ctx, tipText, LOGICAL_W * 0.5, 53, 9, '#F4F6FF', 'center', '#0B0C18');
    }

    function renderSubHud(ctx) {
      drawBox(ctx, SUBHUD_X, SUBHUD_Y, SUBHUD_W, SUBHUD_H, '#14172E', '#2D3466', '#070812');

      var bossPlayer = getPlayerById(bossId);
      var bossName = bossPlayer ? bossPlayer.name.slice(0, 7) : 'BOSS';

      // Left: Boss tag
      drawText(ctx, 'BOSS: ' + bossName, SUBHUD_X + 10, SUBHUD_Y + 15, 9, '#FF3366', 'left', '#0B0C18');

      // Right: Battery Overload Meter (5 segments)
      drawText(ctx, 'BATARYA', SUBHUD_X + 178, SUBHUD_Y + 15, 8, '#00FF9D', 'right', '#0B0C18');
      var segStartX = SUBHUD_X + 186;
      var segY = SUBHUD_Y + 9;
      var segW = 22;
      var segGap = 4;
      for (var i = 0; i < BOSS_MAX_OVERLOAD; i++) {
        var filled = boss.overloadTimer > 0 || i < boss.batteryHits;
        var sx = segStartX + i * (segW + segGap);
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(sx, segY, segW, 12);
        if (filled) {
          ctx.fillStyle = boss.overloadTimer > 0
            ? ((Math.floor(animTime * 14) % 2 === 0) ? '#FFE600' : '#00F0FF')
            : '#00FF9D';
          ctx.fillRect(sx + 2, segY + 2, segW - 4, 8);
        } else {
          ctx.fillStyle = '#242A52';
          ctx.fillRect(sx + 2, segY + 2, segW - 4, 8);
        }
      }
    }

    function renderArenaBackground(ctx) {
      // Outer neon frame around 320x360 arena
      var localIsBoss = localId === bossId;
      var frameCol = halftimeBannerTimer > 0 ? '#FFE600' : (localIsBoss ? '#FF3366' : '#00F0FF');
      drawBox(ctx, ARENA_X - 3, ARENA_Y - 3, ARENA_W + 6, ARENA_H + 6, '#0D1022', frameCol, '#060710');

      // Clipped interior 320x360
      ctx.save();
      ctx.beginPath();
      ctx.rect(ARENA_X, ARENA_Y, ARENA_W, ARENA_H);
      ctx.clip();

      // Base dark steel floor with crisp pixel grid texture
      pxTileTexture(ctx, ARENA_X, ARENA_Y, ARENA_W, ARENA_H, 'grid');

      // 32x32 cyber grid tiles
      var tile = 32;
      for (var gy = 0; gy < ARENA_H; gy += tile) {
        for (var gx = 0; gx < ARENA_W; gx += tile) {
          var odd = ((gx / tile) + (gy / tile)) % 2 === 0;
          ctx.fillStyle = odd ? 'rgba(27, 25, 54, 0.58)' : 'rgba(18, 16, 36, 0.58)';
          ctx.fillRect(Math.round(ARENA_X + gx + 1), Math.round(ARENA_Y + gy + 1), tile - 2, tile - 2);
          // Subtle corner rivets
          ctx.fillStyle = '#27264D';
          ctx.fillRect(Math.round(ARENA_X + gx + 3), Math.round(ARENA_Y + gy + 3), 2, 2);
        }
      }

      // Arena Center Meka-Arena Emblem (pixel-staircase rings)
      var midX = Math.round(ARENA_X + ARENA_W * 0.5);
      var midY = Math.round(ARENA_Y + ARENA_H * 0.5);
      pxStrokeCircle(ctx, midX, midY, 54, 'rgba(0, 240, 255, 0.16)', 2);
      pxStrokeCircle(ctx, midX, midY, 34, 'rgba(255, 51, 102, 0.14)', 2);
      ctx.fillStyle = 'rgba(255, 230, 0, 0.10)';
      ctx.fillRect(midX - 64, midY - 1, 128, 2);
      ctx.fillRect(midX - 1, midY - 64, 2, 128);

      // Industrial yellow/dark caution corner plates
      var corners = [
        { x: ARENA_X + 4, y: ARENA_Y + 4 },
        { x: ARENA_X + ARENA_W - 22, y: ARENA_Y + 4 },
        { x: ARENA_X + 4, y: ARENA_Y + ARENA_H - 22 },
        { x: ARENA_X + ARENA_W - 22, y: ARENA_Y + ARENA_H - 22 }
      ];
      for (var c = 0; c < corners.length; c++) {
        ctx.fillStyle = '#1E2342';
        ctx.fillRect(Math.round(corners[c].x), Math.round(corners[c].y), 18, 18);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(Math.round(corners[c].x + 2), Math.round(corners[c].y + 2), 6, 4);
        ctx.fillRect(Math.round(corners[c].x + 10), Math.round(corners[c].y + 12), 6, 4);
      }

      // Ground Crush Craters (stepped pixel rings & cracks)
      for (var i = 0; i < craters.length; i++) {
        var cr = craters[i];
        var alpha = clamp(cr.life / cr.maxLife, 0, 1) * 0.55;
        var crX = Math.round(ARENA_X + cr.x);
        var crY = Math.round(ARENA_Y + cr.y);
        ctx.save();
        ctx.globalAlpha = alpha;
        pxFillCircle(ctx, crX, crY, cr.r * 0.72, '#121024');
        pxStrokeCircle(ctx, crX, crY, cr.r * 0.78, '#FF3366', 2);
        // Pixel crack lines
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(crX - 12, crY - 2, 24, 2);
        ctx.fillRect(crX - 2, crY - 12, 2, 24);
        ctx.restore();
      }

      // Tap feedback ripples
      for (var ri = 0; ri < tapRipples.length; ri++) {
        var rp = tapRipples[ri];
        var rt = 1 - clamp(rp.life / rp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = 1 - rt;
        pxStrokeCircle(ctx, Math.round(ARENA_X + rp.x), Math.round(ARENA_Y + rp.y), 6 + rt * 18, rp.color, 2);
        ctx.restore();
      }
    }

    function renderSlamWarningRing(ctx) {
      if (!boss.slam) return;
      var sl = boss.slam;
      var sx = Math.round(ARENA_X + sl.tx);
      var sy = Math.round(ARENA_Y + sl.ty);
      var progress = clamp(1 - sl.timer / sl.duration, 0, 1);
      var flashFast = sl.timer < 0.16 && Math.floor(animTime * 28) % 2 === 0;

      // Danger red dithered warning zone + expanding inner charge disc showing exact 0.65s countdown
      ctx.save();
      ctx.globalAlpha = flashFast ? 0.52 : 0.34;
      pxDitherRadial(ctx, sx, sy, BOSS_SLAM_RADIUS, flashFast ? '#FFFBE6' : '#FF3366', flashFast ? 0.62 : 0.45);
      ctx.globalAlpha = flashFast ? 0.55 : 0.38;
      pxFillCircle(ctx, sx, sy, Math.max(4, BOSS_SLAM_RADIUS * progress), flashFast ? '#FFE600' : '#FF3366');
      ctx.globalAlpha = 1;

      // Crisp outer warning ring
      pxStrokeCircle(ctx, sx, sy, BOSS_SLAM_RADIUS, flashFast ? '#FFFBE6' : '#FF3366', 4);

      // Pixel reticle crosshairs
      ctx.fillStyle = flashFast ? '#FFE600' : '#FF3366';
      ctx.fillRect(sx - 10, sy - 1, 20, 2);
      ctx.fillRect(sx - 1, sy - 10, 2, 20);
      // Corner lock brackets
      var br = BOSS_SLAM_RADIUS - 6;
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(sx - br, sy - 2, 6, 4);
      ctx.fillRect(sx + br - 6, sy - 2, 6, 4);
      ctx.fillRect(sx - 2, sy - br, 4, 6);
      ctx.fillRect(sx - 2, sy + br - 6, 4, 6);
      ctx.restore();

      // Danger exclamation badge
      drawText(ctx, 'EZME!', sx, sy - BOSS_SLAM_RADIUS + 12, 9, flashFast ? '#FFE600' : '#FFFBE6', 'center', '#121024');
    }

    function renderBoss(ctx) {
      var bx = Math.round(ARENA_X + boss.x);
      var by = Math.round(ARENA_Y + boss.y);
      var bat = getBatteryPos();
      var batX = Math.round(ARENA_X + bat.x);
      var batY = Math.round(ARENA_Y + bat.y);

      // Calculate leap height during slam windup for awesome 3D stomp feel
      var jumpOffset = 0;
      if (boss.slam) {
        var prog = clamp(1 - boss.slam.timer / boss.slam.duration, 0, 1);
        if (prog > 0.35) {
          var arc = Math.sin(((prog - 0.35) / 0.65) * Math.PI);
          jumpOffset = Math.round(arc * 22);
        }
      }

      // Stepped deep purple-navy contact shadow
      pxContactShadow(
        ctx,
        bx,
        by + 12,
        Math.max(8, Math.round(BOSS_RADIUS + 4 - jumpOffset * 0.25)),
        Math.max(4, Math.round(16 - jumpOffset * 0.18))
      );

      // Pulsing Back Battery Target Halo (pixel-staircase ring + dither glow around weak point)
      var batPulse = 0.5 + 0.5 * Math.sin(animTime * 11);
      var localIsHunter = localId !== bossId;
      var haloCol = boss.overloadTimer > 0 ? '#FFE600' : '#00FF9D';
      ctx.save();
      ctx.globalAlpha = 0.26 + batPulse * 0.20;
      pxDitherRadial(ctx, batX, Math.round(batY - jumpOffset * 0.6), BATTERY_RADIUS + 6, haloCol, 0.45);
      ctx.globalAlpha = 0.55 + batPulse * 0.45;
      pxStrokeCircle(ctx, batX, Math.round(batY - jumpOffset * 0.6), BATTERY_RADIUS + 3 + batPulse * 3, haloCol, localIsHunter ? 2 : 2);
      ctx.restore();

      // Boss rotated mech body
      ctx.save();
      ctx.translate(bx, Math.round(by - jumpOffset));
      ctx.rotate(boss.angle);

      // Stomp squash/stretch
      var sxScale = 1 + boss.stompSquash * 0.18;
      var syScale = 1 - boss.stompSquash * 0.14;
      ctx.scale(sxScale, syScale);

      var legSwing = Math.round(Math.sin(boss.stepPhase) * 4);
      var hitWhite = boss.hitFlash > 0 && Math.floor(animTime * 30) % 2 === 0;

      // 4 Articulated Hydraulic Mech Legs
      ctx.fillStyle = '#121024';
      ctx.fillRect(-18 + legSwing, -31, 14, 10);
      ctx.fillRect(6 - legSwing, -31, 14, 10);
      ctx.fillRect(-18 - legSwing, 21, 14, 10);
      ctx.fillRect(6 + legSwing, 21, 14, 10);

      ctx.fillStyle = '#4B558A';
      ctx.fillRect(-16 + legSwing, -29, 10, 6);
      ctx.fillRect(8 - legSwing, -29, 10, 6);
      ctx.fillRect(-16 - legSwing, 23, 10, 6);
      ctx.fillRect(8 + legSwing, 23, 10, 6);

      // Heavy Steel Outer Chassis Outline
      ctx.fillStyle = '#121024';
      ctx.fillRect(-26, -24, 52, 48);
      ctx.fillRect(-22, -27, 44, 54);
      ctx.fillRect(-29, -18, 58, 36);

      // Giant Neon Lemon Armor Plating
      ctx.fillStyle = hitWhite ? '#FFFBE6' : '#FFE600';
      ctx.fillRect(-23, -21, 46, 42);
      ctx.fillRect(-19, -24, 38, 48);
      ctx.fillRect(-26, -15, 52, 30);

      // Armor Highlight & Metallic Bevel Shadows
      ctx.fillStyle = hitWhite ? '#FFFBE6' : '#FFF7A8';
      ctx.fillRect(-16, -20, 28, 6);
      ctx.fillRect(-12, -14, 22, 4);

      ctx.fillStyle = hitWhite ? '#FFE600' : '#D4A000';
      ctx.fillRect(-18, 13, 36, 8);
      ctx.fillRect(-23, 6, 8, 12);

      // Front Heavy Ram Bumper (Armored front facing +X)
      ctx.fillStyle = '#1B1936';
      ctx.fillRect(14, -18, 13, 36);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(18, -15, 6, 8);
      ctx.fillRect(18, 7, 6, 8);
      // Center Angry Visor Eyes (facing +X)
      ctx.fillStyle = '#121024';
      ctx.fillRect(8, -13, 10, 26);
      ctx.fillStyle = boss.slam ? '#FFFBE6' : '#FF3366';
      ctx.fillRect(11, -10, 5, 7);
      ctx.fillRect(11, 3, 5, 7);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(13, -8, 2, 3);
      ctx.fillRect(13, 5, 2, 3);

      // Center Mech Hatch + Cyber Leaf Antenna
      ctx.fillStyle = '#252B54';
      ctx.fillRect(-10, -10, 16, 20);
      ctx.fillStyle = '#00FF9D';
      ctx.fillRect(-6, -6, 8, 4);
      ctx.fillRect(-2, -10, 6, 4);
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(-5, 2, 6, 4);

      // SIRTI BATARYASI (Glowing Weak Point mounted at -X rear)
      var batCoreCol = (boss.recoveryTimer > 0 || boss.overloadTimer > 0)
        ? (batPulse > 0.5 ? '#FFE600' : '#FFFBE6')
        : (batPulse > 0.5 ? '#00FF9D' : '#00F0FF');

      // Battery Housing Bracket
      ctx.fillStyle = '#121024';
      ctx.fillRect(-35, -13, 14, 26);
      ctx.fillStyle = '#26325C';
      ctx.fillRect(-33, -11, 10, 22);
      // Glowing Neon Core Cells
      ctx.fillStyle = batCoreCol;
      ctx.fillRect(-32, -9, 8, 18);
      ctx.fillStyle = '#FFFBE6';
      ctx.fillRect(-30, -5, 4, 10);
      // Top & Bottom Battery Terminals
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(-34, -14, 8, 3);
      ctx.fillRect(-34, 11, 8, 3);

      ctx.restore();

      // Clear world-space callout on Back Battery when local player is Hunter
      if (localIsHunter) {
        drawText(ctx, '\u26a1', batX, batY - jumpOffset - 16, 11, '#00FF9D', 'center', '#121024');
      } else {
        // When local player is Boss, show subtle gold crown/SEN indicator above Boss
        drawText(ctx, 'SEN (BOSS)', bx, by - jumpOffset - 36, 9, '#FFE600', 'center', '#121024');
      }
    }

    function renderHunters(ctx) {
      var hKeys = Object.keys(hunters);
      for (var i = 0; i < hKeys.length; i++) {
        var h = hunters[hKeys[i]];
        var pl = getPlayerById(h.id);
        if (!h || !pl) continue;

        var hx = Math.round(ARENA_X + h.x);
        var hy = Math.round(ARENA_Y + h.y);
        var col = pl.color || '#00F0FF';
        var isLocal = h.id === localId;

        // Dash afterimage trail
        for (var ti = 0; ti < h.trail.length; ti++) {
          var tr = h.trail[ti];
          var ta = clamp(tr.life / 0.16, 0, 1) * 0.55;
          ctx.save();
          ctx.globalAlpha = ta;
          ctx.fillStyle = col;
          ctx.fillRect(Math.round(ARENA_X + tr.x - 9), Math.round(ARENA_Y + tr.y - 9), 18, 18);
          ctx.restore();
        }

        // Invulnerability blink
        if (h.invulnTimer > 0 && Math.floor(animTime * 22) % 2 === 0 && h.stunTimer <= 0) {
          ctx.save();
          ctx.globalAlpha = 0.55;
        } else {
          ctx.save();
        }

        // Stepped deep purple-navy contact shadow
        pxContactShadow(ctx, hx, hy + 10, 12, 6);

        // Directional thruster nose indicator
        var noseX = Math.round(hx + Math.cos(h.angle) * 15);
        var noseY = Math.round(hy + Math.sin(h.angle) * 15);
        ctx.fillStyle = h.dashTimer > 0 ? '#FFFBE6' : col;
        ctx.fillRect(noseX - 3, noseY - 3, 6, 6);

        // Neon base ring (extra bright gold outer ring for Local player)
        if (isLocal) {
          pxStrokeCircle(ctx, hx, hy, HUNTER_RADIUS + 4, '#FFE600', 2);
        }

        pxFillCircle(ctx, hx, hy, HUNTER_RADIUS + 1, '#121024');
        pxStrokeCircle(ctx, hx, hy, HUNTER_RADIUS, h.hitFlash > 0 ? '#FF3366' : col, 2);

        // Render Player Avatar cleanly using p.avatarId
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, hx - 10, hy - 10, 20);
        } else {
          ctx.fillStyle = col;
          ctx.fillRect(hx - 7, hy - 7, 14, 14);
        }

        // Stunned dizzy stars
        if (h.stunTimer > 0) {
          var stAng = animTime * 11;
          for (var s = 0; s < 3; s++) {
            var sa = stAng + (s * Math.PI * 2) / 3;
            var sx = Math.round(hx + Math.cos(sa) * 13);
            var sy = Math.round(hy - 14 + Math.sin(sa) * 4);
            ctx.fillStyle = '#FFE600';
            ctx.fillRect(sx - 2, sy - 2, 4, 4);
          }
        }

        // Local Hunter "SEN" mini indicator
        if (isLocal) {
          drawText(ctx, 'SEN', hx, hy - 20, 8, '#FFE600', 'center', '#121024');
        }

        ctx.restore();
      }
    }

    function renderArenaEffects(ctx) {
      var i;
      for (i = 0; i < shockwaves.length; i++) {
        var sw = shockwaves[i];
        var alpha = clamp(sw.life / sw.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        pxStrokeCircle(ctx, Math.round(ARENA_X + sw.x), Math.round(ARENA_Y + sw.y), sw.r, sw.color, 4);
        ctx.restore();
      }

      for (i = 0; i < sparks.length; i++) {
        var sp = sparks[i];
        var sa = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = sa;
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(ARENA_X + sp.x - sp.size * 0.5), Math.round(ARENA_Y + sp.y - sp.size * 0.5), Math.round(sp.size), Math.round(sp.size));
        ctx.restore();
      }
    }

    function renderHalftimeOverlay(ctx) {
      if (halftimeBannerTimer <= 0) return;
      var localIsBoss = localId === bossId;
      ctx.save();
      ctx.fillStyle = 'rgba(11, 12, 24, 0.72)';
      ctx.fillRect(ARENA_X, ARENA_Y, ARENA_W, ARENA_H);
      ctx.restore();

      var bx = ARENA_X + 18;
      var by = ARENA_Y + 124;
      var bw = ARENA_W - 36;
      var bh = 112;
      drawBox(ctx, bx, by, bw, bh, '#191C38', '#FFE600', '#060710');

      drawText(ctx, 'DEVRE ARASI!', ARENA_X + ARENA_W * 0.5, by + 28, 16, '#FFE600', 'center', '#0B0C18');
      drawText(ctx, 'ROLLER DE\u011e\u0130\u015eT\u0130!', ARENA_X + ARENA_W * 0.5, by + 54, 11, '#F4F6FF', 'center', '#0B0C18');
      var newRole = localIsBoss ? 'YEN\u0130 ROL\u00dcN: DEV MEKA-L\u0130MON!' : 'YEN\u0130 ROL\u00dcN: \u00c7EV\u0130K AVCI!';
      drawText(ctx, newRole, ARENA_X + ARENA_W * 0.5, by + 84, 11, localIsBoss ? '#FF3366' : '#00F0FF', 'center', '#0B0C18');
    }

    function renderFootBar(ctx) {
      drawBox(ctx, FOOT_X, FOOT_Y, FOOT_W, FOOT_H, '#14172E', '#2D3466', '#070812');

      var localIsBoss = localId === bossId;
      var readyPct = 1;
      var statusLabel = '';
      var barCol = '#00FF9D';

      if (localIsBoss) {
        if (boss.slam) {
          readyPct = clamp(1 - boss.slam.timer / boss.slam.duration, 0, 1);
          statusLabel = 'EZME \u0130N\u0130YOR!';
          barCol = '#FF3366';
        } else if (boss.recoveryTimer > 0 || boss.slamCd > 0) {
          var rem = boss.recoveryTimer + boss.slamCd;
          readyPct = clamp(1 - rem / (BOSS_SLAM_RECOVERY + BOSS_SLAM_COOLDOWN), 0, 1);
          statusLabel = 'DOLUYOR';
          barCol = '#FF9933';
        } else {
          readyPct = 1;
          statusLabel = 'EZME HAZIR';
          barCol = '#FFE600';
        }
      } else {
        var lh = hunters[localId];
        if (lh && lh.stunTimer > 0) {
          readyPct = 0;
          statusLabel = 'SERSEMLED\u0130!';
          barCol = '#FF3366';
        } else if (lh && lh.dashCd > 0) {
          readyPct = clamp(1 - lh.dashCd / HUNTER_DASH_CD, 0, 1);
          statusLabel = 'ATILMA';
          barCol = '#00F0FF';
        } else {
          readyPct = 1;
          statusLabel = 'ATILMA HAZIR';
          barCol = '#00FF9D';
        }
      }

      // Cooldown gauge on left half
      var gaugeX = FOOT_X + 10;
      var gaugeY = FOOT_Y + 9;
      var gaugeW = 92;
      var gaugeH = 14;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(gaugeX, gaugeY, gaugeW, gaugeH);
      ctx.fillStyle = barCol;
      ctx.fillRect(gaugeX + 2, gaugeY + 2, Math.round((gaugeW - 4) * readyPct), gaugeH - 4);
      drawText(ctx, statusLabel, gaugeX + gaugeW + 8, FOOT_Y + 16, 9, barCol, 'left', '#0B0C18');

      // Score rules summary on right
      drawText(ctx, 'BATARYA +16 | EZME +18/-8', FOOT_X + FOOT_W - 10, FOOT_Y + 16, 8, '#B8C2F2', 'right', '#0B0C18');
    }

    function renderScoreboardCards(ctx) {
      var count = Math.min(4, players.length);
      for (var i = 0; i < count; i++) {
        var p = players[i];
        var cx = CARD_START_X + i * CARD_STEP_X;
        var cy = CARD_Y;
        var isLocal = p.id === localId;
        var isBoss = p.id === bossId;
        var cf = cardFlash[p.id];
        var flashing = cf && cf.timer > 0;

        var fillCol = isBoss ? '#271226' : '#151830';
        var borderCol = flashing
          ? cf.color
          : (isLocal ? '#FFE600' : (isBoss ? '#FF3366' : (p.color || '#3E4782')));

        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, '#070812');

        // Role Badge at top (y = 528 -> 14px from top 514 >= 12px)
        var badgeBg = isBoss ? '#FF3366' : '#0E3347';
        var badgeTxt = isBoss ? 'BOSS' : 'AVCI';
        var badgeCol = isBoss ? '#FFFFFF' : '#00F0FF';
        ctx.fillStyle = badgeBg;
        ctx.fillRect(cx + 8, cy + 7, CARD_W - 16, 14);
        drawText(ctx, badgeTxt, cx + CARD_W * 0.5, cy + 14, 8, badgeCol, 'center', '#0B0C18');

        // Avatar (32x32 centered at y = 539..571)
        var avX = cx + Math.floor((CARD_W - 32) * 0.5);
        var avY = cy + 25;
        ctx.fillStyle = '#0B0C18';
        ctx.fillRect(avX - 2, avY - 2, 36, 36);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, 32);
        } else {
          ctx.fillStyle = p.color || '#FFE600';
          ctx.fillRect(avX, avY, 32, 32);
        }

        // Player Name truncated to 7 chars (y = 585)
        var shortName = String(p.name || 'Oyuncu').slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W * 0.5, cy + 71, 9, isLocal ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

        // Live Score (y = 604 -> 22px from bottom 626 >= 12px)
        var scoreCol = flashing ? cf.color : (isBoss ? '#FF99B3' : '#00FF9D');
        var scoreStr = flashing && cf.deltaText ? String(p.score) + ' ' + cf.deltaText : String(p.score);
        drawText(ctx, scoreStr, cx + CARD_W * 0.5, cy + 91, flashing ? 11 : 14, scoreCol, 'center', '#0B0C18');
      }
    }

    // ==================== LIFECYCLE & EVENTS ====================

    function handleInputAt(canvasX, canvasY, wantDash, pid) {
      if (!started || destroyed || halftimeBannerTimer > 0) return;
      if (!isInsidePlayfield(canvasX, canvasY)) return;

      var pt = toArenaCoords(canvasX, canvasY);
      pointerArenaX = pt.x;
      pointerArenaY = pt.y;

      var actorId = pid || localId;
      if (!isHost && actorId === localId) {
        if (api.sendAction) {
          api.sendAction({
            type: wantDash ? 'tap' : 'move',
            x: Math.round(pt.x),
            y: Math.round(pt.y)
          });
        }
        tapRipples.push({
          x: pt.x,
          y: pt.y,
          color: actorId === bossId ? '#FF3366' : '#00F0FF',
          life: 0.28,
          maxLife: 0.28
        });
        return;
      }

      if (actorId === bossId) {
        if (wantDash) {
          triggerBossSlam(pt.x, pt.y);
        } else {
          boss.targetX = clamp(pt.x, BOSS_RADIUS + 4, ARENA_W - BOSS_RADIUS - 4);
          boss.targetY = clamp(pt.y, BOSS_RADIUS + 4, ARENA_H - BOSS_RADIUS - 4);
          boss.hasMoveTarget = true;
        }
      } else {
        triggerHunterAction(actorId, pt.x, pt.y, wantDash);
        if (wantDash && actorId === localId) {
          tapRipples.push({
            x: pt.x,
            y: pt.y,
            color: '#00F0FF',
            life: 0.28,
            maxLife: 0.28
          });
        }
      }
    }

    return {
      start: function () {
        started = true;
        elapsed = 0;
        currentTimeLeft = duration;
        half = 1;
        halftimeDone = false;
        halftimeBannerTimer = 0;
        pickBossIds();
        resetArenaEntities();
        if (isHost) {
          broadcastSnapshot();
        }
      },

      update: function (dt, timeLeft) {
        if (destroyed) return;
        var step = clamp(dt || 0.016, 0.001, 0.05);
        animTime += step;

        if (!started) {
          // Gentle idle animation during 3-2-1 countdown
          boss.angle = Math.PI * 0.5 + Math.sin(animTime * 2) * 0.25;
          return;
        }

        elapsed += step;
        currentTimeLeft = typeof timeLeft === 'number' ? timeLeft : Math.max(0, duration - elapsed);

        updateEffects(step);

        // Halftime Role Swap at 25s
        if (isHost && !halftimeDone && currentTimeLeft <= HALFTIME_SEC) {
          performHalftimeSwap();
        }

        if (halftimeBannerTimer > 0) {
          halftimeBannerTimer = Math.max(0, halftimeBannerTimer - step);
          if (isHost) {
            syncAccum += step;
            if (syncAccum >= 0.08) {
              syncAccum = 0;
              broadcastSnapshot();
            }
          }
          return;
        }

        if (isHost) {
          updateBossBot(step);
          updateHunterBots(step);
          updateBossPhysics(step);
          updateHuntersPhysics(step);
          checkBatteryAndChassisCollisions();

          syncAccum += step;
          if (syncAccum >= 0.065) {
            syncAccum = 0;
            broadcastSnapshot();
          }
        } else {
          // Client-side smooth visual countdown of slam ring & trails between host syncs
          if (boss.slam) {
            boss.slam.timer = Math.max(0, boss.slam.timer - step);
          }
          if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - step);
          if (boss.stompSquash > 0) boss.stompSquash = Math.max(0, boss.stompSquash - step * 3.4);
        }
      },

      render: function (ctx) {
        if (!ctx) return;

        ctx.imageSmoothingEnabled = false;
        var PA = getPA();
        if (PA && typeof PA.enforceCrisp === 'function') {
          PA.enforceCrisp(ctx);
        }

        // Background clean clear (hue-shifted deep indigo)
        ctx.fillStyle = '#121024';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // 1. Top Role & Phase Banner (y: 10..68)
        renderTopBanner(ctx);

        // 2. Sub-HUD Boss Battery Meter (y: 74..104)
        renderSubHud(ctx);

        // 3. Main 320x360 Meka Arena (x: 20..340, y: 108..468)
        renderArenaBackground(ctx);
        renderSlamWarningRing(ctx);
        renderHunters(ctx);
        renderBoss(ctx);
        renderArenaEffects(ctx);
        renderHalftimeOverlay(ctx);
        ctx.restore(); // End arena clip from renderArenaBackground

        // 4. Bottom Action / Cooldown Bar (y: 474..506)
        renderFootBar(ctx);

        // 5. Bottom 4-Player Live Scoreboard Cards (y: 514..626)
        renderScoreboardCards(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        pointerDown = true;
        handleInputAt(x, y, true, playerId || localId);
      },

      onPointerMove: function (x, y, playerId) {
        if (!pointerDown) return;
        handleInputAt(x, y, false, playerId || localId);
      },

      onPointerUp: function () {
        pointerDown = false;
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !action || !started) return;
        var ax = typeof action.x === 'number' ? action.x : ARENA_W * 0.5;
        var ay = typeof action.y === 'number' ? action.y : ARENA_H * 0.5;

        if (playerId === bossId) {
          if (action.type === 'tap' || action.type === 'slam') {
            triggerBossSlam(ax, ay);
          } else if (action.type === 'move' || action.type === 'bossMove') {
            boss.targetX = clamp(ax, BOSS_RADIUS + 4, ARENA_W - BOSS_RADIUS - 4);
            boss.targetY = clamp(ay, BOSS_RADIUS + 4, ARENA_H - BOSS_RADIUS - 4);
            boss.hasMoveTarget = true;
          }
        } else {
          triggerHunterAction(playerId, ax, ay, action.type === 'tap');
        }
      },

      onPrivateData: function () {
        // No private hidden roles in this asymmetric open-arena boss fight
      },

      onPublicData: function (payload) {
        if (isHost || !payload) return;

        if (payload.ev === 'halftime') {
          half = payload.half || 2;
          halftimeDone = true;
          bossId = payload.bossId || half2BossId;
          halftimeBannerTimer = HALFTIME_FREEZE;
          resetArenaEntities();
          if (api.sfx && api.sfx.start) api.sfx.start();
          if (api.shake) api.shake(8);
          return;
        }

        if (payload.ev === 'slam') {
          boss.stompSquash = 1.0;
          craters.push({ x: payload.x, y: payload.y, r: BOSS_SLAM_RADIUS, life: 3.4, maxLife: 3.4 });
          if (craters.length > 6) craters.shift();
          shockwaves.push({ x: payload.x, y: payload.y, r: 10, maxR: BOSS_SLAM_RADIUS + 14, color: '#FF3366', life: 0.34, maxLife: 0.34 });
          addSparkBurst(payload.x, payload.y, '#FF3366', 12, 140);
          if (api.shake) api.shake(payload.hits > 0 ? 9 : 5);
          if (payload.hits > 0) {
            flashCard(bossId, '#FFE600', '+' + (payload.hits * SCORE_BOSS_CRUSH));
          }
          return;
        }

        if (payload.ev === 'battery') {
          boss.hitFlash = 0.35;
          shockwaves.push({ x: payload.x, y: payload.y, r: 6, maxR: 34, color: '#00FF9D', life: 0.28, maxLife: 0.28 });
          addSparkBurst(payload.x, payload.y, '#00FF9D', 10, 125);
          flashCard(payload.pid, '#00FF9D', '+16');
          if (api.popup) api.popup(ARENA_X + payload.x, ARENA_Y + payload.y - 18, '+16 BATARYA!', '#00FF9D');
          if (api.shake) api.shake(5);
          return;
        }

        if (payload.ev === 'sync') {
          if (payload.h1Boss) half1BossId = payload.h1Boss;
          if (payload.h2Boss) half2BossId = payload.h2Boss;
          if (payload.bossId && payload.bossId !== bossId) {
            bossId = payload.bossId;
            resetArenaEntities();
          }
          half = payload.half || half;
          halftimeBannerTimer = typeof payload.ht === 'number' ? payload.ht : halftimeBannerTimer;
          boss.x = lerp(boss.x, payload.bx, 0.55);
          boss.y = lerp(boss.y, payload.by, 0.55);
          boss.angle = payload.ba;
          boss.batteryHits = payload.bh || 0;
          boss.overloadTimer = payload.bo ? 0.5 : 0;

          if (payload.slam) {
            boss.slam = {
              tx: payload.slam.tx,
              ty: payload.slam.ty,
              startX: boss.x,
              startY: boss.y,
              timer: payload.slam.t,
              duration: BOSS_SLAM_DELAY,
              hitIds: {}
            };
          } else {
            boss.slam = null;
          }

          if (Array.isArray(payload.hunters)) {
            for (var i = 0; i < payload.hunters.length; i++) {
              var sh = payload.hunters[i];
              var lh = hunters[sh.id];
              if (!lh) continue;
              lh.x = lerp(lh.x, sh.x, 0.55);
              lh.y = lerp(lh.y, sh.y, 0.55);
              lh.angle = sh.a;
              lh.dashTimer = sh.d ? 0.1 : 0;
              lh.stunTimer = sh.s ? 0.2 : 0;
              if (sh.d) {
                lh.trail.push({ x: lh.x, y: lh.y, life: 0.14 });
                if (lh.trail.length > 5) lh.trail.shift();
              }
            }
          }
        }
      },

      onKeyDown: function (key) {
        if (!key || !started || halftimeBannerTimer > 0) return;

        if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
          applyKeyStep(-1, 0);
        } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
          applyKeyStep(1, 0);
        } else if (key === 'ArrowUp' || key === 'w' || key === 'W') {
          applyKeyStep(0, -1);
        } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
          applyKeyStep(0, 1);
        } else if (key === ' ' || key === 'Enter') {
          if (localId === bossId) {
            var sx = pointerArenaX || (boss.x + Math.cos(boss.angle) * 56);
            var sy = pointerArenaY || (boss.y + Math.sin(boss.angle) * 56);
            handleInputAt(ARENA_X + sx, ARENA_Y + sy, true, localId);
          } else {
            var h = hunters[localId];
            if (h) {
              var dx = h.x + Math.cos(h.angle) * 90;
              var dy = h.y + Math.sin(h.angle) * 90;
              handleInputAt(ARENA_X + dx, ARENA_Y + dy, true, localId);
            }
          }
        }
      },

      destroy: function () {
        destroyed = true;
        started = false;
        pointerDown = false;
      }
    };
  }

  if (window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: GAME_ID,
      number: GAME_NUMBER,
      title: GAME_TITLE,
      genre: GAME_GENRE,
      category: GAME_CATEGORY,
      duration: GAME_DURATION,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createInstance
    });
  }
})();
