/* Lemon Interactive - Social Box
 * Mini Game 49: Enerji Şebekesi (Strateji & Risk - Siber Şehir)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art / Turn-Based (5 Rounds)
 */
(function () {
  'use strict';

  var GAME_ID = 'enerji-sebekesi';
  var GAME_NUMBER = '49';
  var GAME_TITLE = 'Enerji \u015eebekesi';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 60;
  var TOTAL_ROUNDS = 5;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = '4 mahalleye gizlice g\u00fc\u00e7 da\u011f\u0131t! A\u015f\u0131r\u0131 y\u00fcklenen \u00e7\u00f6ker, dengelide lider kazan\u0131r!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Strict Layout Regions inside x:[10..350], y:[8..630]
  var BANNER_X = 10;
  var BANNER_Y = 10;
  var BANNER_W = 340;
  var BANNER_H = 58;

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434;

  var POOL_X = 16;
  var POOL_Y = 80;
  var POOL_W = 328;
  var POOL_H = 30;

  var GRID_COL_X = [16, 183];
  var GRID_ROW_Y = [116, 284];
  var DIST_W = 161;
  var DIST_H = 162;

  var RESET_BTN = { x: 16, y: 452, w: 78, h: 50 };
  var LOCK_BTN = { x: 100, y: 452, w: 244, h: 50 };

  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112;
  var CARD_STEP_X = 86;

  // Gameplay Constants
  var MAX_POWER = 10;
  var STEP_MW = 2;
  var SECOND_PLACE_BONUS = 12;
  var PHASE_ALLOC_DURATION = 15.0;
  var ALL_LOCKED_ADVANCE_DELAY = 0.68;
  var PHASE_REVEAL_DURATION = 3.4;
  var SYNC_INTERVAL = 0.14;

  var SEAT_COLORS = ['#00FF9D', '#00F0FF', '#FFE600', '#FF3EA5'];

  // 4 Cyber City Districts
  var DISTRICT_TEMPLATES = [
    {
      id: 0,
      name: 'NEON PAZAR',
      shortName: 'PAZAR',
      accent: '#FF3EA5',
      darkTint: '#26112B',
      baseCap: 12,
      baseReward: 34,
      style: 'market'
    },
    {
      id: 1,
      name: 'S\u0130BER L\u0130MAN',
      shortName: 'L\u0130MAN',
      accent: '#00F0FF',
      darkTint: '#0D2234',
      baseCap: 15,
      baseReward: 28,
      style: 'harbor'
    },
    {
      id: 2,
      name: 'KUANTUM KULE',
      shortName: 'KULE',
      accent: '#FFE600',
      darkTint: '#29220F',
      baseCap: 18,
      baseReward: 30,
      style: 'tower'
    },
    {
      id: 3,
      name: 'VER\u0130 MERKEZ\u0130',
      shortName: 'VER\u0130',
      accent: '#00FF9D',
      darkTint: '#0D2622',
      baseCap: 22,
      baseReward: 22,
      style: 'server'
    }
  ];

  // Round capacity & reward tables (varied cleanly across 5 rounds while keeping 12..22 MW & +20..+36)
  var ROUND_PRESETS = [
    { caps: [12, 15, 18, 22], rewards: [36, 28, 30, 22] },
    { caps: [14, 12, 20, 18], rewards: [30, 36, 24, 26] },
    { caps: [16, 18, 12, 22], rewards: [26, 24, 36, 20] },
    { caps: [12, 22, 15, 18], rewards: [34, 20, 32, 26] },
    { caps: [14, 16, 18, 22], rewards: [36, 32, 28, 24] }
  ];

  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
  }

  function getPA() {
    return (typeof window !== 'undefined' && window.PixelArt) ? window.PixelArt : null;
  }

  function setCrisp(ctx) {
    var PA = getPA();
    if (PA && typeof PA.enforceCrisp === 'function') {
      PA.enforceCrisp(ctx);
      return;
    }
    ctx.imageSmoothingEnabled = false;
  }

  function fillDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var PA = getPA();
    if (PA && typeof PA.fillDitherBand === 'function') {
      PA.fillDitherBand(ctx, x, y, w, h, topCol, botCol);
      return;
    }
    var s = 2;
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = botCol;
    var mid = Math.floor(rh * 0.5);
    for (var py = ry; py < ry + rh; py += s) {
      var off = ((py / s) & 1) * s;
      if (py >= ry + mid) {
        ctx.fillRect(rx, py, rw, s);
      } else {
        for (var px = rx + off; px < rx + rw; px += s * 2) {
          ctx.fillRect(px, py, s, s);
        }
      }
    }
  }

  function fillTileTexture(ctx, x, y, w, h, tileName) {
    var PA = getPA();
    if (PA && typeof PA.fillTileTexture === 'function') {
      PA.fillTileTexture(ctx, x, y, w, h, tileName);
      return;
    }
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    ctx.fillStyle = '#16152E';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = '#212247';
    for (var gx = rx; gx < rx + rw; gx += 16) ctx.fillRect(gx, ry, 2, rh);
    for (var gy = ry; gy < ry + rh; gy += 16) ctx.fillRect(rx, gy, rw, 2);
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
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw - 2, rh - 2);
    }
    ctx.fillStyle = border || '#3A4B7C';
    ctx.fillRect(rx + 2, ry, rw - 4, rh);
    ctx.fillRect(rx, ry + 2, rw, rh - 4);
    ctx.fillStyle = fill || '#12192E';
    ctx.fillRect(rx + 2, ry + 2, Math.max(0, rw - 4), Math.max(0, rh - 4));
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 12) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 2);
    }
    ctx.fillStyle = color || '#F4F8FF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function createSeededRng(seed) {
    var a = (seed >>> 0) || 49202649;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function sumArray(arr) {
    var s = 0;
    for (var i = 0; i < arr.length; i++) s += arr[i] || 0;
    return s;
  }

  function sanitizeAlloc(raw) {
    var out = [0, 0, 0, 0];
    if (!raw || raw.length < 4) return out;
    var total = 0;
    for (var i = 0; i < 4; i++) {
      var val = Math.floor((Number(raw[i]) || 0) / STEP_MW) * STEP_MW;
      if (val < 0) val = 0;
      if (total + val > MAX_POWER) {
        val = Math.floor((MAX_POWER - total) / STEP_MW) * STEP_MW;
      }
      out[i] = val;
      total += val;
    }
    return out;
  }

  function getDistrictRect(idx) {
    var col = idx % 2;
    var row = Math.floor(idx / 2);
    return {
      x: GRID_COL_X[col],
      y: GRID_ROW_Y[row],
      w: DIST_W,
      h: DIST_H
    };
  }

  function getMinusRect(idx) {
    var r = getDistrictRect(idx);
    return { x: r.x + 6, y: r.y + 112, w: 46, h: 44 };
  }

  function getPlusRect(idx) {
    var r = getDistrictRect(idx);
    return { x: r.x + 109, y: r.y + 112, w: 46, h: 44 };
  }

  function createGame(api) {
    var rng = (api && typeof api.rng === 'function')
      ? api.rng
      : createSeededRng((api && api.seed) || 494949);

    var isHost = !api || api.isHost !== false;
    var localPlayerId = (api && api.localPlayerId) || 'p0';

    // Build normalized 4-player list
    var rawPlayers = (api && Array.isArray(api.players) && api.players.length > 0)
      ? api.players
      : [
          { id: 'p0', name: 'OYUNCU', avatarId: 0, isBot: false, color: SEAT_COLORS[0] },
          { id: 'bot1', name: 'VOLT', avatarId: 1, isBot: true, color: SEAT_COLORS[1] },
          { id: 'bot2', name: 'NEON', avatarId: 2, isBot: true, color: SEAT_COLORS[2] },
          { id: 'bot3', name: 'APEX', avatarId: 3, isBot: true, color: SEAT_COLORS[3] }
        ];

    var players = [];
    for (var pi = 0; pi < Math.min(4, rawPlayers.length); pi++) {
      var rp = rawPlayers[pi];
      players.push({
        id: rp.id || ('p' + pi),
        name: String(rp.name || ('P' + (pi + 1))),
        avatarId: (typeof rp.avatarId === 'number') ? rp.avatarId : pi,
        isBot: Boolean(rp.isBot),
        color: rp.color || SEAT_COLORS[pi % SEAT_COLORS.length],
        seatIndex: pi
      });
    }

    // Bot personalities for strategic variety
    var botProfiles = {};
    var archetypes = ['aggressive', 'analyst', 'opportunist', 'balanced'];
    for (var bi = 0; bi < players.length; bi++) {
      var bp = players[bi];
      if (bp.isBot) {
        var arch = archetypes[(bi + Math.floor(rng() * archetypes.length)) % archetypes.length];
        botProfiles[bp.id] = {
          archetype: arch,
          riskTolerance: arch === 'aggressive' ? 2.4 : (arch === 'opportunist' ? 1.2 : (arch === 'analyst' ? -0.6 : 0.4)),
          contrarian: arch === 'opportunist' ? 1.0 : (arch === 'aggressive' ? 0.5 : 0.15),
          preferThree: arch === 'analyst' ? 0.65 : (arch === 'balanced' ? 0.5 : 0.25)
        };
      }
    }

    // Background static skyline data (purely decorative cyber city inside playfield)
    var skylineBuildings = [];
    var bxCursor = 12;
    while (bxCursor < 346) {
      var bw = 14 + Math.floor(rng() * 18);
      var bh = 38 + Math.floor(rng() * 72);
      var litSeed = Math.floor(rng() * 9999);
      skylineBuildings.push({
        x: bxCursor,
        w: Math.min(bw, 348 - bxCursor),
        h: bh,
        accent: DISTRICT_TEMPLATES[Math.floor(rng() * 4)].accent,
        litSeed: litSeed
      });
      bxCursor += bw + 2;
    }

    // Game State
    var state = {
      started: false,
      finished: false,
      round: 0, // 0..4
      phase: 'ALLOC', // 'ALLOC' | 'REVEAL' | 'DONE'
      phaseTimer: PHASE_ALLOC_DURATION,
      allLockedCountdown: -1,
      revealElapsed: 0,
      revealPopped: [false, false, false, false],
      scoresApplied: false,
      elapsed: 0,
      syncTimer: 0,

      // Districts for current round
      districts: [],

      // History across rounds (used by smart bots & subtle UI intel)
      history: {
        crowdEMA: [10, 10, 10, 10],
        overloads: [0, 0, 0, 0],
        lastLoad: [0, 0, 0, 0],
        lastOverloaded: [false, false, false, false],
        lastWinBid: [6, 6, 6, 6]
      },

      // Per-player data for current round
      scores: {},
      allocations: {}, // authoritative on host; local player's own on client during ALLOC, all during REVEAL
      locked: {},
      botLockAt: {},
      botPlan: {},

      // Reveal results for current round
      districtResults: null,
      playerDeltas: {},

      // Local interactive state
      localAlloc: [0, 0, 0, 0],
      localLocked: false,
      pressedId: null,
      cardPulse: [0, 0, 0, 0],
      poolShake: 0,
      sparks: [],
      floaters: []
    };

    for (var si = 0; si < players.length; si++) {
      var sid = players[si].id;
      state.scores[sid] = 0;
      state.allocations[sid] = [0, 0, 0, 0];
      state.locked[sid] = false;
      state.playerDeltas[sid] = 0;
    }

    function playSfx(name) {
      if (api && api.sfx && typeof api.sfx[name] === 'function') {
        try { api.sfx[name](); } catch (_) {}
      }
    }

    function triggerBurst(x, y, color, count) {
      if (api && typeof api.burst === 'function') {
        try { api.burst(x, y, color, count || 12); } catch (_) {}
      }
      var n = Math.min(18, count || 10);
      for (var i = 0; i < n; i++) {
        var ang = (Math.PI * 2 * i) / n + (rng() - 0.5) * 0.4;
        var spd = 38 + rng() * 95;
        state.sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + rng() * 0.3,
          maxLife: 0.65,
          color: color || '#00FF9D',
          size: 2 + Math.floor(rng() * 3)
        });
      }
    }

    function triggerPopup(text, x, y, color) {
      if (api && typeof api.popup === 'function') {
        try { api.popup(text, x, y, color); } catch (_) {}
      }
      state.floaters.push({
        text: String(text),
        x: x,
        y: y,
        color: color || '#FFE600',
        life: 1.05,
        maxLife: 1.05
      });
    }

    function triggerShake(amp, dur) {
      if (api && typeof api.shake === 'function') {
        try { api.shake(amp, dur); } catch (_) {}
      }
    }

    function buildRoundDistricts(roundIdx) {
      var preset = ROUND_PRESETS[roundIdx % ROUND_PRESETS.length];
      // Deterministic slight shuffle of preset slots on rounds 1..4 so matches stay fresh
      var perm = [0, 1, 2, 3];
      if (roundIdx > 0) {
        for (var k = perm.length - 1; k > 0; k--) {
          var j = Math.floor(rng() * (k + 1));
          var tmp = perm[k];
          perm[k] = perm[j];
          perm[j] = tmp;
        }
      }
      var list = [];
      for (var i = 0; i < 4; i++) {
        var tpl = DISTRICT_TEMPLATES[i];
        var slot = perm[i];
        var cap = preset.caps[slot];
        var reward = preset.rewards[slot];
        // Slight final-round voltage surge (+2 reward on round 5 capped at 36)
        if (roundIdx === TOTAL_ROUNDS - 1) {
          reward = Math.min(36, reward + 2);
        }
        list.push({
          id: tpl.id,
          name: tpl.name,
          shortName: tpl.shortName,
          accent: tpl.accent,
          darkTint: tpl.darkTint,
          style: tpl.style,
          capacity: cap,
          reward: reward,
          lastLoad: state.history.lastLoad[i],
          lastOverloaded: state.history.lastOverloaded[i]
        });
      }
      return list;
    }

    // Smart Bot Strategic Allocation Engine
    // Tracks crowded districts from past rounds, weighs capacity/reward ratio vs overload risk,
    // and splits 10 MW across 2-3 districts intelligently.
    function computeSmartBotAllocation(botId) {
      var prof = botProfiles[botId] || {
        archetype: 'balanced',
        riskTolerance: 0.4,
        contrarian: 0.3,
        preferThree: 0.45
      };

      var scores = [];
      var expectedOthers = [];
      var maxSafeBid = [];

      for (var d = 0; d < 4; d++) {
        var dist = state.districts[d];
        var cap = dist.capacity;
        var rew = dist.reward;

        // 1. Estimate how much MW the other 3 players will send here
        var rewardPull = ((rew - 20) / 16) * 5.5; // 0..5.5 extra pull from high reward
        var baseTraffic = 6.2 + rewardPull;

        // Factor in historical crowding (EMA from previous rounds)
        var histCrowd = state.round === 0 ? baseTraffic : state.history.crowdEMA[d];
        var estOthers = baseTraffic * 0.45 + (histCrowd * 0.72) * 0.55;

        // If district just overloaded last round, others often shy away
        if (state.round > 0 && state.history.lastOverloaded[d]) {
          estOthers -= (2.2 + prof.contrarian * 2.5);
        }
        // Repeated overloads still signal danger
        estOthers += state.history.overloads[d] * 0.9;
        estOthers = clamp(estOthers, 3.0, 22.0);
        expectedOthers[d] = estOthers;

        // 2. Remaining safe headroom before blackout
        var headroom = cap - estOthers;
        var safeRoom = Math.floor(Math.max(2, headroom + prof.riskTolerance) / STEP_MW) * STEP_MW;
        maxSafeBid[d] = clamp(safeRoom, 2, 8);

        // 3. Evaluate reward-to-capacity efficiency & overload danger
        var rewardRatio = rew / Math.max(10, cap);
        var overloadRisk = Math.max(0, (estOthers + 4 - cap) * 3.8);
        if (cap <= 12 && estOthers >= 9) {
          overloadRisk += 4.5 - prof.riskTolerance;
        }
        // Bonus if we can likely outbid last winning bid safely
        var winTarget = state.round > 0 ? state.history.lastWinBid[d] : 6;
        var winChanceBonus = (headroom >= winTarget - 1) ? 5.0 : 0;

        var desirability = rew * 0.75 + rewardRatio * 7.5 + headroom * 1.45 + winChanceBonus - overloadRisk;
        // Slight per-round variance so bots are unpredictable
        desirability += (rng() - 0.5) * 7.5;

        scores.push({ id: d, score: desirability, headroom: headroom, cap: cap, rew: rew });
      }

      scores.sort(function (a, b) { return b.score - a.score; });

      // Decide whether to split 10 MW across 2 or 3 districts
      var useThree = rng() < prof.preferThree;
      var targetCount = useThree ? 3 : 2;
      var targets = [];
      for (var t = 0; t < targetCount; t++) {
        targets.push(scores[t].id);
      }

      var alloc = [0, 0, 0, 0];
      var rem = MAX_POWER;

      if (targetCount === 2) {
        var d0 = targets[0];
        var d1 = targets[1];
        // Choose split: 6+4 or 8+2 depending on safe headroom of primary target
        var primary = 6;
        if (maxSafeBid[d0] >= 8 && scores[0].score - scores[1].score > 5.5 && rng() < 0.48) {
          primary = 8;
        } else if (maxSafeBid[d0] <= 4) {
          primary = 4;
        }
        alloc[d0] = primary;
        alloc[d1] = MAX_POWER - primary;
        rem = 0;
      } else {
        // 3-district split: 4+4+2 or 6+2+2
        var t0 = targets[0];
        var t1 = targets[1];
        var t2 = targets[2];
        if (maxSafeBid[t0] >= 6 && rng() < 0.52) {
          alloc[t0] = 6;
          alloc[t1] = 2;
          alloc[t2] = 2;
        } else {
          alloc[t0] = 4;
          alloc[t1] = 4;
          alloc[t2] = 2;
        }
        rem = 0;
      }

      // Safety clamp: avoid putting 8 MW into a 12 MW district if it looks crowded
      for (var c = 0; c < 4; c++) {
        if (alloc[c] >= 8 && state.districts[c].capacity <= 12 && expectedOthers[c] >= 6) {
          alloc[c] -= 2;
          var fallback = scores[2].id;
          alloc[fallback] += 2;
        }
      }

      if (rem > 0) {
        alloc[scores[0].id] += rem;
      }
      return sanitizeAlloc(alloc);
    }

    function computeFallbackAlloc() {
      // Used if an idle human never places anything before timer expires
      var alloc = [0, 0, 0, 0];
      var dA = Math.floor(rng() * 4);
      var dB = (dA + 1 + Math.floor(rng() * 3)) % 4;
      alloc[dA] = 6;
      alloc[dB] = 4;
      return alloc;
    }

    function startRound(roundIdx) {
      state.round = roundIdx;
      state.phase = 'ALLOC';
      state.phaseTimer = PHASE_ALLOC_DURATION;
      state.allLockedCountdown = -1;
      state.revealElapsed = 0;
      state.revealPopped = [false, false, false, false];
      state.scoresApplied = false;
      state.districtResults = null;
      state.localAlloc = [0, 0, 0, 0];
      state.localLocked = false;
      state.cardPulse = [0, 0, 0, 0];

      state.districts = buildRoundDistricts(roundIdx);

      for (var i = 0; i < players.length; i++) {
        var pid = players[i].id;
        state.allocations[pid] = [0, 0, 0, 0];
        state.locked[pid] = false;
        state.playerDeltas[pid] = 0;
        if (players[i].isBot && isHost) {
          state.botPlan[pid] = computeSmartBotAllocation(pid);
          // Natural staggered bot thinking time (1.1s..3.3s), sped up if all humans lock early
          state.botLockAt[pid] = 1.1 + rng() * 2.2;
        }
      }

      if (api && typeof api.setTurnInfo === 'function') {
        api.setTurnInfo(roundIdx + 1, TOTAL_ROUNDS);
      }
      if (api && typeof api.setTimeLeft === 'function') {
        api.setTimeLeft(Math.ceil(PHASE_ALLOC_DURATION));
      }

      if (state.started) {
        playSfx('start');
      }

      broadcastState(true);
    }

    function checkAllHumansLocked() {
      for (var i = 0; i < players.length; i++) {
        if (!players[i].isBot && !state.locked[players[i].id]) {
          return false;
        }
      }
      return true;
    }

    function checkAllPlayersLocked() {
      for (var i = 0; i < players.length; i++) {
        if (!state.locked[players[i].id]) return false;
      }
      return true;
    }

    function resolveRoundOnHost() {
      // Ensure every player has a locked/sanitized allocation
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var pid = p.id;
        if (!state.locked[pid]) {
          if (p.isBot && state.botPlan[pid]) {
            state.allocations[pid] = sanitizeAlloc(state.botPlan[pid]);
          } else {
            var cur = sanitizeAlloc(state.allocations[pid]);
            if (sumArray(cur) === 0) {
              cur = computeFallbackAlloc();
            }
            state.allocations[pid] = cur;
          }
          state.locked[pid] = true;
          if (pid === localPlayerId) {
            state.localAlloc = state.allocations[pid].slice();
            state.localLocked = true;
          }
        }
      }

      var results = [];
      var deltas = {};
      for (var pi = 0; pi < players.length; pi++) {
        deltas[players[pi].id] = 0;
      }

      for (var d = 0; d < 4; d++) {
        var dist = state.districts[d];
        var totalLoad = 0;
        var entries = [];
        for (var j = 0; j < players.length; j++) {
          var pl = players[j];
          var amt = (state.allocations[pl.id] && state.allocations[pl.id][d]) || 0;
          totalLoad += amt;
          if (amt > 0) {
            entries.push({
              playerId: pl.id,
              seatIndex: pl.seatIndex,
              color: pl.color,
              avatarId: pl.avatarId,
              name: pl.name,
              amount: amt,
              rank: 0,
              points: 0
            });
          }
        }

        entries.sort(function (a, b) {
          if (b.amount !== a.amount) return b.amount - a.amount;
          return a.seatIndex - b.seatIndex;
        });

        var overloaded = totalLoad > dist.capacity;

        if (!overloaded && entries.length > 0) {
          var firstAmt = entries[0].amount;
          var firstCount = 0;
          for (var e = 0; e < entries.length; e++) {
            if (entries[e].amount === firstAmt) {
              entries[e].rank = 1;
              entries[e].points = dist.reward;
              deltas[entries[e].playerId] += dist.reward;
              firstCount++;
            }
          }
          // Competition ranking: if only 1 player took 1st, next highest tier gets +12
          if (firstCount === 1 && entries.length > 1) {
            var secondAmt = entries[1].amount;
            for (var e2 = 1; e2 < entries.length; e2++) {
              if (entries[e2].amount === secondAmt) {
                entries[e2].rank = 2;
                entries[e2].points = SECOND_PLACE_BONUS;
                deltas[entries[e2].playerId] += SECOND_PLACE_BONUS;
              }
            }
          }
        }

        // Update strategic history for bots & next-round display
        state.history.crowdEMA[d] = state.history.crowdEMA[d] * 0.45 + totalLoad * 0.55;
        state.history.lastLoad[d] = totalLoad;
        state.history.lastOverloaded[d] = overloaded;
        if (overloaded) {
          state.history.overloads[d] += 1;
        } else if (entries.length > 0) {
          state.history.lastWinBid[d] = entries[0].amount;
        }

        results.push({
          districtId: d,
          capacity: dist.capacity,
          reward: dist.reward,
          totalLoad: totalLoad,
          overloaded: overloaded,
          entries: entries
        });
      }

      state.districtResults = results;
      state.playerDeltas = deltas;
      state.phase = 'REVEAL';
      state.phaseTimer = PHASE_REVEAL_DURATION;
      state.revealElapsed = 0;
      state.revealPopped = [false, false, false, false];
      state.scoresApplied = false;

      if (api && typeof api.setTimeLeft === 'function') {
        api.setTimeLeft(Math.ceil(PHASE_REVEAL_DURATION));
      }

      playSfx('tick');
      broadcastState(true);
    }

    function applyRoundScores() {
      if (state.scoresApplied) return;
      state.scoresApplied = true;
      for (var i = 0; i < players.length; i++) {
        var pid = players[i].id;
        var gain = state.playerDeltas[pid] || 0;
        if (isHost) {
          state.scores[pid] = (state.scores[pid] || 0) + gain;
          if (api && typeof api.setScore === 'function') {
            api.setScore(pid, state.scores[pid]);
          }
        }
        if (gain > 0) {
          var cx = 10 + i * CARD_STEP_X + CARD_W / 2;
          triggerPopup('+' + gain + 'P', cx, CARD_Y + 8, players[i].color);
        }
      }
      if (isHost) {
        broadcastState(true);
      }
    }

    function broadcastState(force) {
      if (!isHost || !api || typeof api.broadcastPublic !== 'function') return;
      if (!force && state.syncTimer < SYNC_INTERVAL) return;
      state.syncTimer = 0;

      var payload = {
        round: state.round,
        phase: state.phase,
        phaseTimer: Math.round(state.phaseTimer * 100) / 100,
        allLockedCountdown: state.allLockedCountdown,
        districts: state.districts,
        locked: state.locked,
        scores: state.scores,
        finished: state.finished
      };

      // Only reveal allocations & district verdicts during REVEAL/DONE (keeps Phase 1 secret!)
      if (state.phase === 'REVEAL' || state.phase === 'DONE') {
        payload.allocations = state.allocations;
        payload.districtResults = state.districtResults;
        payload.playerDeltas = state.playerDeltas;
      }

      try {
        api.broadcastPublic(payload);
      } catch (_) {}
    }

    function sendLocalAllocationToHost(lockNow) {
      if (isHost) {
        state.allocations[localPlayerId] = state.localAlloc.slice();
        if (lockNow) {
          state.locked[localPlayerId] = true;
        }
        broadcastState(true);
      } else if (api && typeof api.sendAction === 'function') {
        try {
          api.sendAction({
            type: 'SET_ALLOC',
            round: state.round,
            alloc: state.localAlloc.slice(),
            locked: Boolean(lockNow)
          });
        } catch (_) {}
      }
    }

    function modifyLocalDistrict(districtIdx, deltaMw) {
      if (state.phase !== 'ALLOC' || state.localLocked || state.finished) return;
      if (districtIdx < 0 || districtIdx > 3) return;

      var used = sumArray(state.localAlloc);
      var rem = MAX_POWER - used;

      if (deltaMw > 0) {
        if (rem < STEP_MW) {
          state.poolShake = 0.28;
          playSfx('bad');
          triggerPopup('10 MW DOLU!', LOGICAL_W / 2, POOL_Y + 15, '#FFE600');
          return;
        }
        state.localAlloc[districtIdx] += STEP_MW;
        state.cardPulse[districtIdx] = 1.0;
        playSfx('tap');
        var rPlus = getDistrictRect(districtIdx);
        triggerBurst(rPlus.x + rPlus.w / 2, rPlus.y + 90, state.districts[districtIdx].accent, 7);
        sendLocalAllocationToHost(false);
      } else if (deltaMw < 0) {
        if (state.localAlloc[districtIdx] < STEP_MW) {
          playSfx('tick');
          return;
        }
        state.localAlloc[districtIdx] -= STEP_MW;
        state.cardPulse[districtIdx] = 0.65;
        playSfx('tick');
        sendLocalAllocationToHost(false);
      }
    }

    function resetLocalAllocations() {
      if (state.phase !== 'ALLOC' || state.localLocked || state.finished) return;
      if (sumArray(state.localAlloc) === 0) {
        playSfx('tick');
        return;
      }
      state.localAlloc = [0, 0, 0, 0];
      playSfx('tap');
      sendLocalAllocationToHost(false);
    }

    function lockLocalAllocation() {
      if (state.phase !== 'ALLOC' || state.localLocked || state.finished) return;
      var used = sumArray(state.localAlloc);
      if (used <= 0) {
        state.poolShake = 0.32;
        playSfx('bad');
        triggerPopup('\u00d6NCE G\u00dc\u00c7 DA\u011eIT!', LOGICAL_W / 2, LOCK_BTN.y - 12, '#FF3EA5');
        return;
      }
      state.localLocked = true;
      playSfx('good');
      triggerBurst(LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y + LOCK_BTN.h / 2, '#00FF9D', 14);
      triggerPopup('K\u0130L\u0130TLEND\u0130!', LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y - 10, '#00FF9D');
      sendLocalAllocationToHost(true);
    }

    function triggerRevealPopForDistrict(dIdx) {
      if (!state.districtResults || !state.districtResults[dIdx]) return;
      var res = state.districtResults[dIdx];
      var rect = getDistrictRect(dIdx);
      var cx = rect.x + rect.w / 2;
      var cy = rect.y + 58;

      if (res.overloaded) {
        playSfx('bad');
        triggerShake(6, 0.28);
        triggerBurst(cx, cy, '#FF2A55', 16);
        triggerPopup('\u26a1 KES\u0130NT\u0130!', cx, cy - 6, '#FF2A55');
      } else if (res.entries.length > 0) {
        var localWon = false;
        for (var i = 0; i < res.entries.length; i++) {
          if (res.entries[i].playerId === localPlayerId && res.entries[i].points > 0) {
            localWon = true;
          }
        }
        playSfx(localWon ? 'combo' : 'good');
        triggerBurst(cx, cy, state.districts[dIdx].accent, 12);
        triggerPopup('+' + res.reward + 'P', cx, cy - 6, '#FFE600');
      } else {
        playSfx('tick');
      }
    }

    // Initialize Round 0 immediately so render(ctx) is crisp even before start()
    startRound(0);

    function start() {
      if (state.started) return;
      state.started = true;
      state.finished = false;
      startRound(0);
    }

    function update(dt) {
      var step = Math.min(0.05, Math.max(0, dt || 0));
      state.elapsed += step;
      state.syncTimer += step;

      // Animate visual feedback
      if (state.poolShake > 0) {
        state.poolShake = Math.max(0, state.poolShake - step);
      }
      for (var cp = 0; cp < 4; cp++) {
        if (state.cardPulse[cp] > 0) {
          state.cardPulse[cp] = Math.max(0, state.cardPulse[cp] - step * 3.5);
        }
      }

      // Update local sparks
      for (var si = state.sparks.length - 1; si >= 0; si--) {
        var sp = state.sparks[si];
        sp.x += sp.vx * step;
        sp.y += sp.vy * step;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
        sp.life -= step;
        if (sp.life <= 0) state.sparks.splice(si, 1);
      }

      // Update floaters
      for (var fi = state.floaters.length - 1; fi >= 0; fi--) {
        var fl = state.floaters[fi];
        fl.y -= 28 * step;
        fl.life -= step;
        if (fl.life <= 0) state.floaters.splice(fi, 1);
      }

      if (!state.started || state.finished) return;

      if (state.phase === 'ALLOC') {
        var prevSec = Math.ceil(state.phaseTimer);
        state.phaseTimer = Math.max(0, state.phaseTimer - step);
        var nowSec = Math.ceil(state.phaseTimer);

        if (nowSec !== prevSec) {
          if (api && typeof api.setTimeLeft === 'function') {
            api.setTimeLeft(nowSec);
          }
          if (nowSec <= 3 && nowSec > 0 && state.allLockedCountdown < 0) {
            playSfx('tick');
          }
        }

        if (isHost) {
          // Bots lock progressively; once all human players lock, speed up remaining bots for snappy solo flow!
          var allHumansLocked = checkAllHumansLocked();
          var elapsedInAlloc = PHASE_ALLOC_DURATION - state.phaseTimer;
          var lockedChanged = false;

          for (var i = 0; i < players.length; i++) {
            var p = players[i];
            if (p.isBot && !state.locked[p.id]) {
              if (allHumansLocked) {
                state.botLockAt[p.id] = Math.min(state.botLockAt[p.id], elapsedInAlloc + 0.08 + i * 0.04);
              }
              if (elapsedInAlloc >= state.botLockAt[p.id]) {
                state.allocations[p.id] = sanitizeAlloc(state.botPlan[p.id]);
                state.locked[p.id] = true;
                lockedChanged = true;
                playSfx('tick');
              }
            }
          }

          if (lockedChanged) {
            broadcastState(true);
          }

          if (checkAllPlayersLocked()) {
            if (state.allLockedCountdown < 0) {
              state.allLockedCountdown = ALL_LOCKED_ADVANCE_DELAY;
              broadcastState(true);
            } else {
              state.allLockedCountdown -= step;
              if (state.allLockedCountdown <= 0) {
                resolveRoundOnHost();
                return;
              }
            }
          } else if (state.phaseTimer <= 0) {
            resolveRoundOnHost();
            return;
          }

          broadcastState(false);
        }
      } else if (state.phase === 'REVEAL') {
        state.revealElapsed += step;
        state.phaseTimer = Math.max(0, state.phaseTimer - step);

        if (api && typeof api.setTimeLeft === 'function') {
          api.setTimeLeft(Math.ceil(state.phaseTimer));
        }

        // Staggered district reveal pops: 0.72s, 1.00s, 1.28s, 1.56s
        for (var d = 0; d < 4; d++) {
          if (!state.revealPopped[d] && state.revealElapsed >= 0.72 + d * 0.28) {
            state.revealPopped[d] = true;
            triggerRevealPopForDistrict(d);
          }
        }

        // Apply round scores once all 4 districts have popped (~1.72s)
        if (!state.scoresApplied && state.revealElapsed >= 1.72) {
          applyRoundScores();
        }

        if (isHost && state.phaseTimer <= 0) {
          if (!state.scoresApplied) applyRoundScores();
          if (state.round + 1 < TOTAL_ROUNDS) {
            startRound(state.round + 1);
          } else {
            state.phase = 'DONE';
            state.finished = true;
            playSfx('win');
            broadcastState(true);
            if (api && typeof api.finish === 'function') {
              api.finish();
            }
          }
        }
      }
    }

    // ==================== RENDERING HELPERS ====================

    function drawPixelSkylineBackdrop(ctx) {
      // Deep cyber night Bayer-dithered sky bands inside playfield
      ctx.save();
      ctx.beginPath();
      ctx.rect(FIELD_X + 2, FIELD_Y + 2, FIELD_W - 4, FIELD_H - 4);
      ctx.clip();

      fillTileTexture(ctx, FIELD_X + 2, FIELD_Y + 2, FIELD_W - 4, FIELD_H - 4, 'grid');
      ctx.globalAlpha = 0.86;
      fillDitherBand(ctx, FIELD_X + 2, 76, FIELD_W - 4, 140, '#121024', '#161C38');
      fillDitherBand(ctx, FIELD_X + 2, 216, FIELD_W - 4, 140, '#161C38', '#1B254A');
      fillDitherBand(ctx, FIELD_X + 2, 356, FIELD_W - 4, 152, '#1B254A', '#1E2C54');
      ctx.globalAlpha = 1;

      // Subtle cyber grid lines
      ctx.fillStyle = 'rgba(0, 240, 255, 0.06)';
      for (var gx = FIELD_X + 14; gx < FIELD_X + FIELD_W; gx += 24) {
        ctx.fillRect(Math.round(gx), FIELD_Y + 2, 2, FIELD_H - 4);
      }
      for (var gy = FIELD_Y + 18; gy < FIELD_Y + FIELD_H; gy += 24) {
        ctx.fillRect(FIELD_X + 2, Math.round(gy), FIELD_W - 4, 2);
      }

      // Distant city silhouette along lower playfield
      var baseY = FIELD_Y + FIELD_H - 2;
      for (var i = 0; i < skylineBuildings.length; i++) {
        var sb = skylineBuildings[i];
        var sy = Math.round(baseY - sb.h);
        ctx.fillStyle = '#121024';
        ctx.fillRect(Math.round(sb.x), sy, Math.round(sb.w), Math.round(sb.h));
        // Tiny glowing pixel windows
        ctx.fillStyle = sb.accent;
        ctx.globalAlpha = 0.24;
        for (var wy = sy + 6; wy < baseY - 10; wy += 9) {
          for (var wx = sb.x + 3; wx < sb.x + sb.w - 4; wx += 6) {
            if (((sb.litSeed + wx * 7 + wy * 13) % 5) === 0) {
              ctx.fillRect(Math.round(wx), Math.round(wy), 2, 3);
            }
          }
        }
        ctx.globalAlpha = 1;
      }

      // Animated electric power conduit bus connecting the 4 substations
      var pulse = (state.elapsed * 90) % 120;
      ctx.fillStyle = '#1B2D52';
      ctx.fillRect(178, 110, 4, 342);
      ctx.fillRect(16, 279, 328, 4);

      // Travelling neon energy packets along conduits
      ctx.fillStyle = state.phase === 'REVEAL' ? '#FFE600' : '#00FF9D';
      var py1 = 112 + (pulse * 2.7) % 330;
      ctx.fillRect(178, Math.round(py1), 4, 10);
      var px1 = 20 + (pulse * 2.6) % 312;
      ctx.fillRect(Math.round(px1), 279, 12, 4);

      ctx.restore();
    }

    function drawDistrictPixelArt(ctx, dist, x, y, w, h, overloaded, powerRatio, isWinner) {
      var rx = Math.round(x);
      var ry = Math.round(y);
      var rw = Math.round(w);
      var rh = Math.round(h);
      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();

      // Panel sky with Bayer dither band
      if (!overloaded) {
        fillDitherBand(ctx, rx, ry, rw, rh, '#121024', dist.darkTint);
        ctx.globalAlpha = 0.14 + powerRatio * 0.2 + (isWinner ? 0.14 : 0);
        fillDitherBand(ctx, rx, ry + rh - 16, rw, 16, dist.darkTint, dist.accent);
        ctx.globalAlpha = 1;
      } else {
        fillDitherBand(ctx, rx, ry, rw, rh, '#1E0810', '#2E0C1A');
        // Red blackout hazard flicker
        var flash = Math.sin(state.elapsed * 22) > 0;
        ctx.fillStyle = flash ? 'rgba(255, 42, 85, 0.25)' : 'rgba(255, 42, 85, 0.08)';
        ctx.fillRect(rx, ry, rw, rh);
      }

      var bDark = overloaded ? '#1B0B14' : '#121830';
      var bMid = overloaded ? '#2A121E' : '#1C2A4C';
      var winCol = overloaded ? '#4A1826' : dist.accent;
      var winLit = !overloaded && (powerRatio > 0 || isWinner);

      if (dist.style === 'market') {
        // Neon Market stalls + holo arch
        ctx.fillStyle = bDark;
        ctx.fillRect(rx + 8, ry + 14, 30, 30);
        ctx.fillRect(rx + 46, ry + 8, 56, 36);
        ctx.fillRect(rx + 108, ry + 16, 34, 28);
        ctx.fillStyle = bMid;
        ctx.fillRect(rx + 42, ry + 20, 64, 6);
        // Glowing sign strip
        ctx.fillStyle = overloaded ? '#5A1B2B' : (winLit ? '#FF3EA5' : '#9B2D6D');
        ctx.fillRect(rx + 50, ry + 12, 48, 4);
        ctx.fillStyle = overloaded ? '#4A1826' : '#00F0FF';
        ctx.fillRect(rx + 14, ry + 20, 18, 3);
        ctx.fillRect(rx + 114, ry + 22, 22, 3);
        // Windows
        ctx.fillStyle = winCol;
        for (var mx = 0; mx < 5; mx++) {
          ctx.fillRect(rx + 50 + mx * 10, ry + 29, 6, 4);
        }
      } else if (dist.style === 'harbor') {
        // Cyber Harbor crane + docks + water line
        ctx.fillStyle = bDark;
        ctx.fillRect(rx + 10, ry + 22, 36, 16);
        ctx.fillRect(rx + 96, ry + 16, 42, 22);
        // Crane tower & arm
        ctx.fillStyle = bMid;
        ctx.fillRect(rx + 54, ry + 6, 8, 32);
        ctx.fillRect(rx + 36, ry + 8, 52, 4);
        ctx.fillStyle = winCol;
        ctx.fillRect(rx + 80, ry + 12, 2, 12);
        ctx.fillRect(rx + 76, ry + 24, 10, 6);
        // Neon water reflection at bottom
        ctx.fillStyle = overloaded ? '#3A111D' : '#0A3548';
        ctx.fillRect(rx, ry + 36, rw, 8);
        ctx.fillStyle = winCol;
        ctx.globalAlpha = overloaded ? 0.25 : 0.7;
        ctx.fillRect(rx + 16, ry + 39, 28, 2);
        ctx.fillRect(rx + 64, ry + 40, 36, 2);
        ctx.fillRect(rx + 112, ry + 38, 24, 2);
        ctx.globalAlpha = 1;
      } else if (dist.style === 'tower') {
        // Quantum Spire skyscraper + side wings
        ctx.fillStyle = bDark;
        ctx.fillRect(rx + 16, ry + 22, 28, 22);
        ctx.fillRect(rx + 104, ry + 20, 28, 24);
        ctx.fillStyle = bMid;
        ctx.fillRect(rx + 50, ry + 12, 48, 32);
        ctx.fillRect(rx + 60, ry + 5, 28, 10);
        // Antenna & blinking beacon
        ctx.fillStyle = overloaded ? '#FF2A55' : '#FFE600';
        ctx.fillRect(rx + 73, ry + 1, 2, 5);
        // Core rings
        ctx.fillStyle = winCol;
        ctx.fillRect(rx + 56, ry + 18, 36, 3);
        ctx.fillRect(rx + 56, ry + 26, 36, 3);
        ctx.fillRect(rx + 56, ry + 34, 36, 3);
      } else {
        // Data Center twin monoliths with blinking LEDs
        ctx.fillStyle = bDark;
        ctx.fillRect(rx + 18, ry + 10, 44, 34);
        ctx.fillRect(rx + 84, ry + 10, 44, 34);
        ctx.fillStyle = bMid;
        ctx.fillRect(rx + 62, ry + 22, 22, 22);
        // LED server rows
        var blink = Math.floor(state.elapsed * 5);
        for (var sr = 0; sr < 4; sr++) {
          for (var sc = 0; sc < 4; sc++) {
            var active = !overloaded && (((blink + sr + sc) % 3) !== 0);
            ctx.fillStyle = active ? '#00FF9D' : (overloaded ? '#4A1826' : '#183C38');
            ctx.fillRect(rx + 24 + sc * 9, ry + 15 + sr * 7, 5, 3);
            ctx.fillRect(rx + 90 + sc * 9, ry + 15 + sr * 7, 5, 3);
          }
        }
      }

      // If OVERLOADED: draw jagged crimson-white blackout lightning bolt + blackout banner
      if (overloaded) {
        ctx.fillStyle = '#FF2A55';
        ctx.fillRect(rx, ry, rw, 3);
        ctx.fillRect(rx, ry + rh - 3, rw, 3);
        // Pixel lightning bolt across center
        ctx.fillStyle = '#FF2A55';
        ctx.fillRect(rx + 74, ry + 4, 8, 12);
        ctx.fillRect(rx + 66, ry + 14, 14, 8);
        ctx.fillRect(rx + 72, ry + 20, 8, 14);
        ctx.fillStyle = '#FFFBE6';
        ctx.fillRect(rx + 76, ry + 6, 4, 8);
        ctx.fillRect(rx + 70, ry + 16, 8, 4);
        ctx.fillRect(rx + 74, ry + 22, 4, 10);

        drawBox(ctx, rx + 20, ry + 11, rw - 40, 22, '#240A16', '#FF2A55');
        drawText(ctx, 'KES\u0130NT\u0130! 0P', Math.round(rx + rw / 2), ry + 22, 10, '#FF4D6D', 'center', '#121024');
      } else if (isWinner) {
        // Balanced & active badge
        drawBox(ctx, rx + 24, ry + 11, rw - 48, 22, '#0D2624', '#00FF9D');
        drawText(ctx, 'DENGEL\u0130 \u2713', Math.round(rx + rw / 2), ry + 22, 10, '#00FF9D', 'center', '#121024');
      }

      ctx.restore();
    }

    function drawTopBanner(ctx) {
      var isReveal = state.phase === 'REVEAL';
      var borderCol = isReveal ? '#FFE600' : (state.allLockedCountdown >= 0 ? '#00FF9D' : '#00F0FF');
      drawBox(ctx, BANNER_X, BANNER_Y, BANNER_W, BANNER_H, '#0C1326', borderCol, '#03060E');

      // Left Round Badge
      drawBox(ctx, BANNER_X + 8, BANNER_Y + 8, 76, 30, '#13203E', '#00FF9D');
      drawText(ctx, 'TUR ' + (state.round + 1) + '/' + TOTAL_ROUNDS, BANNER_X + 46, BANNER_Y + 23, 12, '#00FF9D', 'center', '#040812');

      // Center Phase Title
      var phaseLabel = 'G\u00dc\u00c7 DA\u011eITIMI';
      var phaseCol = '#F4F8FF';
      if (state.phase === 'DONE') {
        phaseLabel = '\u015eEBEKE TAMAMLANDI';
        phaseCol = '#FFE600';
      } else if (isReveal) {
        phaseLabel = '\u015eEBEKE Y\u00dcK\u00dc A\u00c7ILIMI';
        phaseCol = '#FFE600';
      } else if (state.allLockedCountdown >= 0) {
        phaseLabel = 'HERKES K\u0130L\u0130TLED\u0130!';
        phaseCol = '#00FF9D';
      }
      drawText(ctx, phaseLabel, 190, BANNER_Y + 23, 12, phaseCol, 'center', '#050814');

      // Right Timer Pill
      var secText = Math.ceil(state.phaseTimer) + 'sn';
      var urgent = !isReveal && state.phaseTimer <= 4 && state.allLockedCountdown < 0;
      var tBorder = urgent ? '#FF2A55' : (isReveal ? '#FFE600' : '#00F0FF');
      drawBox(ctx, BANNER_X + BANNER_W - 60, BANNER_Y + 8, 52, 30, urgent ? '#2B0C18' : '#13203E', tBorder);
      drawText(ctx, secText, BANNER_X + BANNER_W - 34, BANNER_Y + 23, 12, urgent ? '#FF4D6D' : '#F4F8FF', 'center', '#050814');

      // Bottom Timer Progress Bar inside banner
      var barX = BANNER_X + 10;
      var barY = BANNER_Y + 44;
      var barW = BANNER_W - 20;
      var barH = 8;
      ctx.fillStyle = '#070B16';
      ctx.fillRect(barX, barY, barW, barH);
      var maxDur = isReveal ? PHASE_REVEAL_DURATION : PHASE_ALLOC_DURATION;
      var ratio = clamp(state.phaseTimer / maxDur, 0, 1);
      ctx.fillStyle = urgent ? '#FF2A55' : (isReveal ? '#FFE600' : '#00FF9D');
      ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * ratio), barH - 2);
    }

    function drawPowerPoolBar(ctx) {
      var shakeX = state.poolShake > 0 ? Math.round(Math.sin(state.elapsed * 55) * 3) : 0;
      var px = POOL_X + shakeX;
      var used = sumArray(state.localAlloc);
      var rem = MAX_POWER - used;

      var borderCol = state.phase === 'REVEAL'
        ? '#FFE600'
        : (state.localLocked ? '#00FF9D' : (rem === 0 ? '#00FF9D' : '#3A538A'));
      drawBox(ctx, px, POOL_Y, POOL_W, POOL_H, '#0C152B', borderCol);

      if (state.phase === 'REVEAL') {
        drawText(ctx, 'A\u015eIRI Y\u00dcK = 0P  \u2022  1. +\u00d6D\u00dcL  \u2022  2. +12P', px + POOL_W / 2, POOL_Y + 15, 10, '#FFE600', 'center', '#050814');
        return;
      }

      if (state.localLocked) {
        var lockedCnt = 0;
        for (var i = 0; i < players.length; i++) {
          if (state.locked[players[i].id]) lockedCnt++;
        }
        drawText(ctx, 'K\u0130L\u0130TLEND\u0130 (' + lockedCnt + '/' + players.length + ' HAZIR) \u2022 BEKLEN\u0130YOR', px + POOL_W / 2, POOL_Y + 15, 10, '#00FF9D', 'center', '#050814');
        return;
      }

      // Label left
      drawText(ctx, 'KALAN G\u00dc\u00c7:', px + 10, POOL_Y + 15, 10, '#9FB4E0', 'left', '#050814');

      // 5 energy cells (each = 2 MW)
      var cellStartX = px + 92;
      var cellW = 28;
      var cellGap = 5;
      var remCells = Math.round(rem / STEP_MW);
      for (var c = 0; c < 5; c++) {
        var cx = cellStartX + c * (cellW + cellGap);
        var lit = c < remCells;
        ctx.fillStyle = lit ? '#00FF9D' : '#182440';
        ctx.fillRect(cx, POOL_Y + 7, cellW, 16);
        if (lit) {
          ctx.fillStyle = '#B8FFE5';
          ctx.fillRect(cx + 2, POOL_Y + 9, cellW - 4, 3);
        }
        drawText(ctx, '2', cx + cellW / 2, POOL_Y + 15, 9, lit ? '#041912' : '#4E628E', 'center');
      }

      // Remaining MW value right
      var remCol = rem === 0 ? '#00FF9D' : '#FFE600';
      drawText(ctx, rem + ' MW', px + POOL_W - 10, POOL_Y + 15, 11, remCol, 'right', '#050814');
    }

    function drawDistrictCard(ctx, idx) {
      var dist = state.districts[idx];
      if (!dist) return;
      var r = getDistrictRect(idx);
      var myAmt = state.localAlloc[idx] || 0;
      var isReveal = state.phase === 'REVEAL' || state.phase === 'DONE';
      var res = (isReveal && state.districtResults) ? state.districtResults[idx] : null;
      var popped = isReveal && state.revealPopped[idx];

      // Smooth animated load fill during first 0.72s of reveal
      var animProgress = isReveal ? clamp(state.revealElapsed / 0.72, 0, 1) : 1;
      var isOverloaded = Boolean(res && popped && res.overloaded);
      var isBalancedWin = Boolean(res && popped && !res.overloaded && res.entries.length > 0);

      var cardBorder = dist.accent;
      var cardFill = '#0F1830';
      if (isOverloaded) {
        cardBorder = (Math.floor(state.elapsed * 10) % 2 === 0) ? '#FF2A55' : '#FF8A9E';
        cardFill = '#220B14';
      } else if (isBalancedWin) {
        cardBorder = '#00FF9D';
        cardFill = '#0E2128';
      } else if (!isReveal && myAmt > 0) {
        cardBorder = '#00FF9D';
        cardFill = '#11203A';
      } else if (state.cardPulse[idx] > 0) {
        cardBorder = '#FFFFFF';
      }

      drawBox(ctx, r.x, r.y, r.w, r.h, cardFill, cardBorder, '#040812');

      // 1. Header Strip (dy: 4..26)
      ctx.fillStyle = isOverloaded ? '#3B0E1D' : '#162445';
      ctx.fillRect(r.x + 3, r.y + 3, r.w - 6, 22);
      // Accent dot
      ctx.fillStyle = isOverloaded ? '#FF2A55' : dist.accent;
      ctx.fillRect(r.x + 8, r.y + 10, 6, 8);
      drawText(ctx, dist.name, r.x + 18, r.y + 14, 10, '#F4F8FF', 'left', '#050814');

      // History tag (top-right during ALLOC if round > 0)
      if (!isReveal && state.round > 0) {
        var hCol = dist.lastOverloaded ? '#FF4D6D' : '#7C93C4';
        var hTxt = dist.lastOverloaded ? '\u26a1!' : (dist.lastLoad + '');
        drawText(ctx, hTxt, r.x + r.w - 7, r.y + 14, 9, hCol, 'right', '#050814');
      }

      // 2. Pixel Cyber City Art (dy: 27..71)
      drawDistrictPixelArt(
        ctx,
        dist,
        r.x + 4,
        r.y + 27,
        r.w - 8,
        44,
        isOverloaded,
        myAmt / MAX_POWER,
        isBalancedWin
      );

      // 3. Capacity & Reward Info Line (dy: 73..91)
      var capText = 'MAX ' + dist.capacity + ' MW';
      var capCol = '#B7C8EE';
      if (isReveal && res) {
        var shownLoad = Math.round(res.totalLoad * animProgress);
        capText = shownLoad + '/' + dist.capacity + ' MW';
        capCol = (shownLoad > dist.capacity) ? '#FF4D6D' : '#00FF9D';
      }
      drawText(ctx, capText, r.x + 8, r.y + 82, 10, capCol, 'left', '#050814');
      drawText(ctx, '+' + dist.reward + 'P', r.x + r.w - 8, r.y + 82, 11, '#FFE600', 'right', '#050814');

      // 4. Load / Capacity Meter Bar (dy: 93..107)
      var barX = r.x + 8;
      var barY = r.y + 93;
      var barW = r.w - 16;
      var barH = 14;
      ctx.fillStyle = '#070C18';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = '#25355C';
      ctx.fillRect(barX, barY, barW, 1);
      ctx.fillRect(barX, barY + barH - 1, barW, 1);

      // Bar scale: capacity sits at 76% of bar width so overflow visibly spikes past the threshold!
      var scaleMax = dist.capacity / 0.76;
      var capTickX = barX + Math.round((dist.capacity / scaleMax) * (barW - 2));

      if (!isReveal) {
        // Show player's own allocation relative to capacity
        if (myAmt > 0) {
          var fillW = Math.min(barW - 2, Math.round((myAmt / scaleMax) * (barW - 2)));
          ctx.fillStyle = dist.accent;
          ctx.fillRect(barX + 1, barY + 2, fillW, barH - 4);
        }
        // Subtle ghost marker for previous round's total load
        if (state.round > 0 && dist.lastLoad > 0) {
          var prevX = barX + Math.min(barW - 3, Math.round((dist.lastLoad / scaleMax) * (barW - 2)));
          ctx.fillStyle = dist.lastOverloaded ? '#FF2A55' : 'rgba(255, 230, 0, 0.55)';
          ctx.fillRect(prevX, barY + 1, 2, barH - 2);
        }
      } else if (res) {
        // Stacked colored player segments animating smoothly up to totalLoad
        var cursorX = barX + 1;
        var innerW = barW - 2;
        for (var ei = 0; ei < res.entries.length; ei++) {
          var ent = res.entries[ei];
          var segW = Math.round(((ent.amount * animProgress) / scaleMax) * innerW);
          if (segW > 0) {
            var drawW = Math.min(segW, barX + barW - 1 - cursorX);
            if (drawW > 0) {
              ctx.fillStyle = (popped && res.overloaded) ? '#FF2A55' : ent.color;
              ctx.fillRect(cursorX, barY + 2, drawW, barH - 4);
              cursorX += drawW;
            }
          }
        }
      }

      // Bright capacity limit threshold line
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(capTickX, barY, 2, barH);

      // 5. Bottom Interactive Controls OR Reveal Breakdown (dy: 112..156)
      if (!isReveal) {
        var minusR = getMinusRect(idx);
        var plusR = getPlusRect(idx);
        var canMinus = !state.localLocked && myAmt >= STEP_MW;
        var canPlus = !state.localLocked && (MAX_POWER - sumArray(state.localAlloc)) >= STEP_MW;

        var mPressed = state.pressedId === ('minus-' + idx);
        var pPressed = state.pressedId === ('plus-' + idx);

        // -2 Button (46x44)
        drawBox(
          ctx,
          minusR.x,
          minusR.y + (mPressed ? 2 : 0),
          minusR.w,
          minusR.h - (mPressed ? 2 : 0),
          canMinus ? '#2A1838' : '#12182B',
          canMinus ? '#FF3EA5' : '#273352'
        );
        drawText(ctx, '-2', minusR.x + minusR.w / 2, minusR.y + minusR.h / 2, 13, canMinus ? '#FF6EC7' : '#4A597D', 'center', '#050814');

        // Center Allocation Readout
        drawBox(
          ctx,
          r.x + 55,
          r.y + 114,
          51,
          40,
          myAmt > 0 ? '#0D262B' : '#0B1120',
          myAmt > 0 ? '#00FF9D' : '#223050'
        );
        drawText(ctx, myAmt + '', r.x + 80, r.y + 129, 15, myAmt > 0 ? '#00FF9D' : '#6578A3', 'center', '#050814');
        drawText(ctx, 'MW', r.x + 80, r.y + 144, 8, myAmt > 0 ? '#9BFFDA' : '#4A597D', 'center');

        // +2 Button (46x44)
        drawBox(
          ctx,
          plusR.x,
          plusR.y + (pPressed ? 2 : 0),
          plusR.w,
          plusR.h - (pPressed ? 2 : 0),
          canPlus ? '#0D2F27' : '#12182B',
          canPlus ? '#00FF9D' : '#273352'
        );
        drawText(ctx, '+2', plusR.x + plusR.w / 2, plusR.y + plusR.h / 2, 13, canPlus ? '#00FF9D' : '#4A597D', 'center', '#050814');
      } else if (res) {
        // Reveal Breakdown Strip: up to 4 compact investor chips in 2x2 sub-grid
        if (res.entries.length === 0) {
          drawBox(ctx, r.x + 8, r.y + 115, r.w - 16, 38, '#0B1224', '#26365E');
          drawText(ctx, 'YATIRIM YOK', r.x + r.w / 2, r.y + 134, 10, '#6B7EA8', 'center');
        } else {
          for (var k = 0; k < Math.min(4, res.entries.length); k++) {
            var item = res.entries[k];
            var subCol = k % 2;
            var subRow = Math.floor(k / 2);
            var chipW = 71;
            var chipH = 20;
            var chipX = r.x + 7 + subCol * 75;
            var chipY = r.y + 112 + subRow * 23;

            var chipBorder = (popped && res.overloaded)
              ? '#FF2A55'
              : (popped && item.rank === 1 ? '#FFE600' : (popped && item.rank === 2 ? '#00F0FF' : item.color));
            var chipBg = (popped && res.overloaded)
              ? '#290B15'
              : (popped && item.rank === 1 ? '#29220D' : '#101B36');

            drawBox(ctx, chipX, chipY, chipW, chipH, chipBg, chipBorder);
            // Tiny player color square
            ctx.fillStyle = item.color;
            ctx.fillRect(chipX + 4, chipY + 5, 6, 10);

            var labelStr = item.amount + 'M';
            if (popped) {
              if (res.overloaded) {
                labelStr = item.amount + 'M 0P';
              } else if (item.points > 0) {
                labelStr = item.amount + ' +' + item.points;
              }
            }
            var txtCol = (popped && res.overloaded)
              ? '#FF6B85'
              : (popped && item.rank === 1 ? '#FFE600' : (popped && item.rank === 2 ? '#00F0FF' : '#E8F0FF'));
            drawText(ctx, labelStr, chipX + 13, chipY + 10, 8, txtCol, 'left');
          }
        }
      }
    }

    function drawActionButtons(ctx) {
      var isReveal = state.phase === 'REVEAL' || state.phase === 'DONE';
      var used = sumArray(state.localAlloc);
      var rem = MAX_POWER - used;

      if (isReveal) {
        // Show full-width Reveal Status Strip in y:452..502
        var localGain = state.playerDeltas[localPlayerId] || 0;
        var stripBorder = state.scoresApplied ? (localGain > 0 ? '#00FF9D' : '#FF3EA5') : '#FFE600';
        drawBox(ctx, 16, 452, 328, 50, '#0D172E', stripBorder, '#040812');
        var msg = 'Y\u00dcKLER HESAPLANIYOR...';
        var msgCol = '#FFE600';
        if (state.scoresApplied) {
          if (localGain > 0) {
            msg = 'BU TUR KAZANCIN: +' + localGain + ' PUAN!';
            msgCol = '#00FF9D';
          } else {
            msg = 'BU TUR PUAN YOK \u2022 SONRAK\u0130 TUR!';
            msgCol = '#FF6B85';
          }
        }
        drawText(ctx, msg, LOGICAL_W / 2, 477, 12, msgCol, 'center', '#050814');
        return;
      }

      // Reset Button (78x50)
      var canReset = !state.localLocked && used > 0;
      var resetPressed = state.pressedId === 'reset';
      drawBox(
        ctx,
        RESET_BTN.x,
        RESET_BTN.y + (resetPressed ? 2 : 0),
        RESET_BTN.w,
        RESET_BTN.h - (resetPressed ? 2 : 0),
        canReset ? '#241530' : '#121829',
        canReset ? '#FF3EA5' : '#2A3656',
        '#040812'
      );
      drawText(ctx, 'SIFIRLA', RESET_BTN.x + RESET_BTN.w / 2, RESET_BTN.y + RESET_BTN.h / 2, 10, canReset ? '#FF7BC4' : '#53648B', 'center', '#050814');

      // Lock Button (244x50)
      var lockPressed = state.pressedId === 'lock';
      var lockBg = '#121B30';
      var lockBorder = '#364A75';
      var lockTxt = 'G\u00dc\u00c7 DA\u011eIT (10 MW)';
      var lockTxtCol = '#7E93BE';

      if (state.localLocked) {
        lockBg = '#0D2B24';
        lockBorder = '#00FF9D';
        lockTxt = '\u015eEBEKE K\u0130L\u0130TLEND\u0130 \u2713';
        lockTxtCol = '#00FF9D';
      } else if (used === MAX_POWER) {
        var pulseReady = Math.sin(state.elapsed * 7) > 0;
        lockBg = pulseReady ? '#0C3E2D' : '#0A3124';
        lockBorder = '#00FF9D';
        lockTxt = '\u015eEBEKEY\u0130 K\u0130L\u0130TLE \u2713';
        lockTxtCol = '#00FF9D';
      } else if (used > 0) {
        lockBg = '#14293F';
        lockBorder = '#00F0FF';
        lockTxt = 'K\u0130L\u0130TLE (' + rem + ' MW BO\u015e)';
        lockTxtCol = '#00F0FF';
      }

      drawBox(
        ctx,
        LOCK_BTN.x,
        LOCK_BTN.y + (lockPressed ? 2 : 0),
        LOCK_BTN.w,
        LOCK_BTN.h - (lockPressed ? 2 : 0),
        lockBg,
        lockBorder,
        '#040812'
      );
      drawText(ctx, lockTxt, LOCK_BTN.x + LOCK_BTN.w / 2, LOCK_BTN.y + LOCK_BTN.h / 2, 12, lockTxtCol, 'center', '#050814');
    }

    function drawPlayerCards(ctx) {
      // Compute live ranks for medals
      var sortedScores = players.map(function (p) {
        return { id: p.id, score: state.scores[p.id] || 0 };
      }).sort(function (a, b) { return b.score - a.score; });

      var rankMap = {};
      for (var r = 0; r < sortedScores.length; r++) {
        if (r > 0 && sortedScores[r].score === sortedScores[r - 1].score) {
          rankMap[sortedScores[r].id] = rankMap[sortedScores[r - 1].id];
        } else {
          rankMap[sortedScores[r].id] = r + 1;
        }
      }

      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var cx = 10 + i * CARD_STEP_X;
        var isLocal = p.id === localPlayerId;
        var isLocked = Boolean(state.locked[p.id]);
        var rank = rankMap[p.id] || (i + 1);
        var score = state.scores[p.id] || 0;
        var delta = state.playerDeltas[p.id] || 0;

        var borderCol = isLocal ? '#00FF9D' : (rank === 1 && score > 0 ? '#FFE600' : p.color);
        var bgCol = isLocal ? '#112236' : '#0D1426';
        drawBox(ctx, cx, CARD_Y, CARD_W, CARD_H, bgCol, borderCol, '#040812');

        // Top rank & badge (y: 526, >= 12px from 514)
        var rankCol = rank === 1 ? '#FFE600' : (rank === 2 ? '#00F0FF' : '#94A8D0');
        drawText(ctx, '#' + rank, cx + 16, CARD_Y + 13, 10, rankCol, 'center', '#050814');
        if (isLocal) {
          drawText(ctx, 'SEN', cx + CARD_W - 18, CARD_Y + 13, 9, '#00FF9D', 'center', '#050814');
        } else if (p.isBot) {
          drawText(ctx, 'BOT', cx + CARD_W - 18, CARD_Y + 13, 9, '#7B8FB8', 'center');
        }

        // Avatar (top-left x, y; size 32 centered at cx + 41, CARD_Y + 40)
        var avSize = 32;
        var avX = cx + Math.floor((CARD_W - avSize) / 2);
        var avY = CARD_Y + 23;
        ctx.fillStyle = '#070B16';
        ctx.fillRect(avX - 2, avY - 2, avSize + 4, avSize + 4);
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, avSize);
        } else {
          ctx.fillStyle = p.color;
          ctx.fillRect(avX, avY, avSize, avSize);
        }

        // Player Name truncated to 7 chars
        drawText(ctx, p.name.slice(0, 7), cx + CARD_W / 2, CARD_Y + 67, 10, '#F4F8FF', 'center', '#050814');

        // Live Score
        drawText(ctx, score + ' P', cx + CARD_W / 2, CARD_Y + 84, 13, '#FFE600', 'center', '#050814');

        // Status / Round Delta (y: 613, >= 13px from 626)
        var subText = '';
        var subCol = '#7C93C4';
        if (state.phase === 'ALLOC') {
          if (isLocked) {
            subText = '\u2713 HAZIR';
            subCol = '#00FF9D';
          } else {
            subText = '\u26a1 SE\u00c7\u0130YOR';
            subCol = '#8FA4CF';
          }
        } else if (state.scoresApplied) {
          if (delta > 0) {
            subText = '+' + delta + 'P';
            subCol = '#00FF9D';
          } else {
            subText = '0P';
            subCol = '#FF5D7A';
          }
        } else {
          subText = 'Y\u00dcKLEN\u0130YOR';
          subCol = '#FFE600';
        }
        drawText(ctx, subText, cx + CARD_W / 2, CARD_Y + 99, 9, subCol, 'center', '#050814');
      }
    }

    function drawSparksAndFloaters(ctx) {
      for (var i = 0; i < state.sparks.length; i++) {
        var sp = state.sparks[i];
        ctx.save();
        ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }
      for (var f = 0; f < state.floaters.length; f++) {
        var fl = state.floaters[f];
        ctx.save();
        ctx.globalAlpha = clamp(fl.life / fl.maxLife, 0, 1);
        drawText(ctx, fl.text, clamp(fl.x, 48, 312), clamp(fl.y, 24, 616), 11, fl.color, 'center', '#040812');
        ctx.restore();
      }
    }

    function render(ctx) {
      if (!ctx) return;
      setCrisp(ctx);

      // Clean outer backdrop
      ctx.fillStyle = '#121024';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // 1. Top Status/Phase Banner (y: 10..68)
      drawTopBanner(ctx);

      // 2. Main Interactive Playfield Frame (y: 74..508)
      drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, '#12142A', '#2B3F6E', '#121024');
      drawPixelSkylineBackdrop(ctx);

      // 2a. Power Pool Status Header (y: 80..110)
      drawPowerPoolBar(ctx);

      // 2b. 4 Cyber District Cards (y: 116..446)
      for (var d = 0; d < 4; d++) {
        drawDistrictCard(ctx, d);
      }

      // 2c. Reset & Lock Action Buttons (y: 452..502)
      drawActionButtons(ctx);

      // 3. Bottom 4-Player Live Scoreboard Cards (y: 514..626)
      drawPlayerCards(ctx);

      // 4. Particles & Floating Feedback
      drawSparksAndFloaters(ctx);
    }

    // ==================== INPUT & NETWORK HANDLERS ====================

    function onPointerDown(x, y, playerId) {
      if (playerId && playerId !== localPlayerId) return;
      if (!state.started || state.finished) return;
      if (state.phase !== 'ALLOC' || state.localLocked) return;

      // Check Reset & Lock Buttons first
      if (hitRect(x, y, RESET_BTN)) {
        state.pressedId = 'reset';
        resetLocalAllocations();
        return;
      }
      if (hitRect(x, y, LOCK_BTN)) {
        state.pressedId = 'lock';
        lockLocalAllocation();
        return;
      }

      // Check 4 District Cards (-2 button, +2 button, or direct card tap -> +2)
      for (var d = 0; d < 4; d++) {
        var r = getDistrictRect(d);
        if (!hitRect(x, y, r)) continue;

        if (hitRect(x, y, getMinusRect(d))) {
          state.pressedId = 'minus-' + d;
          modifyLocalDistrict(d, -STEP_MW);
          return;
        }
        if (hitRect(x, y, getPlusRect(d))) {
          state.pressedId = 'plus-' + d;
          modifyLocalDistrict(d, STEP_MW);
          return;
        }
        // Direct tap anywhere else on the district card adds +2 MW
        state.pressedId = 'card-' + d;
        modifyLocalDistrict(d, STEP_MW);
        return;
      }
    }

    function onPointerMove() {
      // No drag state required; discrete crisp taps
    }

    function onPointerUp() {
      state.pressedId = null;
    }

    function onKeyDown(key) {
      if (!state.started || state.finished || state.phase !== 'ALLOC' || state.localLocked) return;
      var k = String(key || '').toLowerCase();
      if (k === '1') modifyLocalDistrict(0, STEP_MW);
      else if (k === '2') modifyLocalDistrict(1, STEP_MW);
      else if (k === '3') modifyLocalDistrict(2, STEP_MW);
      else if (k === '4') modifyLocalDistrict(3, STEP_MW);
      else if (k === 'q') modifyLocalDistrict(0, -STEP_MW);
      else if (k === 'w') modifyLocalDistrict(1, -STEP_MW);
      else if (k === 'e') modifyLocalDistrict(2, -STEP_MW);
      else if (k === 'r') modifyLocalDistrict(3, -STEP_MW);
      else if (k === '0' || k === 'backspace') resetLocalAllocations();
      else if (k === 'enter' || k === ' ') lockLocalAllocation();
    }

    function onKeyUp() {
      // No continuous key hold needed
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || state.finished) return;
      if (state.phase !== 'ALLOC') return;
      if (typeof action.round === 'number' && action.round !== state.round) return;

      if (action.type === 'SET_ALLOC' && state.allocations[playerId]) {
        if (state.locked[playerId]) return;
        state.allocations[playerId] = sanitizeAlloc(action.alloc);
        if (action.locked && sumArray(state.allocations[playerId]) > 0) {
          state.locked[playerId] = true;
          playSfx('tick');
          broadcastState(true);
        }
      }
    }

    function onPrivateData(payload) {
      if (!payload || isHost) return;
      if (payload.type === 'YOUR_ALLOC' && payload.round === state.round && Array.isArray(payload.alloc)) {
        state.localAlloc = sanitizeAlloc(payload.alloc);
        state.localLocked = Boolean(payload.locked);
      }
    }

    function onPublicData(payload) {
      if (!payload || isHost) return;

      var roundChanged = (typeof payload.round === 'number' && payload.round !== state.round);
      var phaseChanged = (payload.phase && payload.phase !== state.phase);

      if (roundChanged) {
        state.round = payload.round;
        state.localAlloc = [0, 0, 0, 0];
        state.localLocked = false;
        state.revealElapsed = 0;
        state.revealPopped = [false, false, false, false];
        state.scoresApplied = false;
        if (api && typeof api.setTurnInfo === 'function') {
          api.setTurnInfo(state.round + 1, TOTAL_ROUNDS);
        }
      }

      if (Array.isArray(payload.districts) && payload.districts.length === 4) {
        state.districts = payload.districts;
      }

      if (payload.locked) {
        state.locked = payload.locked;
        if (payload.locked[localPlayerId]) {
          state.localLocked = true;
        }
      }

      if (payload.scores) {
        state.scores = payload.scores;
      }

      if (typeof payload.phaseTimer === 'number') {
        state.phaseTimer = payload.phaseTimer;
      }
      if (typeof payload.allLockedCountdown === 'number') {
        state.allLockedCountdown = payload.allLockedCountdown;
      }

      if (phaseChanged) {
        state.phase = payload.phase;
        if (state.phase === 'REVEAL') {
          state.revealElapsed = 0;
          state.revealPopped = [false, false, false, false];
          state.scoresApplied = false;
          playSfx('tick');
        } else if (state.phase === 'DONE') {
          state.finished = true;
          playSfx('win');
        }
      }

      if (payload.allocations) {
        state.allocations = payload.allocations;
      }
      if (payload.districtResults) {
        state.districtResults = payload.districtResults;
      }
      if (payload.playerDeltas) {
        state.playerDeltas = payload.playerDeltas;
      }
      if (payload.finished) {
        state.finished = true;
      }
    }

    function destroy() {
      state.sparks.length = 0;
      state.floaters.length = 0;
    }

    return {
      start: start,
      update: update,
      render: render,
      onPointerDown: onPointerDown,
      onPointerMove: onPointerMove,
      onPointerUp: onPointerUp,
      onRemoteAction: onRemoteAction,
      onPrivateData: onPrivateData,
      onPublicData: onPublicData,
      onKeyDown: onKeyDown,
      onKeyUp: onKeyUp,
      destroy: destroy
    };
  }

  if (typeof window !== 'undefined' && window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: GAME_ID,
      number: GAME_NUMBER,
      title: GAME_TITLE,
      genre: GAME_GENRE,
      category: GAME_CATEGORY,
      duration: GAME_DURATION,
      turnBased: true,
      totalRounds: TOTAL_ROUNDS,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
