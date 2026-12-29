/* Lemon Interactive - Social Box
 * Mini Game 28: Kargo Bandı (Fabrika - Asimetrik 2v2)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kargo-bandi';
  var GAME_NUMBER = '28';
  var GAME_TITLE = 'Kargo Band\u0131';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = '2v2 fabrika band\u0131! Vin\u00e7le yakala, m\u00fch\u00fcrle, rakibe hurda f\u0131rlat!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Color palette (32-bit Modern Pixel Art)
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_PANEL_HI = '#1B1E38';
  var COL_STEEL = '#2A3052';
  var COL_STEEL_DARK = '#171A30';
  var COL_BORDER = '#3C467A';
  var COL_YELLOW = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_RED = '#FF3366';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_WHITE = '#F4F6FF';
  var COL_MUTED = '#8A98C7';
  var COL_SHADOW = 'rgba(4, 5, 12, 0.65)';

  var TEAM_META = [
    { name: 'MAV\u0130', color: COL_CYAN, dark: '#0B2B3A', glow: 'rgba(0, 240, 255, 0.25)' },
    { name: 'KIRMIZI', color: COL_RED, dark: '#3A0E20', glow: 'rgba(255, 51, 102, 0.25)' }
  ];

  // Layout bounds strictly inside x:[10..350], y:[8..630]
  var TOP_BANNER = { x: 10, y: 10, w: 340, h: 58 };

  var ENEMY_DECK = {
    x: 12, y: 74, w: 336, h: 132,
    beltX: 24, beltW: 312, beltY: 166, beltH: 32,
    crateW: 34, crateH: 26,
    gantryY: 102,
    zoneCenterX: 180, zoneW: 88
  };

  var DIVIDER_BAR = { x: 12, y: 210, w: 336, h: 24 };

  var LOCAL_DECK = {
    x: 12, y: 238, w: 336, h: 166,
    beltX: 24, beltW: 312, beltY: 356, beltH: 38,
    crateW: 42, crateH: 32,
    gantryY: 268,
    zoneCenterX: 180, zoneW: 96
  };

  var BTN_PRIMARY = { x: 12, y: 412, w: 200, h: 92 };
  var BTN_SCRAP = { x: 220, y: 412, w: 128, h: 92 };

  var CARDS_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP = 86;
  var CARDS_START_X = 10;

  // Gameplay tuning constants
  var SWAP_TIME = 22.5;
  var SEAL_TEAM_POINTS = 20;
  var SCRAP_THROW_POINTS = 8;
  var SEAL_LOCK_DURATION = 1.5;
  var BASE_BELT_SPEED = 0.235;     // normalized belt units per second
  var MAX_BELT_SPEED = 0.325;
  var ZONE_CENTER_U = 0.50;
  var ZONE_HALF_U = 0.155;         // generous capture window
  var SCRAP_MIN_U = 0.08;
  var SCRAP_MAX_U = 0.92;
  var CRANE_HOLD_MIN = 1.35;       // minimum lock time even on quick tap
  var CRANE_HOLD_MAX = 2.45;       // max hold before auto-release
  var SCRAP_FLIGHT_TIME = 0.36;
  var SYNC_INTERVAL = 0.085;

  // Bot difficulty tuning
  var BOT_TUNING = {
    easy: {
      partnerCraneReact: 0.24,
      partnerSealReact: 0.24,
      enemyCraneReact: 0.42,
      enemySealReact: 0.44,
      enemyMissChance: 0.26,
      scrapChance: 0.52,
      scrapReact: 0.55
    },
    normal: {
      partnerCraneReact: 0.15,
      partnerSealReact: 0.16,
      enemyCraneReact: 0.26,
      enemySealReact: 0.28,
      enemyMissChance: 0.13,
      scrapChance: 0.76,
      scrapReact: 0.36
    },
    hard: {
      partnerCraneReact: 0.09,
      partnerSealReact: 0.10,
      enemyCraneReact: 0.14,
      enemySealReact: 0.15,
      enemyMissChance: 0.04,
      scrapChance: 0.92,
      scrapReact: 0.22
    }
  };

  // Safe LemonBox UI helpers
  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    var bw = 3;
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || COL_BORDER;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || COL_PANEL_HI;
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, rh - bw * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, 2);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 14);
    ctx.save();
    ctx.font = '900 ' + px + 'px "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    var str = String(text);
    if (outline) {
      var off = Math.max(2, Math.round(px * 0.12));
      ctx.fillStyle = outline;
      ctx.fillText(str, x - off, y);
      ctx.fillText(str, x + off, y);
      ctx.fillText(str, x, y - off);
      ctx.fillText(str, x, y + off);
      ctx.fillText(str, x + off, y + off);
    }
    ctx.fillStyle = color || COL_WHITE;
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function drawHazardBar(ctx, x, y, w, h, offset) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.clip();
    ctx.fillStyle = '#181A2C';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = COL_YELLOW;
    var stripeW = 10;
    var shift = Math.floor(offset) % (stripeW * 2);
    for (var sx = x - h - stripeW * 2 + shift; sx < x + w + stripeW * 2; sx += stripeW * 2) {
      ctx.beginPath();
      ctx.moveTo(sx, y + h);
      ctx.lineTo(sx + h, y);
      ctx.lineTo(sx + h + stripeW, y);
      ctx.lineTo(sx + stripeW, y + h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function createGame(api) {
    var players = (api.players || []).slice(0, 4);
    var playerMap = {};
    var i;
    for (i = 0; i < players.length; i++) {
      playerMap[players[i].id] = players[i];
    }

    // Assign teams: Blue (0) = P0 + P1, Red (1) = P2 + P3
    var teamMembers = [[], []];
    if (players.length <= 2) {
      if (players[0]) teamMembers[0].push(players[0]);
      if (players[1]) teamMembers[1].push(players[1]);
    } else {
      for (i = 0; i < players.length; i++) {
        var slot = typeof players[i].slot === 'number' ? players[i].slot : i;
        var tIdx = slot < 2 ? 0 : 1;
        if (teamMembers[tIdx].length >= 2) {
          tIdx = 1 - tIdx;
        }
        teamMembers[tIdx].push(players[i]);
      }
    }

    var localPlayerId = api.localPlayerId;
    var localTeamIdx = 0;
    for (i = 0; i < 2; i++) {
      for (var j = 0; j < teamMembers[i].length; j++) {
        if (teamMembers[i][j].id === localPlayerId) {
          localTeamIdx = i;
        }
      }
    }
    var enemyTeamIdx = 1 - localTeamIdx;

    // Game state
    var started = false;
    var ended = false;
    var destroyed = false;
    var elapsed = 0;
    var timeLeft = api.duration || GAME_DURATION;
    var animTime = 0;
    var rolesSwapped = false;
    var swapBannerTimer = 0;
    var nextCrateId = 1;
    var syncTimer = 0;

    // Local UI button feedback
    var primaryBtnFlash = 0;
    var scrapBtnFlash = 0;
    var primaryPressed = false;
    var scrapPressed = false;
    var pointerHoldingPrimary = false;

    // Visual effects
    var projectiles = [];
    var localParticles = [];

    function makeTeamState(teamIdx) {
      return {
        index: teamIdx,
        members: teamMembers[teamIdx],
        crates: [],
        spawnTimer: 0.55,
        cargoSinceScrap: 1,
        beltOffset: 0,
        // Crane state
        heldCrateId: null,
        craneButtonDown: false,
        craneHoldTimer: 0,
        craneHoldMin: 0,
        craneRecoil: 0,
        craneAnim: 0,       // 0 = retracted, 1 = clamped down
        // Sealer state
        sealLockTimer: 0,
        stampAnim: 0,       // 1 -> 0 stamp slam
        stampWhiff: 0,
        jamFlash: 0,
        // Scoring & rhythm
        combo: 0,
        sealedCount: 0,
        scrapThrown: 0,
        // Bot decision timers per role slot
        botCraneCooldown: 0.25,
        botSealCooldown: 0.20,
        botScrapCooldown: 0.45,
        botMissedCrateId: -1,
        botPendingSealId: -1,
        botSealDelay: 0,
        botPendingCraneId: -1,
        botCraneDelay: 0,
        botPendingScrapId: -1,
        botScrapDelay: 0
      };
    }

    var teams = [makeTeamState(0), makeTeamState(1)];

    function getTeamForPlayer(pid) {
      for (var t = 0; t < 2; t++) {
        var mem = teams[t].members;
        for (var m = 0; m < mem.length; m++) {
          if (mem[m].id === pid) return teams[t];
        }
      }
      return teams[0];
    }

    function getRoleForPlayer(pid) {
      for (var t = 0; t < 2; t++) {
        var mem = teams[t].members;
        for (var m = 0; m < mem.length; m++) {
          if (mem[m].id === pid) {
            if (!rolesSwapped) {
              return m === 0 ? 'crane' : 'sealer';
            }
            return m === 0 ? 'sealer' : 'crane';
          }
        }
      }
      return rolesSwapped ? 'sealer' : 'crane';
    }

    function getPlayerByRole(team, role) {
      var mem = team.members;
      if (mem.length === 0) return null;
      if (mem.length === 1) {
        return getRoleForPlayer(mem[0].id) === role ? mem[0] : null;
      }
      var idx = role === 'crane' ? (rolesSwapped ? 1 : 0) : (rolesSwapped ? 0 : 1);
      return mem[idx] || mem[0];
    }

    function getTeamTotalScore(teamIdx) {
      var mem = teams[teamIdx].members;
      var total = 0;
      for (var k = 0; k < mem.length; k++) {
        var p = playerMap[mem[k].id] || mem[k];
        total += (p.score || 0);
      }
      return total;
    }

    function getDeckForTeam(teamIdx) {
      return teamIdx === localTeamIdx ? LOCAL_DECK : ENEMY_DECK;
    }

    function beltUtoX(deck, u) {
      return deck.beltX + 16 + u * (deck.beltW - 32);
    }

    function getCurrentBeltSpeed() {
      var progress = clamp(elapsed / (api.duration || GAME_DURATION), 0, 1);
      return BASE_BELT_SPEED + (MAX_BELT_SPEED - BASE_BELT_SPEED) * progress;
    }

    function getCrateById(team, cid) {
      if (cid == null) return null;
      for (var k = 0; k < team.crates.length; k++) {
        if (team.crates[k].id === cid) return team.crates[k];
      }
      return null;
    }

    function findTargetCargoCrate(team) {
      var best = null;
      var bestDist = 999;
      for (var k = 0; k < team.crates.length; k++) {
        var c = team.crates[k];
        if (c.state !== 'moving' || c.type !== 'cargo') continue;
        var d = Math.abs(c.u - ZONE_CENTER_U);
        if (d <= ZONE_HALF_U && d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      return best;
    }

    function findZoneScrapCrate(team) {
      for (var k = 0; k < team.crates.length; k++) {
        var c = team.crates[k];
        if (c.state === 'moving' && c.type === 'scrap' && Math.abs(c.u - ZONE_CENTER_U) <= ZONE_HALF_U) {
          return c;
        }
      }
      return null;
    }

    function findThrowableScrapCrate(team) {
      var best = null;
      var bestScore = -999;
      for (var k = 0; k < team.crates.length; k++) {
        var c = team.crates[k];
        if (c.state !== 'moving' || c.type !== 'scrap') continue;
        if (c.u >= SCRAP_MIN_U && c.u <= SCRAP_MAX_U) {
          // Prefer scrap crates closer to center/front
          var score = c.u;
          if (score > bestScore) {
            bestScore = score;
            best = c;
          }
        }
      }
      return best;
    }

    function spawnLocalSpark(x, y, color, count) {
      var n = count || 8;
      for (var k = 0; k < n; k++) {
        var ang = (Math.PI * 2 * k) / n + (Math.random() - 0.5) * 0.5;
        var spd = 45 + Math.random() * 95;
        localParticles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.28 + Math.random() * 0.22,
          maxLife: 0.5,
          size: 3 + Math.floor(Math.random() * 3),
          color: color
        });
      }
    }

    function seedInitialCrates() {
      for (var t = 0; t < 2; t++) {
        teams[t].crates = [
          {
            id: nextCrateId++,
            type: 'cargo',
            u: 0.14,
            state: 'moving',
            variant: 0,
            sealFlash: 0
          },
          {
            id: nextCrateId++,
            type: 'cargo',
            u: 0.39,
            state: 'moving',
            variant: 1,
            sealFlash: 0
          }
        ];
        teams[t].spawnTimer = 0.85;
        teams[t].cargoSinceScrap = 2;
      }
    }

    function spawnCrateForTeam(team) {
      // Ensure spacing from leftmost crate
      for (var k = 0; k < team.crates.length; k++) {
        if (team.crates[k].u < 0.23 && team.crates[k].state !== 'thrown') {
          return false;
        }
      }

      var r = typeof api.rng === 'function' ? api.rng() : Math.random();
      var makeScrap = false;
      if (team.cargoSinceScrap >= 3) {
        makeScrap = true;
      } else if (team.cargoSinceScrap >= 1 && r < 0.28) {
        makeScrap = true;
      }

      if (makeScrap) {
        team.cargoSinceScrap = 0;
      } else {
        team.cargoSinceScrap += 1;
      }

      var variant = Math.floor((typeof api.rng === 'function' ? api.rng() : Math.random()) * 3);
      team.crates.push({
        id: nextCrateId++,
        type: makeScrap ? 'scrap' : 'cargo',
        u: -0.04,
        state: 'moving',
        variant: variant,
        sealFlash: 0
      });
      return true;
    }

    // Core gameplay actions (executed on host, or solo)
    function handleCraneDown(team, actorId) {
      if (!started || ended) return;
      var deck = getDeckForTeam(team.index);
      var isLocalTeam = team.index === localTeamIdx;
      team.craneButtonDown = true;

      // Already holding a crate: extend hold slightly within max
      if (team.heldCrateId !== null) {
        var existing = getCrateById(team, team.heldCrateId);
        if (existing && existing.state === 'held') {
          team.craneHoldMin = Math.max(team.craneHoldMin, 0.75);
          return;
        }
        team.heldCrateId = null;
      }

      if (team.craneRecoil > 0) return;

      var target = findTargetCargoCrate(team);
      if (target) {
        target.state = 'held';
        team.heldCrateId = target.id;
        team.craneHoldTimer = 0;
        team.craneHoldMin = CRANE_HOLD_MIN;
        team.craneAnim = 1.0;

        var cx = beltUtoX(deck, target.u);
        var cy = deck.beltY - deck.crateH * 0.5;
        spawnLocalSpark(cx, cy, COL_CYAN, 7);
        if (isLocalTeam) {
          if (api.sfx && api.sfx.tap) api.sfx.tap();
          if (api.popup) api.popup(cx, cy - 22, 'YAKALANDI!', COL_CYAN);
        }
        return;
      }

      // Check if player tried to clamp a scrap crate
      var scrapInZone = findZoneScrapCrate(team);
      team.craneRecoil = 0.28;
      team.craneAnim = 0.65;
      if (isLocalTeam) {
        if (api.sfx && api.sfx.bad) api.sfx.bad();
        if (scrapInZone) {
          if (api.popup) api.popup(deck.zoneCenterX, deck.beltY - 36, 'HURDA! AT!', COL_ORANGE);
        } else {
          if (api.popup) api.popup(deck.zoneCenterX, deck.beltY - 36, 'BO\u015e!', COL_MUTED);
        }
        spawnLocalSpark(deck.zoneCenterX, deck.beltY - 22, COL_ORANGE, 5);
      }
      if (actorId === localPlayerId) {
        primaryBtnFlash = 0.22;
      }
    }

    function handleCraneUp(team) {
      team.craneButtonDown = false;
    }

    function handleSeal(team, actorId) {
      if (!started || ended) return;
      var deck = getDeckForTeam(team.index);
      var isLocalTeam = team.index === localTeamIdx;

      if (team.sealLockTimer > 0) {
        team.jamFlash = 0.65;
        if (isLocalTeam) {
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.shake) api.shake(2.5);
          if (api.popup) api.popup(deck.zoneCenterX, deck.beltY - 40, 'K\u0130L\u0130TL\u0130!', COL_RED);
        }
        spawnLocalSpark(deck.zoneCenterX, deck.beltY - 28, COL_RED, 6);
        return;
      }

      var held = getCrateById(team, team.heldCrateId);
      if (held && held.state === 'held') {
        held.state = 'sealed';
        held.sealFlash = 1.0;
        team.heldCrateId = null;
        team.craneHoldTimer = 0;
        team.craneHoldMin = 0;
        team.craneButtonDown = false;
        team.stampAnim = 1.0;
        team.combo += 1;
        team.sealedCount += 1;

        // +20 points to BOTH teammates
        for (var m = 0; m < team.members.length; m++) {
          if (api.addScore) {
            api.addScore(team.members[m].id, SEAL_TEAM_POINTS);
          }
        }

        var cx = beltUtoX(deck, held.u);
        var cy = deck.beltY - deck.crateH * 0.5;
        spawnLocalSpark(cx, cy, COL_GREEN, 12);
        if (api.burst) {
          api.burst(cx, cy, COL_GREEN, isLocalTeam ? 16 : 9);
        }
        if (api.popup) {
          var popLabel = team.combo >= 3 ? ('+20 x' + team.combo + '!') : '+20 TAKIM!';
          api.popup(cx, cy - 26, popLabel, COL_GREEN);
        }
        if (isLocalTeam) {
          if (api.shake) api.shake(3.5);
          if (team.combo >= 2 && api.sfx && api.sfx.combo) {
            api.sfx.combo(Math.min(team.combo, 7));
          } else if (api.sfx && api.sfx.good) {
            api.sfx.good();
          }
        }
        return;
      }

      // Whiffed seal attempt (no crate held)
      if (team.stampWhiff <= 0) {
        team.stampWhiff = 0.28;
        team.stampAnim = 0.55;
        if (isLocalTeam) {
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.popup) api.popup(deck.zoneCenterX, deck.beltY - 38, 'V\u0130N\u00c7 BEKLE!', COL_YELLOW);
        }
      }
      if (actorId === localPlayerId) {
        primaryBtnFlash = 0.22;
      }
    }

    function handleThrowScrap(team, actorId) {
      if (!started || ended) return;
      var deck = getDeckForTeam(team.index);
      var enemyIdx = 1 - team.index;
      var enemyDeck = getDeckForTeam(enemyIdx);
      var isLocalTeam = team.index === localTeamIdx;

      var scrap = findThrowableScrapCrate(team);
      if (!scrap) {
        if (actorId === localPlayerId) {
          if (api.sfx && api.sfx.bad) api.sfx.bad();
          if (api.popup) api.popup(BTN_SCRAP.x + BTN_SCRAP.w * 0.5, BTN_SCRAP.y - 10, 'HURDA YOK!', COL_MUTED);
          scrapBtnFlash = 0.22;
        }
        return;
      }

      scrap.state = 'thrown';
      team.scrapThrown += 1;

      // Award +8 points to thrower (or team leader if virtual)
      var awardId = actorId;
      if (!awardId && team.members[0]) {
        awardId = team.members[0].id;
      }
      if (awardId && api.addScore) {
        api.addScore(awardId, SCRAP_THROW_POINTS);
      }

      var startX = beltUtoX(deck, scrap.u);
      var startY = deck.beltY - deck.crateH * 0.5;
      var endX = enemyDeck.zoneCenterX;
      var endY = enemyDeck.beltY - enemyDeck.crateH * 0.65;

      projectiles.push({
        fromTeam: team.index,
        toTeam: enemyIdx,
        startX: startX,
        startY: startY,
        endX: endX,
        endY: endY,
        t: 0,
        duration: SCRAP_FLIGHT_TIME,
        spin: 0,
        resolved: false
      });

      spawnLocalSpark(startX, startY, COL_ORANGE, 9);
      if (api.burst) {
        api.burst(startX, startY, COL_ORANGE, isLocalTeam ? 12 : 7);
      }
      if (api.popup) {
        api.popup(startX, startY - 22, '+8 HURDA!', COL_ORANGE);
      }
      if (isLocalTeam && api.sfx && api.sfx.tap) {
        api.sfx.tap();
      }
    }

    function resolveScrapImpact(proj) {
      var targetTeam = teams[proj.toTeam];
      var targetDeck = getDeckForTeam(proj.toTeam);
      targetTeam.sealLockTimer = Math.max(targetTeam.sealLockTimer, SEAL_LOCK_DURATION);
      targetTeam.jamFlash = 1.0;

      spawnLocalSpark(proj.endX, proj.endY, COL_RED, 14);
      spawnLocalSpark(proj.endX, proj.endY, COL_ORANGE, 8);
      if (api.burst) {
        api.burst(proj.endX, proj.endY, COL_RED, 14);
      }
      if (api.popup) {
        api.popup(proj.endX, proj.endY - 18, 'K\u0130L\u0130T 1.5s!', COL_RED);
      }
      if (proj.toTeam === localTeamIdx) {
        if (api.shake) api.shake(5.5);
        if (api.sfx && api.sfx.bad) api.sfx.bad();
      } else {
        if (api.shake) api.shake(3.0);
        if (api.sfx && api.sfx.good) api.sfx.good();
      }
    }

    function triggerRoleSwap() {
      rolesSwapped = true;
      swapBannerTimer = 2.5;
      pointerHoldingPrimary = false;
      primaryPressed = false;
      for (var t = 0; t < 2; t++) {
        teams[t].craneButtonDown = false;
        if (teams[t].heldCrateId !== null) {
          teams[t].craneHoldMin = Math.max(teams[t].craneHoldMin, 0.85);
        }
        teams[t].botPendingCraneId = -1;
        teams[t].botPendingSealId = -1;
        teams[t].botPendingScrapId = -1;
      }
      if (api.sfx && api.sfx.start) api.sfx.start();
      if (api.shake) api.shake(6);
      if (api.burst) api.burst(180, 222, COL_YELLOW, 22);
      if (api.popup) api.popup(180, 222, 'ROL DE\u011e\u0130\u015e\u0130M\u0130!', COL_YELLOW);
    }

    function getBotConfig(botPlayer) {
      var diff = (botPlayer && botPlayer.difficulty) || 'normal';
      return BOT_TUNING[diff] || BOT_TUNING.normal;
    }

    function isHumanOnTeam(team) {
      for (var m = 0; m < team.members.length; m++) {
        if (team.members[m].isHuman || !team.members[m].isBot) return true;
      }
      return false;
    }

    function updateBotsForTeam(team, dt) {
      var cranePlayer = getPlayerByRole(team, 'crane');
      var sealerPlayer = getPlayerByRole(team, 'sealer');
      var hasHumanPartner = isHumanOnTeam(team);
      var craneIsBot = !cranePlayer || !!cranePlayer.isBot;
      var sealerIsBot = !sealerPlayer || !!sealerPlayer.isBot;
      var enemyTeam = teams[1 - team.index];

      // 1. CRANE BOT LOGIC
      if (craneIsBot) {
        var cCfg = getBotConfig(cranePlayer);
        team.botCraneCooldown = Math.max(0, team.botCraneCooldown - dt);

        if (team.heldCrateId === null && team.botCraneCooldown <= 0 && team.craneRecoil <= 0) {
          var targetCargo = findTargetCargoCrate(team);
          if (targetCargo && targetCargo.id !== team.botMissedCrateId) {
            // Partner bot waits until crate is nicely inside target zone and clamps reliably
            var inSweetSpot = Math.abs(targetCargo.u - ZONE_CENTER_U) <= (hasHumanPartner ? 0.115 : 0.10);
            if (inSweetSpot) {
              if (team.botPendingCraneId !== targetCargo.id) {
                team.botPendingCraneId = targetCargo.id;
                var missRoll = typeof api.rng === 'function' ? api.rng() : Math.random();
                if (!hasHumanPartner && missRoll < cCfg.enemyMissChance) {
                  team.botMissedCrateId = targetCargo.id;
                  team.botPendingCraneId = -1;
                } else {
                  var react = hasHumanPartner ? cCfg.partnerCraneReact : cCfg.enemyCraneReact;
                  // If sealer is locked for > 0.6s, delay grab slightly so crate stays alive until unlock
                  if (team.sealLockTimer > 0.6 && targetCargo.u < ZONE_CENTER_U + 0.06) {
                    react += 0.18;
                  }
                  team.botCraneDelay = react * (0.75 + 0.5 * (typeof api.rng === 'function' ? api.rng() : Math.random()));
                }
              } else {
                team.botCraneDelay -= dt;
                if (team.botCraneDelay <= 0) {
                  handleCraneDown(team, cranePlayer ? cranePlayer.id : null);
                  team.botCraneCooldown = 0.25;
                  team.botPendingCraneId = -1;
                }
              }
            }
          } else {
            team.botPendingCraneId = -1;
          }
        } else if (team.heldCrateId !== null) {
          // Keep crane actively holding while waiting for sealer!
          team.craneButtonDown = true;
        }
      }

      // 2. SEALER BOT LOGIC
      if (sealerIsBot) {
        var sCfg = getBotConfig(sealerPlayer);
        team.botSealCooldown = Math.max(0, team.botSealCooldown - dt);

        var held = getCrateById(team, team.heldCrateId);
        if (held && held.state === 'held' && team.sealLockTimer <= 0 && team.botSealCooldown <= 0) {
          if (team.botPendingSealId !== held.id) {
            team.botPendingSealId = held.id;
            var sReact = hasHumanPartner ? sCfg.partnerSealReact : sCfg.enemySealReact;
            team.botSealDelay = sReact * (0.75 + 0.5 * (typeof api.rng === 'function' ? api.rng() : Math.random()));
          } else {
            team.botSealDelay -= dt;
            if (team.botSealDelay <= 0) {
              handleSeal(team, sealerPlayer ? sealerPlayer.id : null);
              team.botSealCooldown = 0.22;
              team.botPendingSealId = -1;
            }
          }
        } else {
          team.botPendingSealId = -1;
        }
      }

      // 3. SCRAP THROW BOT LOGIC (idle bot hurls gray scrap crates at opponent!)
      team.botScrapCooldown = Math.max(0, team.botScrapCooldown - dt);
      if (team.botScrapCooldown <= 0) {
        var scrapCrate = findThrowableScrapCrate(team);
        if (scrapCrate) {
          // Choose an available bot on this team who isn't busy right this instant
          var scrapBot = null;
          if (sealerIsBot && team.heldCrateId === null) {
            scrapBot = sealerPlayer;
          } else if (craneIsBot && team.heldCrateId === null && !findTargetCargoCrate(team)) {
            scrapBot = cranePlayer;
          } else if (sealerIsBot) {
            scrapBot = sealerPlayer;
          } else if (craneIsBot) {
            scrapBot = cranePlayer;
          }

          if (scrapBot || (craneIsBot && !cranePlayer) || (sealerIsBot && !sealerPlayer)) {
            var scCfg = getBotConfig(scrapBot);
            if (team.botPendingScrapId !== scrapCrate.id) {
              team.botPendingScrapId = scrapCrate.id;
              var throwRoll = typeof api.rng === 'function' ? api.rng() : Math.random();
              // Hard/smart bots prioritize throwing when enemy has a crate held or near zone!
              var enemyBusy = enemyTeam.heldCrateId !== null || !!findTargetCargoCrate(enemyTeam);
              var chance = hasHumanPartner ? Math.max(0.82, scCfg.scrapChance) : scCfg.scrapChance;
              if (enemyBusy) chance = Math.min(0.98, chance + 0.14);

              if (throwRoll <= chance) {
                team.botScrapDelay = scCfg.scrapReact * (0.7 + 0.6 * (typeof api.rng === 'function' ? api.rng() : Math.random()));
              } else {
                team.botScrapDelay = 99; // skip this scrap
              }
            } else {
              team.botScrapDelay -= dt;
              if (team.botScrapDelay <= 0) {
                handleThrowScrap(team, scrapBot ? scrapBot.id : null);
                team.botScrapCooldown = 0.55;
                team.botPendingScrapId = -1;
              }
            }
          }
        } else {
          team.botPendingScrapId = -1;
        }
      }
    }

    function updateTeamSimulation(team, dt, beltSpeed) {
      team.beltOffset = (team.beltOffset + beltSpeed * 280 * dt) % 1000;
      team.craneRecoil = Math.max(0, team.craneRecoil - dt);
      team.sealLockTimer = Math.max(0, team.sealLockTimer - dt);
      team.stampAnim = Math.max(0, team.stampAnim - dt * 4.5);
      team.stampWhiff = Math.max(0, team.stampWhiff - dt);
      team.jamFlash = Math.max(0, team.jamFlash - dt * 2.2);

      // Crane animation & hold timeout
      var held = getCrateById(team, team.heldCrateId);
      if (held && held.state === 'held') {
        team.craneHoldTimer += dt;
        team.craneHoldMin = Math.max(0, team.craneHoldMin - dt);
        team.craneAnim = Math.min(1, team.craneAnim + dt * 11);
        // Pull crate gently to zone center
        held.u += (ZONE_CENTER_U - held.u) * Math.min(1, dt * 14);

        var shouldRelease = false;
        if (team.craneHoldTimer >= CRANE_HOLD_MAX) {
          shouldRelease = true;
        } else if (!team.craneButtonDown && team.craneHoldMin <= 0) {
          shouldRelease = true;
        }

        if (shouldRelease) {
          held.state = 'moving';
          held.u = Math.max(held.u, ZONE_CENTER_U + 0.04);
          team.heldCrateId = null;
          team.craneHoldTimer = 0;
          team.craneHoldMin = 0;
          team.craneButtonDown = false;
        }
      } else {
        team.heldCrateId = null;
        team.craneAnim = Math.max(0, team.craneAnim - dt * 7);
      }

      // Update crates on belt
      var nextCrates = [];
      for (var k = 0; k < team.crates.length; k++) {
        var c = team.crates[k];
        if (c.state === 'thrown') continue;
        if (c.sealFlash > 0) c.sealFlash = Math.max(0, c.sealFlash - dt * 3.0);

        if (c.state === 'moving') {
          c.u += beltSpeed * dt;
        } else if (c.state === 'sealed') {
          c.u += (beltSpeed * 2.25 + 0.35) * dt;
        }

        if (c.u > 1.08) {
          // Missed cargo crate resets combo
          if (c.type === 'cargo' && c.state !== 'sealed') {
            team.combo = 0;
          }
          continue;
        }
        nextCrates.push(c);
      }
      team.crates = nextCrates;

      // Spawn new crates
      if (api.isHost) {
        team.spawnTimer -= dt;
        if (team.spawnTimer <= 0) {
          var spawned = spawnCrateForTeam(team);
          if (spawned) {
            var progress = clamp(elapsed / (api.duration || GAME_DURATION), 0, 1);
            var baseGap = 1.38 - progress * 0.34;
            var jitter = ((typeof api.rng === 'function' ? api.rng() : Math.random()) - 0.5) * 0.24;
            team.spawnTimer = Math.max(0.88, baseGap + jitter);
          } else {
            team.spawnTimer = 0.22;
          }
        }
      }
    }

    function broadcastStateSnapshot() {
      if (!api.isHost || typeof api.broadcastPublic !== 'function') return;
      var payload = {
        elapsed: Math.round(elapsed * 100) / 100,
        rolesSwapped: rolesSwapped,
        teams: []
      };
      for (var t = 0; t < 2; t++) {
        var tm = teams[t];
        var compactCrates = [];
        for (var k = 0; k < tm.crates.length; k++) {
          var c = tm.crates[k];
          compactCrates.push([
            c.id,
            c.type === 'scrap' ? 1 : 0,
            Math.round(c.u * 1000) / 1000,
            c.state === 'held' ? 1 : (c.state === 'sealed' ? 2 : 0),
            c.variant || 0
          ]);
        }
        payload.teams.push({
          h: tm.heldCrateId,
          l: Math.round(tm.sealLockTimer * 100) / 100,
          c: tm.combo,
          s: tm.sealedCount,
          sa: Math.round(tm.stampAnim * 100) / 100,
          ca: Math.round(tm.craneAnim * 100) / 100,
          cr: compactCrates
        });
      }
      api.broadcastPublic(payload);
    }

    function applyPublicSnapshot(data) {
      if (!data || !data.teams || api.isHost) return;
      if (data.rolesSwapped && !rolesSwapped) {
        triggerRoleSwap();
      }
      if (typeof data.elapsed === 'number') {
        elapsed = data.elapsed;
      }
      for (var t = 0; t < 2; t++) {
        var src = data.teams[t];
        if (!src) continue;
        var dst = teams[t];
        dst.heldCrateId = src.h;
        dst.sealLockTimer = src.l || 0;
        dst.combo = src.c || 0;
        dst.sealedCount = src.s || 0;
        if (src.sa > dst.stampAnim) dst.stampAnim = src.sa;
        dst.craneAnim = src.ca || 0;
        var rebuilt = [];
        var list = src.cr || [];
        for (var k = 0; k < list.length; k++) {
          var row = list[k];
          rebuilt.push({
            id: row[0],
            type: row[1] === 1 ? 'scrap' : 'cargo',
            u: row[2],
            state: row[3] === 1 ? 'held' : (row[3] === 2 ? 'sealed' : 'moving'),
            variant: row[4] || 0,
            sealFlash: row[3] === 2 ? 0.5 : 0
          });
        }
        dst.crates = rebuilt;
      }
    }

    function dispatchLocalAction(actionType) {
      if (!started || ended) return;
      var team = getTeamForPlayer(localPlayerId);
      if (api.isHost) {
        if (actionType === 'crane_down') handleCraneDown(team, localPlayerId);
        else if (actionType === 'crane_up') handleCraneUp(team);
        else if (actionType === 'seal') handleSeal(team, localPlayerId);
        else if (actionType === 'throw_scrap') handleThrowScrap(team, localPlayerId);
        broadcastStateSnapshot();
      } else {
        if (typeof api.sendAction === 'function') {
          api.sendAction({ type: actionType });
        }
        if (actionType !== 'crane_up' && api.sfx && api.sfx.tap) {
          api.sfx.tap();
        }
      }
    }

    function triggerPrimaryDown() {
      var myRole = getRoleForPlayer(localPlayerId);
      primaryPressed = true;
      primaryBtnFlash = 0.16;
      if (myRole === 'crane') {
        pointerHoldingPrimary = true;
        dispatchLocalAction('crane_down');
      } else {
        dispatchLocalAction('seal');
      }
    }

    function triggerPrimaryUp() {
      primaryPressed = false;
      if (pointerHoldingPrimary) {
        pointerHoldingPrimary = false;
        dispatchLocalAction('crane_up');
      }
    }

    function triggerScrapDown() {
      scrapPressed = true;
      scrapBtnFlash = 0.18;
      dispatchLocalAction('throw_scrap');
    }

    // =========================================================================
    // RENDERING HELPERS (32-bit Modern Pixel Art Factory)
    // =========================================================================

    function drawBackground(ctx) {
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle dark factory grid lines
      ctx.fillStyle = '#101224';
      for (var gx = 12; gx < 350; gx += 24) {
        ctx.fillRect(gx, 8, 1, 622);
      }
      for (var gy = 10; gy < 630; gy += 24) {
        ctx.fillRect(10, gy, 340, 1);
      }
    }

    function drawTopBanner(ctx) {
      var b = TOP_BANNER;
      drawBox(ctx, b.x, b.y, b.w, b.h, COL_PANEL, COL_BORDER, COL_SHADOW);

      var blueScore = getTeamTotalScore(0);
      var redScore = getTeamTotalScore(1);

      // Left Blue Score Pill
      drawBox(ctx, b.x + 6, b.y + 6, 98, 46, TEAM_META[0].dark, COL_CYAN, null);
      drawText(ctx, 'MAV\u0130', b.x + 55, b.y + 20, 10, COL_CYAN, 'center', COL_BG);
      drawText(ctx, String(blueScore), b.x + 55, b.y + 38, 18, COL_WHITE, 'center', COL_BG);

      // Right Red Score Pill
      drawBox(ctx, b.x + b.w - 104, b.y + 6, 98, 46, TEAM_META[1].dark, COL_RED, null);
      drawText(ctx, 'KIRMIZI', b.x + b.w - 55, b.y + 20, 10, COL_RED, 'center', COL_BG);
      drawText(ctx, String(redScore), b.x + b.w - 55, b.y + 38, 18, COL_WHITE, 'center', COL_BG);

      // Center Phase / Role Status
      var cx = b.x + b.w * 0.5;
      var myRole = getRoleForPlayer(localPlayerId);
      var roleLabel = myRole === 'crane' ? 'SEN: V\u0130N\u00c7' : 'SEN: M\u00dcH\u00dcR';
      var roleCol = myRole === 'crane' ? COL_YELLOW : COL_GREEN;

      var phaseText;
      var phaseCol;
      if (!rolesSwapped) {
        var toSwap = Math.max(0, Math.ceil(SWAP_TIME - elapsed));
        phaseText = 'DE\u011e\u0130\u015e\u0130M: ' + toSwap + 's';
        phaseCol = toSwap <= 5 ? COL_YELLOW : COL_MUTED;
      } else {
        phaseText = '2. YARI (' + Math.max(0, Math.ceil(timeLeft)) + 's)';
        phaseCol = COL_CYAN;
      }

      drawText(ctx, phaseText, cx, b.y + 22, 10, phaseCol, 'center', COL_BG);
      drawText(ctx, roleLabel, cx, b.y + 42, 12, roleCol, 'center', COL_BG);
    }

    function drawCrateSprite(ctx, x, y, w, h, crate) {
      var rx = Math.round(x - w * 0.5);
      var ry = Math.round(y - h);
      var rw = Math.round(w);
      var rh = Math.round(h);

      if (crate.type === 'scrap') {
        // Gray weathered scrap metal crate with orange/red hazard stripe
        ctx.fillStyle = '#0D0E18';
        ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
        ctx.fillStyle = '#525A70';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.fillStyle = '#737D96';
        ctx.fillRect(rx + 2, ry + 2, rw - 4, 4);
        ctx.fillStyle = '#383E50';
        ctx.fillRect(rx + 2, ry + rh - 5, rw - 4, 3);
        // Diagonal red/orange hazard strip across middle
        ctx.fillStyle = COL_ORANGE;
        ctx.fillRect(rx + 3, ry + Math.floor(rh * 0.5) - 3, rw - 6, 6);
        ctx.fillStyle = '#181A28';
        for (var sx = rx + 5; sx < rx + rw - 6; sx += 8) {
          ctx.fillRect(sx, ry + Math.floor(rh * 0.5) - 3, 4, 6);
        }
        // Corner bolts
        ctx.fillStyle = COL_RED;
        ctx.fillRect(rx + 3, ry + 3, 3, 3);
        ctx.fillRect(rx + rw - 6, ry + 3, 3, 3);
        ctx.fillRect(rx + 3, ry + rh - 6, 3, 3);
        ctx.fillRect(rx + rw - 6, ry + rh - 6, 3, 3);
        return;
      }

      // Cargo crate (sealed = bright emerald, held = cyan glow, moving = warm factory cargo)
      var isSealed = crate.state === 'sealed';
      var isHeld = crate.state === 'held';
      var bodyCol = isSealed ? '#159A68' : (crate.variant === 1 ? '#29659E' : (crate.variant === 2 ? '#7C4DB8' : '#C98322'));
      var hiCol = isSealed ? COL_GREEN : (crate.variant === 1 ? COL_CYAN : (crate.variant === 2 ? COL_PURPLE : COL_YELLOW));
      var darkCol = isSealed ? '#0B5A3C' : '#181D36';

      // Glow when held or sealed
      if (isHeld || isSealed) {
        ctx.fillStyle = isSealed ? 'rgba(0, 255, 157, 0.35)' : 'rgba(0, 240, 255, 0.35)';
        ctx.fillRect(rx - 3, ry - 3, rw + 6, rh + 6);
      }

      // Crisp pixel crate body
      ctx.fillStyle = '#090A14';
      ctx.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
      ctx.fillStyle = bodyCol;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.fillStyle = hiCol;
      ctx.fillRect(rx + 2, ry + 2, rw - 4, 4);
      ctx.fillStyle = darkCol;
      ctx.fillRect(rx + 2, ry + rh - 5, rw - 4, 3);

      // Packing straps
      ctx.fillStyle = '#15182B';
      ctx.fillRect(rx + 6, ry, 3, rh);
      ctx.fillRect(rx + rw - 9, ry, 3, rh);

      // Center label or green seal stamp
      var midX = rx + Math.floor(rw * 0.5);
      var midY = ry + Math.floor(rh * 0.5) + 1;
      if (isSealed) {
        ctx.fillStyle = COL_GREEN;
        ctx.fillRect(midX - 9, midY - 6, 18, 12);
        ctx.fillStyle = '#092419';
        ctx.fillRect(midX - 5, midY, 3, 3);
        ctx.fillRect(midX - 2, midY + 2, 3, 3);
        ctx.fillRect(midX + 1, midY - 1, 3, 3);
        ctx.fillRect(midX + 4, midY - 4, 3, 3);
      } else {
        ctx.fillStyle = COL_WHITE;
        ctx.fillRect(midX - 6, midY - 4, 12, 8);
        ctx.fillStyle = '#202642';
        ctx.fillRect(midX - 4, midY - 2, 3, 4);
        ctx.fillRect(midX + 1, midY - 2, 2, 4);
      }
    }

    function drawCraneAndSealerRig(ctx, deck, team, isLocal) {
      var zc = deck.zoneCenterX;
      var gy = deck.gantryY;
      var beltTop = deck.beltY;
      var crateTopY = beltTop - deck.crateH;

      // Overhead gantry steel rail
      ctx.fillStyle = '#1E2340';
      ctx.fillRect(deck.beltX, gy, deck.beltW, 6);
      ctx.fillStyle = '#4B578C';
      ctx.fillRect(deck.beltX, gy, deck.beltW, 2);

      // Target Zone floor guide glow
      var zoneLeft = zc - deck.zoneW * 0.5;
      var cargoInZone = !!findTargetCargoCrate(team);
      var held = getCrateById(team, team.heldCrateId);
      var pulse = 0.55 + 0.45 * Math.sin(animTime * 9);

      var zoneColor = COL_BORDER;
      if (held) {
        zoneColor = team.sealLockTimer > 0 ? COL_RED : COL_GREEN;
      } else if (cargoInZone) {
        zoneColor = COL_YELLOW;
      }

      ctx.save();
      ctx.fillStyle = held
        ? (team.sealLockTimer > 0 ? 'rgba(255,51,102,0.16)' : 'rgba(0,255,157,0.18)')
        : (cargoInZone ? 'rgba(255,230,0,0.15)' : 'rgba(0,240,255,0.06)');
      ctx.fillRect(Math.round(zoneLeft), gy + 6, Math.round(deck.zoneW), beltTop - gy - 6);

      // Corner target brackets
      ctx.fillStyle = zoneColor;
      ctx.globalAlpha = cargoInZone || held ? (0.65 + 0.35 * pulse) : 0.45;
      var bl = 8;
      // Left bracket
      ctx.fillRect(Math.round(zoneLeft), beltTop - deck.crateH - 8, bl, 3);
      ctx.fillRect(Math.round(zoneLeft), beltTop - deck.crateH - 8, 3, deck.crateH + 8);
      // Right bracket
      ctx.fillRect(Math.round(zoneLeft + deck.zoneW - bl), beltTop - deck.crateH - 8, bl, 3);
      ctx.fillRect(Math.round(zoneLeft + deck.zoneW - 3), beltTop - deck.crateH - 8, 3, deck.crateH + 8);
      ctx.restore();

      // CRANE CLAW RIG (mounted left-of-center & drops onto crate center)
      var craneExtend = team.craneAnim * (crateTopY - (gy + 16));
      var clawY = Math.round(gy + 14 + craneExtend);
      var craneX = zc;

      // Crane carriage on rail
      ctx.fillStyle = '#2E365C';
      ctx.fillRect(craneX - 24, gy - 2, 48, 12);
      ctx.fillStyle = COL_CYAN;
      ctx.fillRect(craneX - 20, gy + 1, 14, 4);

      // Hydraulic rod
      ctx.fillStyle = '#8A98C7';
      ctx.fillRect(craneX - 3, gy + 10, 6, Math.max(4, clawY - (gy + 10)));
      ctx.fillStyle = '#D5E0FF';
      ctx.fillRect(craneX - 1, gy + 10, 2, Math.max(4, clawY - (gy + 10)));

      // Magnetic pincer head
      var jawSpread = held ? Math.round(deck.crateW * 0.52) : Math.round(deck.crateW * 0.64);
      ctx.fillStyle = held ? COL_CYAN : (team.craneRecoil > 0 ? COL_ORANGE : '#5C699E');
      ctx.fillRect(craneX - jawSpread, clawY, jawSpread * 2, 6);
      // Left & right claw teeth
      ctx.fillRect(craneX - jawSpread, clawY + 5, 5, 11);
      ctx.fillRect(craneX + jawSpread - 5, clawY + 5, 5, 11);
      // Inner grip tips
      ctx.fillStyle = held ? COL_YELLOW : '#93A3D8';
      ctx.fillRect(craneX - jawSpread + 3, clawY + 13, 5, 3);
      ctx.fillRect(craneX + jawSpread - 8, clawY + 13, 5, 3);

      // SEALER STAMP ARM (mounted on right side of carriage, stamps down onto crate)
      var stampDrop = team.stampAnim * (crateTopY - (gy + 14) + 6);
      var stampY = Math.round(gy + 12 + stampDrop);
      var stampX = zc + 14;
      var locked = team.sealLockTimer > 0;

      ctx.fillStyle = locked ? COL_RED : COL_GREEN;
      ctx.fillRect(craneX + 6, gy + 1, 14, 4);

      // Stamp piston
      ctx.fillStyle = locked ? '#6A2338' : '#326A58';
      ctx.fillRect(stampX - 2, gy + 10, 4, Math.max(4, stampY - (gy + 10)));
      // Stamp head
      ctx.fillStyle = locked ? COL_RED : (team.stampAnim > 0.2 ? COL_GREEN : '#2A8F6B');
      ctx.fillRect(stampX - 9, stampY, 18, 7);
      ctx.fillStyle = COL_WHITE;
      ctx.fillRect(stampX - 6, stampY + 5, 12, 2);

      // If SEALER IS LOCKED (jammed by enemy scrap!), draw crisp padlock + countdown bar
      if (locked) {
        var shakeOff = team.jamFlash > 0 ? Math.round(Math.sin(animTime * 55) * 3) : 0;
        var lx = zc + shakeOff;
        var ly = gy + (isLocal ? 36 : 24);
        drawBox(ctx, lx - 54, ly - 15, 108, 30, '#360D1C', COL_RED, null);
        // Mini pixel padlock icon
        ctx.fillStyle = COL_YELLOW;
        ctx.fillRect(lx - 44, ly - 7, 10, 8);
        ctx.fillRect(lx - 42, ly - 11, 6, 4);
        ctx.fillStyle = '#360D1C';
        ctx.fillRect(lx - 40, ly - 9, 2, 2);

        drawText(ctx, 'K\u0130L\u0130TL\u0130 ' + team.sealLockTimer.toFixed(1) + 's', lx + 8, ly - 1, 10, COL_YELLOW, 'center', COL_BG);

        // Lock progress bar
        var ratio = clamp(team.sealLockTimer / SEAL_LOCK_DURATION, 0, 1);
        ctx.fillStyle = '#180810';
        ctx.fillRect(lx - 46, ly + 8, 92, 4);
        ctx.fillStyle = COL_RED;
        ctx.fillRect(lx - 46, ly + 8, Math.round(92 * ratio), 4);
      }
    }

    function drawConveyorDeck(ctx, deck, team, isLocal) {
      var meta = TEAM_META[team.index];
      var borderCol = team.jamFlash > 0.2 ? COL_RED : meta.color;
      drawBox(ctx, deck.x, deck.y, deck.w, deck.h, COL_PANEL, borderCol, COL_SHADOW);

      // Header bar inside deck
      var headerY = deck.y + 16;
      var labelPrefix = isLocal ? 'SEN\u0130N BANDIN: ' : 'RAK\u0130P: ';
      drawText(ctx, labelPrefix + meta.name, deck.x + 12, headerY, isLocal ? 11 : 10, meta.color, 'left', COL_BG);

      // Role tags in header
      var cP = getPlayerByRole(team, 'crane');
      var sP = getPlayerByRole(team, 'sealer');
      var cTag = cP ? (cP.id === localPlayerId ? 'SEN' : cP.name.slice(0, 5)) : 'BOT';
      var sTag = sP ? (sP.id === localPlayerId ? 'SEN' : sP.name.slice(0, 5)) : 'BOT';

      var tagText = 'V:' + cTag + '  M:' + sTag;
      if (team.combo >= 2 && isLocal) {
        tagText = 'SER\u0130 x' + team.combo + ' | ' + tagText;
      }
      drawText(ctx, tagText, deck.x + deck.w - 10, headerY, 9, COL_WHITE, 'right', COL_BG);

      // Crane & Sealer overhead rig + target zone
      drawCraneAndSealerRig(ctx, deck, team, isLocal);

      // Draw all crates sitting on this belt
      for (var k = 0; k < team.crates.length; k++) {
        var cr = team.crates[k];
        if (cr.state === 'thrown') continue;
        var cx = beltUtoX(deck, cr.u);
        if (cx < deck.beltX - 8 || cx > deck.beltX + deck.beltW + 8) continue;
        drawCrateSprite(ctx, cx, deck.beltY, deck.crateW, deck.crateH, cr);
      }

      // Conveyor belt body
      var bx = deck.beltX;
      var by = deck.beltY;
      var bw = deck.beltW;
      var bh = deck.beltH;

      // Belt dark track
      ctx.fillStyle = '#0D0F1D';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#252B4A';
      ctx.fillRect(bx + 2, by + 2, bw - 4, 8);

      // Animated conveyor treads moving left -> right
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 2, by + 2, bw - 4, 10);
      ctx.clip();
      var treadStep = 18;
      var treadShift = Math.floor(team.beltOffset) % treadStep;
      ctx.fillStyle = meta.color;
      ctx.globalAlpha = 0.55;
      for (var tx = bx - treadStep + treadShift; tx < bx + bw + treadStep; tx += treadStep) {
        ctx.fillRect(tx, by + 3, 6, 4);
      }
      ctx.restore();

      // Hazard stripe lower trim
      drawHazardBar(ctx, bx + 4, by + bh - 8, bw - 8, 6, team.beltOffset * 0.4);

      // Rotating mechanical rollers along the belt
      var rollerY = by + 17;
      var rollerCount = 9;
      var rollerGap = (bw - 24) / (rollerCount - 1);
      for (var r = 0; r < rollerCount; r++) {
        var rx = Math.round(bx + 12 + r * rollerGap);
        ctx.fillStyle = '#141729';
        ctx.fillRect(rx - 5, rollerY - 5, 10, 10);
        ctx.fillStyle = '#6270A6';
        ctx.fillRect(rx - 4, rollerY - 4, 8, 8);
        // Spinning spoke pixel
        var phase = Math.floor((team.beltOffset * 0.25 + r) % 4);
        ctx.fillStyle = COL_WHITE;
        var sx = phase === 0 ? -2 : (phase === 2 ? 1 : 0);
        var sy = phase === 1 ? -2 : (phase === 3 ? 1 : 0);
        ctx.fillRect(rx + sx - 1, rollerY + sy - 1, 2, 2);
      }

      // Left entry chute & right dispatch chute caps
      ctx.fillStyle = '#313963';
      ctx.fillRect(bx - 4, by - deck.crateH - 4, 10, deck.crateH + bh + 4);
      ctx.fillStyle = meta.color;
      ctx.fillRect(bx - 4, by - deck.crateH - 4, 3, deck.crateH + bh + 4);

      ctx.fillStyle = '#313963';
      ctx.fillRect(bx + bw - 6, by - deck.crateH - 4, 10, deck.crateH + bh + 4);
      ctx.fillStyle = COL_GREEN;
      ctx.fillRect(bx + bw + 1, by - deck.crateH - 4, 3, deck.crateH + bh + 4);
    }

    function drawDividerCallout(ctx) {
      var d = DIVIDER_BAR;
      var localTeam = teams[localTeamIdx];
      var myRole = getRoleForPlayer(localPlayerId);
      var msg = '';
      var col = COL_WHITE;
      var border = COL_BORDER;

      if (swapBannerTimer > 0) {
        msg = '\u26a1 ROL DE\u011e\u0130\u015e\u0130M\u0130! ' + (myRole === 'crane' ? 'ARTIK V\u0130N\u00c7S\u0130N!' : 'ARTIK M\u00dcH\u00dcRC\u00dcS\u00dcN!');
        col = COL_YELLOW;
        border = COL_YELLOW;
      } else if (localTeam.sealLockTimer > 0) {
        msg = 'M\u00dcH\u00dcR K\u0130L\u0130TL\u0130! (' + localTeam.sealLockTimer.toFixed(1) + 's)';
        col = COL_RED;
        border = COL_RED;
      } else if (myRole === 'crane' && findTargetCargoCrate(localTeam) && localTeam.heldCrateId === null) {
        msg = 'KUTU HEDEFTE! V\u0130N\u00c7 TUT!';
        col = COL_YELLOW;
        border = COL_YELLOW;
      } else if (myRole === 'sealer' && localTeam.heldCrateId !== null) {
        msg = 'KUTU TUTULDU! \u015e\u0130MD\u0130 M\u00dcH\u00dcRLE!';
        col = COL_GREEN;
        border = COL_GREEN;
      } else if (findThrowableScrapCrate(localTeam)) {
        msg = 'GR\u0130 HURDA BANTDA! HURDA AT!';
        col = COL_ORANGE;
        border = COL_ORANGE;
      } else if (myRole === 'crane') {
        msg = 'KUTU HEDEFE GEL\u0130NCE V\u0130N\u00c7 TUT';
        col = COL_CYAN;
      } else {
        msg = 'ORTA\u011eIN TUTUNCA M\u00dcH\u00dcRLE (+20)';
        col = COL_GREEN;
      }

      drawBox(ctx, d.x, d.y, d.w, d.h, COL_STEEL_DARK, border, null);
      drawText(ctx, msg, d.x + d.w * 0.5, d.y + d.h * 0.5, 10, col, 'center', COL_BG);
    }

    function drawActionButtons(ctx) {
      var localTeam = teams[localTeamIdx];
      var myRole = getRoleForPlayer(localPlayerId);
      var pulse = 0.5 + 0.5 * Math.sin(animTime * 10);

      // LEFT PRIMARY BUTTON (VİNÇ TUT or MÜHÜRLE)
      var bp = BTN_PRIMARY;
      var pOffY = primaryPressed ? 3 : 0;
      var pFill = '#1A2444';
      var pBorder = COL_CYAN;
      var pTitle = '';
      var pSub = '';
      var pTitleCol = COL_WHITE;

      if (myRole === 'crane') {
        var cargoReady = !!findTargetCargoCrate(localTeam);
        var isHolding = localTeam.heldCrateId !== null;
        pTitle = isHolding ? 'TUTULUYOR!' : 'V\u0130N\u00c7 TUT';
        pSub = isHolding ? 'ORTA\u011eIN M\u00dcH\u00dcRLES\u0130N' : (cargoReady ? '\u015e\u0130MD\u0130 BAS!' : 'KUTU HEDEFE GEL\u0130NCE');
        if (isHolding) {
          pFill = '#0F3E52';
          pBorder = COL_CYAN;
          pTitleCol = COL_CYAN;
        } else if (cargoReady) {
          pFill = pulse > 0.5 ? '#3C360A' : '#2C2708';
          pBorder = COL_YELLOW;
          pTitleCol = COL_YELLOW;
        } else {
          pFill = '#171C36';
          pBorder = '#4C649E';
          pTitleCol = COL_WHITE;
        }
      } else {
        var crateHeld = localTeam.heldCrateId !== null;
        var locked = localTeam.sealLockTimer > 0;
        pTitle = locked ? 'K\u0130L\u0130TL\u0130!' : 'M\u00dcH\u00dcRLE';
        pSub = locked ? ('A\u00c7ILMA: ' + localTeam.sealLockTimer.toFixed(1) + 's') : (crateHeld ? '+20 TAKIM PUANI!' : 'V\u0130N\u00c7 TUTUNCA BAS');
        if (locked) {
          pFill = '#3B0F20';
          pBorder = COL_RED;
          pTitleCol = COL_RED;
        } else if (crateHeld) {
          pFill = pulse > 0.5 ? '#0D4A35' : '#083827';
          pBorder = COL_GREEN;
          pTitleCol = COL_GREEN;
        } else {
          pFill = '#171F34';
          pBorder = '#3E7A66';
          pTitleCol = COL_WHITE;
        }
      }

      if (primaryBtnFlash > 0) {
        pBorder = COL_WHITE;
      }

      drawBox(ctx, bp.x, bp.y + pOffY, bp.w, bp.h - pOffY, pFill, pBorder, primaryPressed ? null : COL_SHADOW);

      // Role mini icon inside left of primary button
      var ix = bp.x + 24;
      var iy = bp.y + pOffY + 34;
      if (myRole === 'crane') {
        ctx.fillStyle = pTitleCol;
        ctx.fillRect(ix - 2, iy - 14, 4, 12);
        ctx.fillRect(ix - 12, iy - 2, 24, 5);
        ctx.fillRect(ix - 12, iy + 3, 5, 9);
        ctx.fillRect(ix + 7, iy + 3, 5, 9);
      } else {
        ctx.fillStyle = pTitleCol;
        ctx.fillRect(ix - 4, iy - 14, 8, 12);
        ctx.fillRect(ix - 12, iy - 2, 24, 8);
        ctx.fillStyle = COL_WHITE;
        ctx.fillRect(ix - 10, iy + 6, 20, 4);
      }

      drawText(ctx, pTitle, bp.x + 114, bp.y + pOffY + 34, 18, pTitleCol, 'center', COL_BG);
      drawText(ctx, pSub, bp.x + bp.w * 0.5, bp.y + pOffY + 66, 10, COL_WHITE, 'center', COL_BG);

      // RIGHT SECONDARY BUTTON (HURDA AT!)
      var bs = BTN_SCRAP;
      var sOffY = scrapPressed ? 3 : 0;
      var scrapReady = !!findThrowableScrapCrate(localTeam);
      var sFill = scrapReady ? (pulse > 0.5 ? '#4C240B' : '#3A1A08') : '#181A2E';
      var sBorder = scrapReady ? COL_ORANGE : '#454C70';
      var sTitleCol = scrapReady ? COL_YELLOW : COL_MUTED;
      if (scrapBtnFlash > 0) sBorder = COL_WHITE;

      drawBox(ctx, bs.x, bs.y + sOffY, bs.w, bs.h - sOffY, sFill, sBorder, scrapPressed ? null : COL_SHADOW);

      // Ready indicator badge
      if (scrapReady) {
        ctx.fillStyle = COL_RED;
        ctx.fillRect(bs.x + bs.w - 20, bs.y + sOffY + 8, 10, 10);
        ctx.fillStyle = COL_YELLOW;
        ctx.fillRect(bs.x + bs.w - 17, bs.y + sOffY + 11, 4, 4);
      }

      drawText(ctx, 'HURDA AT!', bs.x + bs.w * 0.5, bs.y + sOffY + 34, 15, sTitleCol, 'center', COL_BG);
      drawText(ctx, scrapReady ? '+8 & 1.5s K\u0130L\u0130T' : 'HURDA BEKLE', bs.x + bs.w * 0.5, bs.y + sOffY + 66, 9, scrapReady ? COL_ORANGE : COL_MUTED, 'center', COL_BG);
    }

    function drawProjectiles(ctx) {
      for (var k = 0; k < projectiles.length; k++) {
        var p = projectiles[k];
        var prog = clamp(p.t / p.duration, 0, 1);
        var px = p.startX + (p.endX - p.startX) * prog;
        var arc = Math.sin(prog * Math.PI) * 34;
        var py = p.startY + (p.endY - p.startY) * prog - arc;

        // Motion trail
        ctx.fillStyle = 'rgba(255, 153, 51, 0.35)';
        ctx.fillRect(Math.round(px - 10), Math.round(py - 8), 20, 16);

        ctx.save();
        ctx.translate(Math.round(px), Math.round(py));
        ctx.rotate(p.spin);
        ctx.fillStyle = '#0D0E18';
        ctx.fillRect(-13, -10, 26, 20);
        ctx.fillStyle = '#6A748E';
        ctx.fillRect(-11, -8, 22, 16);
        ctx.fillStyle = COL_ORANGE;
        ctx.fillRect(-10, -3, 20, 6);
        ctx.fillStyle = COL_RED;
        ctx.fillRect(-8, -6, 4, 4);
        ctx.fillRect(4, 2, 4, 4);
        ctx.restore();
      }
    }

    function drawLocalParticles(ctx) {
      for (var k = 0; k < localParticles.length; k++) {
        var pt = localParticles[k];
        var alpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - pt.size * 0.5), Math.round(pt.y - pt.size * 0.5), pt.size, pt.size);
        ctx.restore();
      }
    }

    function drawPlayerCards(ctx) {
      // Display ordered 4 slots (P0, P1 = Blue; P2, P3 = Red)
      var ordered = [];
      var t, m;
      for (t = 0; t < 2; t++) {
        for (m = 0; m < teams[t].members.length; m++) {
          ordered.push({ player: teams[t].members[m], teamIdx: t });
        }
      }

      for (var i = 0; i < 4; i++) {
        var cx = CARDS_START_X + i * CARD_STEP;
        var cy = CARDS_Y;
        var entry = ordered[i];

        if (!entry) {
          drawBox(ctx, cx, cy, CARD_W, CARD_H, COL_PANEL, '#262C4D', COL_SHADOW);
          drawText(ctx, 'BO\u015e', cx + CARD_W * 0.5, cy + CARD_H * 0.5, 11, COL_MUTED, 'center', COL_BG);
          continue;
        }

        var p = playerMap[entry.player.id] || entry.player;
        var meta = TEAM_META[entry.teamIdx];
        var isLocal = p.id === localPlayerId;
        var role = getRoleForPlayer(p.id);

        var fillCol = isLocal ? '#1E2546' : COL_PANEL;
        var borderCol = isLocal ? COL_YELLOW : meta.color;
        drawBox(ctx, cx, cy, CARD_W, CARD_H, fillCol, borderCol, COL_SHADOW);

        // Team strip at top inside border (y = cy + 3..cy + 7)
        ctx.fillStyle = meta.color;
        ctx.fillRect(cx + 4, cy + 4, CARD_W - 8, 4);

        // Role badge text (y = cy + 18 -> 18px from top border >= 12px rule!)
        var roleShort = role === 'crane' ? 'V\u0130N\u00c7' : 'M\u00dcH\u00dcR';
        var roleCol = role === 'crane' ? COL_YELLOW : COL_GREEN;
        drawText(ctx, roleShort, cx + CARD_W * 0.5, cy + 18, 9, roleCol, 'center', COL_BG);

        // Avatar centered cleanly (y = cy + 28..58)
        var avSize = 30;
        var avX = cx + Math.round((CARD_W - avSize) * 0.5);
        var avY = cy + 28;
        ctx.fillStyle = '#0D0F1E';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, avSize);
        }

        // Player Name truncated to 7 chars (y = cy + 72)
        var shortName = String(p.name || 'OYUNCU').slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W * 0.5, cy + 73, 10, isLocal ? COL_YELLOW : COL_WHITE, 'center', COL_BG);

        // Live Score (y = cy + 94 -> 18px from bottom border >= 12px rule!)
        drawText(ctx, String(p.score || 0), cx + CARD_W * 0.5, cy + 94, 15, meta.color, 'center', COL_BG);
      }
    }

    // Seed initial preview crates immediately so render(ctx) looks great before start()
    seedInitialCrates();

    // =========================================================================
    // PUBLIC INSTANCE CONTRACT
    // =========================================================================
    return {
      start: function () {
        started = true;
        ended = false;
        elapsed = 0;
        timeLeft = api.duration || GAME_DURATION;
        rolesSwapped = false;
        swapBannerTimer = 0;
        projectiles = [];
        localParticles = [];
        if (api.sfx && api.sfx.start) api.sfx.start();
        if (api.isHost) {
          broadcastStateSnapshot();
        }
      },

      update: function (dt, tl) {
        if (destroyed) return;
        var safeDt = Math.min(Math.max(dt || 0, 0), 0.05);
        animTime += safeDt;
        primaryBtnFlash = Math.max(0, primaryBtnFlash - safeDt);
        scrapBtnFlash = Math.max(0, scrapBtnFlash - safeDt);
        swapBannerTimer = Math.max(0, swapBannerTimer - safeDt);

        if (typeof tl === 'number') {
          timeLeft = tl;
        }

        // Update local visual particles even before start
        var aliveParticles = [];
        for (var pIdx = 0; pIdx < localParticles.length; pIdx++) {
          var pt = localParticles[pIdx];
          pt.life -= safeDt;
          if (pt.life > 0) {
            pt.x += pt.vx * safeDt;
            pt.y += pt.vy * safeDt;
            pt.vy += 160 * safeDt;
            aliveParticles.push(pt);
          }
        }
        localParticles = aliveParticles;

        if (!started || ended) return;

        elapsed += safeDt;

        // Check mid-game role swap at 22.5s
        if (api.isHost && !rolesSwapped && elapsed >= SWAP_TIME) {
          triggerRoleSwap();
          broadcastStateSnapshot();
        }

        var beltSpeed = getCurrentBeltSpeed();

        // Update both teams' belts and bots
        for (var t = 0; t < 2; t++) {
          updateTeamSimulation(teams[t], safeDt, beltSpeed);
          if (api.isHost) {
            updateBotsForTeam(teams[t], safeDt);
          }
        }

        // Update flying scrap projectiles
        var activeProj = [];
        for (var k = 0; k < projectiles.length; k++) {
          var proj = projectiles[k];
          proj.t += safeDt;
          proj.spin += safeDt * 12;
          if (proj.t >= proj.duration) {
            if (!proj.resolved) {
              proj.resolved = true;
              resolveScrapImpact(proj);
            }
          } else {
            activeProj.push(proj);
          }
        }
        projectiles = activeProj;

        // Periodic host state sync for remote clients
        if (api.isHost) {
          syncTimer += safeDt;
          if (syncTimer >= SYNC_INTERVAL) {
            syncTimer = 0;
            broadcastStateSnapshot();
          }
        }
      },

      render: function (ctx) {
        if (!ctx || destroyed) return;
        ctx.save();
        drawBackground(ctx);
        drawTopBanner(ctx);
        drawConveyorDeck(ctx, ENEMY_DECK, teams[enemyTeamIdx], false);
        drawDividerCallout(ctx);
        drawConveyorDeck(ctx, LOCAL_DECK, teams[localTeamIdx], true);
        drawActionButtons(ctx);
        drawPlayerCards(ctx);
        drawProjectiles(ctx);
        drawLocalParticles(ctx);
        ctx.restore();
      },

      onPointerDown: function (x, y) {
        if (!started || ended) return;
        // 1. Primary Role Button (VİNÇ TUT / MÜHÜRLE)
        if (hitRect(x, y, BTN_PRIMARY)) {
          triggerPrimaryDown();
          return;
        }
        // 2. Scrap Throw Button (HURDA AT!)
        if (hitRect(x, y, BTN_SCRAP)) {
          triggerScrapDown();
          return;
        }
        // 3. Direct tap on local conveyor belt: tap a gray scrap crate -> throw it, else primary action
        if (hitRect(x, y, LOCAL_DECK)) {
          var localTeam = teams[localTeamIdx];
          for (var k = 0; k < localTeam.crates.length; k++) {
            var c = localTeam.crates[k];
            if (c.state === 'moving' && c.type === 'scrap') {
              var cx = beltUtoX(LOCAL_DECK, c.u);
              var cy = LOCAL_DECK.beltY - LOCAL_DECK.crateH * 0.5;
              if (Math.abs(x - cx) <= 30 && Math.abs(y - cy) <= 30) {
                triggerScrapDown();
                return;
              }
            }
          }
          triggerPrimaryDown();
        }
      },

      onPointerMove: function () {
        // Hold state tracked cleanly via onPointerDown/onPointerUp
      },

      onPointerUp: function () {
        scrapPressed = false;
        triggerPrimaryUp();
      },

      onRemoteAction: function (playerId, action) {
        if (!api.isHost || !action || !started || ended) return;
        var team = getTeamForPlayer(playerId);
        var role = getRoleForPlayer(playerId);
        if (action.type === 'crane_down' && role === 'crane') {
          handleCraneDown(team, playerId);
        } else if (action.type === 'crane_up' && role === 'crane') {
          handleCraneUp(team);
        } else if (action.type === 'seal' && role === 'sealer') {
          handleSeal(team, playerId);
        } else if (action.type === 'throw_scrap') {
          handleThrowScrap(team, playerId);
        }
        broadcastStateSnapshot();
      },

      onPrivateData: function () {
        // No secret per-player hidden info needed in Kargo Bandı
      },

      onPublicData: function (payload) {
        applyPublicSnapshot(payload);
      },

      onKeyDown: function (key) {
        if (!started || ended) return;
        var k = String(key || '').toLowerCase();
        if (k === ' ' || k === 'space' || k === 'enter' || k === 'z' || k === 'j' || k === 'arrowdown') {
          triggerPrimaryDown();
          // Keyboard tap uses minimum hold time cleanly
          pointerHoldingPrimary = false;
          primaryPressed = false;
        } else if (k === 'x' || k === 'k' || k === 'arrowup' || k === 'shift') {
          triggerScrapDown();
          scrapPressed = false;
        }
      },

      destroy: function () {
        destroyed = true;
        projectiles = [];
        localParticles = [];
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
      create: createGame
    });
  }
})();
