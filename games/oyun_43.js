/* Lemon Interactive - Social Box
 * Mini-Game #43: Ses Mikseri (DJ Kabini - Ritmik Parti & Ses Mikseri)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'ses-mikseri';
  var GAME_NUMBER = '43';
  var GAME_TITLE = 'Ses Mikseri';
  var GAME_GENRE = 'Parti';
  var GAME_CATEGORY = 'Parti';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#B366FF';
  var GAME_RULE = '3 dikey fader sürgüsüyle hedef dalga formunu eşleştirip DROP! kilitle!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Layout bounds strictly inside x:[10..350], y:[8..630]
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58; // y: 10..68

  var FIELD_X = 10;
  var FIELD_Y = 74;
  var FIELD_W = 340;
  var FIELD_H = 434; // y: 74..508

  // Oscilloscope inside main playfield
  var SCOPE_X = 16;
  var SCOPE_Y = 80;
  var SCOPE_W = 328;
  var SCOPE_H = 128; // y: 80..208

  var WAVE_X = 22;
  var WAVE_Y = 106;
  var WAVE_W = 316;
  var WAVE_H = 82; // y: 106..188

  // 3 Vertical Touch Neon Fader Channels (generous 104x218 touch targets)
  var CH_Y = 214;
  var CH_H = 218; // y: 214..432
  var CH_W = 104;
  var CH_XS = [16, 128, 240]; // right edge 344
  var TRACK_TOP = 248;
  var TRACK_BOTTOM = 400;
  var TRACK_H = TRACK_BOTTOM - TRACK_TOP; // 152px travel

  // Large DROP! KİLİTLE button (328x62)
  var DROP_X = 16;
  var DROP_Y = 440;
  var DROP_W = 328;
  var DROP_H = 62; // y: 440..502

  // Bottom 4-player live scoreboard cards
  var CARD_Y = 514;
  var CARD_W = 82;
  var CARD_H = 112; // y: 514..626
  var CARD_STEP = 86; // x: 10, 96, 182, 268 (right edge 350)

  // Scoring thresholds & points
  var PERFECT_THRESHOLD = 90;
  var GOOD_THRESHOLD = 75;
  var PERFECT_BASE_PTS = 30;
  var STREAK_STEP_PTS = 5;
  var GOOD_PTS = 15;
  var BAD_PTS = -6;

  // Match formula sensitivity: avg abs error ~0.068 -> 90%, ~0.172 -> 75%
  var ERR_SCALE = 1.45;
  var DROP_DEBOUNCE = 0.18;

  // 3 Frequency bands
  var CHANNELS = [
    {
      idx: 0,
      name: 'BAS',
      freqText: '60Hz',
      color: '#FF3366',
      glow: 'rgba(255, 51, 102, 0.38)',
      dark: '#3D1023',
      cycles: 1,
      weight: 0.50,
      upKey: 'q',
      downKey: 'a'
    },
    {
      idx: 1,
      name: 'SYNTH',
      freqText: '1kHz',
      color: '#00F0FF',
      glow: 'rgba(0, 240, 255, 0.36)',
      dark: '#0A2E3D',
      cycles: 3,
      weight: 0.30,
      upKey: 'w',
      downKey: 's'
    },
    {
      idx: 2,
      name: 'TİZ',
      freqText: '8kHz',
      color: '#FFE600',
      glow: 'rgba(255, 230, 0, 0.36)',
      dark: '#3A320A',
      cycles: 7,
      weight: 0.20,
      upKey: 'e',
      downKey: 'd'
    }
  ];

  var TRACK_NAMES = [
    'NEON BASS',
    'SYNTH RAVE',
    'TURBO DUB',
    'LAZER FUNK',
    'PİKSEL BEAT',
    'HİPER DROP',
    'GECE MİKS',
    'ELEKTRO VİBE',
    'SİBER DİSKO',
    'RİTİM ŞOK',
    'KULÜP 32B',
    'VOLTAJ X',
    'DALGA AKIM',
    'GROOVE 43',
    'BASS PATLA',
    'FİNAL SET'
  ];

  // Bot difficulty parameters matching contract thresholds (hard >=92, normal >=84, easy >=72)
  var BOT_CONFIG = {
    hard: {
      threshold: 92,
      thresholdJitter: 3,
      speedMin: 0.23,
      speedMax: 0.31,
      wander: 0.020,
      dropDelayMin: 0.40,
      dropDelayMax: 0.68,
      thinkMin: 0.55,
      thinkMax: 0.88,
      simultaneous: 1
    },
    normal: {
      threshold: 84,
      thresholdJitter: 6,
      speedMin: 0.20,
      speedMax: 0.28,
      wander: 0.032,
      dropDelayMin: 0.42,
      dropDelayMax: 0.72,
      thinkMin: 0.52,
      thinkMax: 0.86,
      simultaneous: 1
    },
    easy: {
      threshold: 72,
      thresholdJitter: 6,
      speedMin: 0.14,
      speedMax: 0.21,
      wander: 0.055,
      dropDelayMin: 0.50,
      dropDelayMax: 0.85,
      thinkMin: 0.62,
      thinkMax: 1.05,
      simultaneous: 1
    }
  };

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hashSeed(a, b, c) {
    var h = (a >>> 0) ^ Math.imul((b + 1) >>> 0, 2654435761) ^ Math.imul((c + 1) >>> 0, 1597334677);
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function createPrng(seed) {
    var s = (seed >>> 0) || 434343;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Safe wrappers for LemonBox & PixelArt helpers
  function getPA() {
    return (typeof window !== 'undefined' && window.PixelArt) ? window.PixelArt : null;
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
    ctx.fillStyle = col || '#00F0FF';
    for (var i = 0; i < steps; i++) {
      var a = (Math.PI * 2 * i) / steps;
      var pxX = Math.round((rx + Math.cos(a) * rr) / s) * s;
      var pxY = Math.round((ry + Math.sin(a) * rr) / s) * s;
      ctx.fillRect(pxX - half, pxY - half, t, t);
    }
  }

  function pxDitherBand(ctx, x, y, w, h, topCol, botCol) {
    var PA = getPA();
    var rx = Math.round(x);
    var ry = Math.round(y);
    var rw = Math.round(w);
    var rh = Math.round(h);
    if (PA && typeof PA.fillDitherBand === 'function') {
      PA.fillDitherBand(ctx, rx, ry, rw, rh, topCol, botCol);
      return;
    }
    ctx.fillStyle = topCol;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = botCol;
    var s = 2;
    var halfY = ry + Math.round(rh * 0.5);
    for (var py = ry; py < ry + rh; py += s) {
      if (py >= halfY) {
        ctx.fillRect(rx, py, rw, s);
      } else if (py >= ry + Math.round(rh * 0.25)) {
        for (var pxX = rx + ((py / s) % 2) * s; pxX < rx + rw; pxX += s * 2) {
          ctx.fillRect(pxX, py, s, s);
        }
      }
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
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
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 3, ry + 3, rw, rh);
    }
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx, ry, rw, rh);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);
    }
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = 'bold ' + (size || 10) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = outline;
      ctx.strokeText(String(text), Math.round(x), Math.round(y));
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function calcMatchPct(faders, target) {
    var d0 = Math.abs(faders[0] - target[0]);
    var d1 = Math.abs(faders[1] - target[1]);
    var d2 = Math.abs(faders[2] - target[2]);
    var avgErr = (d0 + d1 + d2) / 3;
    return Math.round(clamp(1 - avgErr * ERR_SCALE, 0, 1) * 100);
  }

  function evalWaveSample(vals, phases, u) {
    var tau = Math.PI * 2;
    var y0 = vals[0] * Math.sin(tau * CHANNELS[0].cycles * u + phases[0]) * CHANNELS[0].weight;
    var y1 = vals[1] * Math.sin(tau * CHANNELS[1].cycles * u + phases[1]) * CHANNELS[1].weight;
    var y2 = vals[2] * Math.sin(tau * CHANNELS[2].cycles * u + phases[2]) * CHANNELS[2].weight;
    return y0 + y1 + y2;
  }

  function generateTrack(baseSeed, slotIndex, trackNum, prevFaders) {
    var rng = createPrng(hashSeed(baseSeed || 4343, slotIndex, trackNum));
    var target = [0.5, 0.5, 0.5];
    var bestTarget = [0.5, 0.5, 0.5];
    var bestSpread = -1;

    for (var attempt = 0; attempt < 12; attempt++) {
      var c0 = 0.12 + rng() * 0.80;
      var c1 = 0.12 + rng() * 0.80;
      var c2 = 0.12 + rng() * 0.80;
      if (c0 + c1 + c2 < 0.95) {
        c0 = clamp(c0 + 0.25, 0.15, 0.92);
      }
      if (Math.max(c0, c1, c2) < 0.48) {
        c1 = clamp(c1 + 0.35, 0.48, 0.92);
      }
      var cand = [
        Math.round(c0 * 100) / 100,
        Math.round(c1 * 100) / 100,
        Math.round(c2 * 100) / 100
      ];
      var match = prevFaders ? calcMatchPct(prevFaders, cand) : 45;
      var spread = Math.abs(match - 45);
      if (match >= 22 && match <= 62) {
        target = cand;
        bestSpread = 0;
        break;
      }
      if (bestSpread < 0 || spread < bestSpread) {
        bestSpread = spread;
        bestTarget = cand;
      }
    }
    if (bestSpread > 0) {
      target = bestTarget;
    }

    var phases = [
      (rng() * 0.6) - 0.3,
      (rng() * 1.2) - 0.6,
      (rng() * 1.6) - 0.8
    ];
    var titleIdx = (trackNum + slotIndex * 3) % TRACK_NAMES.length;
    return {
      index: trackNum,
      name: TRACK_NAMES[titleIdx],
      target: target,
      phases: phases
    };
  }

  function createGame(api) {
    var baseSeed = (api && api.seed) ? (api.seed >>> 0) : 43043;
    var duration = (api && api.duration) ? api.duration : GAME_DURATION;
    var players = (api && Array.isArray(api.players)) ? api.players : [];
    var localId = (api && api.localPlayerId) ? api.localPlayerId : (players[0] ? players[0].id : 'local');
    var isHost = api ? !!api.isHost : true;

    var started = false;
    var finished = false;
    var elapsed = 0;
    var timeLeft = duration;
    var beatTime = 0;
    var BPM = 124;
    var beatPeriod = 60 / BPM;

    // Input state for local player
    var activeFader = -1;
    var selectedChannel = 0;
    var heldKeys = {};
    var dropBtnPress = 0;
    var dropCooldown = 0;
    var wasPerfectZone = false;

    // Visual FX state
    var shockwaves = [];
    var sparks = [];
    var scopeFeedback = {
      text: '',
      sub: '',
      color: '#00FF9D',
      timer: 0,
      maxTimer: 0.9,
      isBad: false
    };
    var boothFlash = { color: '#00FF9D', alpha: 0 };

    // Network sync timers
    var clientSyncTimer = 0;
    var hostSyncTimer = 0;

    // Per-player state map
    var pStates = {};
    var pOrder = [];

    function makePlayerState(p, idx) {
      var diff = (p && p.difficulty && BOT_CONFIG[p.difficulty]) ? p.difficulty : 'normal';
      var botCfg = BOT_CONFIG[diff];
      var botRng = createPrng(hashSeed(baseSeed, idx + 17, 99));
      var initFaders = [0.50, 0.50, 0.50];
      var firstTrack = generateTrack(baseSeed, idx, 0, initFaders);

      return {
        id: p.id,
        slot: idx,
        player: p,
        isBot: !!p.isBot,
        diff: diff,
        score: 0,
        streak: 0,
        drops: 0,
        perfects: 0,
        trackIndex: 0,
        track: firstTrack,
        faders: initFaders,
        matchPct: calcMatchPct(initFaders, firstTrack.target),
        lastDelta: 0,
        lastDeltaTimer: 0,
        lastQuality: '',
        cardPulse: 0,
        // Bot internals
        botRng: botRng,
        botCfg: botCfg,
        botSpeeds: [
          lerp(botCfg.speedMin, botCfg.speedMax, botRng()),
          lerp(botCfg.speedMin, botCfg.speedMax, botRng()),
          lerp(botCfg.speedMin, botCfg.speedMax, botRng())
        ],
        botActiveCh: Math.floor(botRng() * 3),
        botThreshold: botCfg.threshold + Math.floor(botRng() * (botCfg.thresholdJitter + 1)),
        botDropWait: -1,
        botThinkPause: lerp(botCfg.thinkMin, botCfg.thinkMax, botRng())
      };
    }

    function initAllPlayers() {
      pStates = {};
      pOrder = [];
      for (var i = 0; i < players.length && i < 4; i++) {
        var p = players[i];
        if (!p) continue;
        var st = makePlayerState(p, i);
        pStates[p.id] = st;
        pOrder.push(p.id);
      }
    }

    function getLocalState() {
      if (pStates[localId]) return pStates[localId];
      if (pOrder.length > 0) return pStates[pOrder[0]];
      return null;
    }

    function spawnSparks(x, y, color, count) {
      var n = count || 8;
      for (var i = 0; i < n; i++) {
        var ang = (Math.PI * 2 * i) / n + Math.random() * 0.5;
        var spd = 35 + Math.random() * 95;
        sparks.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          color: color,
          size: 2 + Math.floor(Math.random() * 3),
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7
        });
      }
    }

    function addShockwave(x, y, color, maxR) {
      shockwaves.push({
        x: x,
        y: y,
        r: 12,
        maxR: maxR || 175,
        color: color,
        life: 0.45,
        maxLife: 0.45
      });
    }

    function advanceTrack(ps) {
      ps.trackIndex += 1;
      ps.track = generateTrack(baseSeed, ps.slot, ps.trackIndex, ps.faders);
      ps.matchPct = calcMatchPct(ps.faders, ps.track.target);
      if (ps.isBot) {
        var cfg = ps.botCfg;
        ps.botThreshold = cfg.threshold + Math.floor(ps.botRng() * (cfg.thresholdJitter + 1));
        ps.botDropWait = -1;
        ps.botThinkPause = lerp(cfg.thinkMin, cfg.thinkMax, ps.botRng());
        ps.botSpeeds = [
          lerp(cfg.speedMin, cfg.speedMax, ps.botRng()),
          lerp(cfg.speedMin, cfg.speedMax, ps.botRng()),
          lerp(cfg.speedMin, cfg.speedMax, ps.botRng())
        ];
        // Pick channel with largest initial delta
        var maxD = -1;
        var bestC = 0;
        for (var c = 0; c < 3; c++) {
          var d = Math.abs(ps.track.target[c] - ps.faders[c]);
          if (d > maxD) {
            maxD = d;
            bestC = c;
          }
        }
        ps.botActiveCh = bestC;
      }
    }

    function applyDropResult(ps, isLocalFeedback, applyScoreToApi) {
      if (!ps) return null;
      var pct = calcMatchPct(ps.faders, ps.track.target);
      var delta = 0;
      var quality = 'bad';
      var title = 'BOZUK DROP!';
      var col = '#FF3366';

      if (pct >= PERFECT_THRESHOLD) {
        delta = PERFECT_BASE_PTS + ps.streak * STREAK_STEP_PTS;
        ps.streak += 1;
        ps.drops += 1;
        ps.perfects += 1;
        quality = 'perfect';
        title = ps.streak > 1 ? ('KUSURSUZ x' + ps.streak + '!') : 'KUSURSUZ!';
        col = '#00FF9D';
      } else if (pct >= GOOD_THRESHOLD) {
        delta = GOOD_PTS;
        ps.streak = 0;
        ps.drops += 1;
        quality = 'good';
        title = 'İYİ DROP!';
        col = '#FFE600';
      } else {
        delta = BAD_PTS;
        ps.streak = 0;
        quality = 'bad';
        title = 'BOZUK DROP!';
        col = '#FF3366';
      }

      ps.score = Math.max(0, ps.score + delta);
      ps.lastDelta = delta;
      ps.lastDeltaTimer = 1.25;
      ps.lastQuality = quality;
      ps.cardPulse = 1.0;

      if (applyScoreToApi && api && typeof api.setScore === 'function') {
        api.setScore(ps.id, ps.score);
      }

      if (isLocalFeedback) {
        var deltaText = (delta >= 0 ? '+' : '') + delta + ' PUAN';
        scopeFeedback.text = title;
        scopeFeedback.sub = '%' + pct + '  ' + deltaText;
        scopeFeedback.color = col;
        scopeFeedback.timer = 0.95;
        scopeFeedback.maxTimer = 0.95;
        scopeFeedback.isBad = (quality === 'bad');

        boothFlash.color = col;
        boothFlash.alpha = quality === 'perfect' ? 0.34 : (quality === 'good' ? 0.22 : 0.28);

        if (quality === 'perfect') {
          if (api && api.sfx) {
            if (ps.streak >= 2 && api.sfx.combo) api.sfx.combo();
            else if (api.sfx.good) api.sfx.good();
          }
          if (api && api.shake) api.shake(ps.streak >= 2 ? 9 : 6);
          if (api && api.burst) {
            api.burst(180, 148, '#00FF9D', 14);
            api.burst(180, 470, '#FFE600', 10);
          }
          if (api && api.popup) {
            api.popup(180, 146, title + ' +' + delta, '#00FF9D');
          }
          addShockwave(180, 148, '#00FF9D', 190);
          addShockwave(180, 470, '#FFE600', 150);
          spawnSparks(180, 468, '#00FF9D', 14);
        } else if (quality === 'good') {
          if (api && api.sfx && api.sfx.good) api.sfx.good();
          if (api && api.shake) api.shake(4);
          if (api && api.burst) api.burst(180, 148, '#FFE600', 10);
          if (api && api.popup) api.popup(180, 146, 'İYİ DROP! +15', '#FFE600');
          addShockwave(180, 148, '#FFE600', 140);
          spawnSparks(180, 468, '#00F0FF', 9);
        } else {
          if (api && api.sfx && api.sfx.bad) api.sfx.bad();
          if (api && api.shake) api.shake(7);
          if (api && api.burst) api.burst(180, 148, '#FF3366', 10);
          if (api && api.popup) api.popup(180, 146, 'BOZUK DROP! -6', '#FF3366');
          addShockwave(180, 148, '#FF3366', 110);
          spawnSparks(180, 468, '#FF3366', 10);
        }
      }

      // Immediately load next track / target wave
      advanceTrack(ps);
      if (isLocalFeedback) {
        wasPerfectZone = ps.matchPct >= PERFECT_THRESHOLD;
      }

      return { delta: delta, pct: pct, quality: quality };
    }

    function broadcastSnapshot() {
      if (!isHost || !api || typeof api.broadcastPublic !== 'function') return;
      var list = [];
      for (var i = 0; i < pOrder.length; i++) {
        var ps = pStates[pOrder[i]];
        if (!ps) continue;
        list.push({
          id: ps.id,
          sc: ps.score,
          st: ps.streak,
          dr: ps.drops,
          ti: ps.trackIndex,
          mp: ps.matchPct,
          ld: ps.lastDeltaTimer > 0 ? ps.lastDelta : 0,
          f: [
            Math.round(ps.faders[0] * 100),
            Math.round(ps.faders[1] * 100),
            Math.round(ps.faders[2] * 100)
          ]
        });
      }
      api.broadcastPublic({
        type: 'mix_sync',
        t: Math.round(timeLeft * 10) / 10,
        p: list
      });
    }

    function triggerLocalDrop() {
      if (!started || finished || dropCooldown > 0) return;
      var local = getLocalState();
      if (!local) return;
      dropCooldown = DROP_DEBOUNCE;
      dropBtnPress = 1.0;

      if (isHost) {
        applyDropResult(local, true, true);
        broadcastSnapshot();
      } else {
        if (api && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'drop',
            track: local.trackIndex,
            faders: [
              Math.round(local.faders[0] * 100) / 100,
              Math.round(local.faders[1] * 100) / 100,
              Math.round(local.faders[2] * 100) / 100
            ]
          });
        }
        // Optimistic local feedback & immediate next track for zero latency
        applyDropResult(local, true, true);
      }
    }

    function yToFaderVal(y) {
      return clamp((TRACK_BOTTOM - y) / TRACK_H, 0, 1);
    }

    function faderValToY(v) {
      return TRACK_BOTTOM - clamp(v, 0, 1) * TRACK_H;
    }

    function setLocalFader(chIdx, val, playTick) {
      var local = getLocalState();
      if (!local || chIdx < 0 || chIdx > 2) return;
      var prevPct = local.matchPct;
      local.faders[chIdx] = clamp(val, 0, 1);
      local.matchPct = calcMatchPct(local.faders, local.track.target);

      var nowPerfect = local.matchPct >= PERFECT_THRESHOLD;
      if (nowPerfect && !wasPerfectZone) {
        if (api && api.sfx && api.sfx.tick) api.sfx.tick();
        spawnSparks(CH_XS[chIdx] + CH_W * 0.5, faderValToY(local.faders[chIdx]), '#00FF9D', 6);
      } else if (playTick && Math.abs(local.matchPct - prevPct) >= 6) {
        if (api && api.sfx && api.sfx.tap) api.sfx.tap();
      }
      wasPerfectZone = nowPerfect;
    }

    function updateBot(ps, dt) {
      if (ps.botThinkPause > 0) {
        ps.botThinkPause -= dt;
        return;
      }

      // If already waiting to press DROP button
      if (ps.botDropWait >= 0) {
        ps.botDropWait -= dt;
        if (ps.botDropWait <= 0) {
          applyDropResult(ps, false, true);
        }
        return;
      }

      var cfg = ps.botCfg;
      var target = ps.track.target;

      if (cfg.simultaneous >= 2) {
        // Hard bot smoothly tunes up to 2 channels concurrently
        var diffs = [
          { c: 0, d: Math.abs(target[0] - ps.faders[0]) },
          { c: 1, d: Math.abs(target[1] - ps.faders[1]) },
          { c: 2, d: Math.abs(target[2] - ps.faders[2]) }
        ];
        diffs.sort(function (a, b) { return b.d - a.d; });
        for (var k = 0; k < 2; k++) {
          var ch = diffs[k].c;
          var delta = target[ch] - ps.faders[ch];
          if (Math.abs(delta) > 0.008) {
            var step = Math.sign(delta) * Math.min(Math.abs(delta), ps.botSpeeds[ch] * dt);
            var jitter = (ps.botRng() - 0.5) * cfg.wander * dt * 4;
            ps.faders[ch] = clamp(ps.faders[ch] + step + jitter, 0, 1);
          }
        }
      } else {
        // Normal / Easy bot tunes one active channel at a time, switching when close
        var active = ps.botActiveCh;
        var diffVal = target[active] - ps.faders[active];
        var tol = ps.diff === 'easy' ? 0.08 : 0.045;
        if (Math.abs(diffVal) <= tol) {
          // Pick the next channel with largest remaining error
          var worstC = active;
          var worstD = -1;
          for (var c = 0; c < 3; c++) {
            var err = Math.abs(target[c] - ps.faders[c]);
            if (err > worstD) {
              worstD = err;
              worstC = c;
            }
          }
          ps.botActiveCh = worstC;
          active = worstC;
          diffVal = target[active] - ps.faders[active];
        }
        if (Math.abs(diffVal) > 0.005) {
          var move = Math.sign(diffVal) * Math.min(Math.abs(diffVal), ps.botSpeeds[active] * dt);
          var noise = (ps.botRng() - 0.5) * cfg.wander * dt * 5;
          ps.faders[active] = clamp(ps.faders[active] + move + noise, 0, 1);
        }
      }

      ps.matchPct = calcMatchPct(ps.faders, target);

      if (ps.matchPct >= ps.botThreshold) {
        ps.botDropWait = lerp(cfg.dropDelayMin, cfg.dropDelayMax, ps.botRng());
      }
    }

    function updateKeyboardFaders(dt) {
      var local = getLocalState();
      if (!local) return;
      var keySpeed = 0.72;
      var moved = false;
      for (var c = 0; c < 3; c++) {
        var ch = CHANNELS[c];
        var dir = 0;
        if (heldKeys[ch.upKey]) dir += 1;
        if (heldKeys[ch.downKey]) dir -= 1;
        if (selectedChannel === c) {
          if (heldKeys['ArrowUp']) dir += 1;
          if (heldKeys['ArrowDown']) dir -= 1;
        }
        if (dir !== 0) {
          setLocalFader(c, local.faders[c] + dir * keySpeed * dt, false);
          moved = true;
        }
      }
      if (moved && !isHost) {
        clientSyncTimer += dt;
      }
    }

    // --- Rendering helpers ---
    var boothBgCache = null;

    function buildBoothBgCache() {
      if (typeof document === 'undefined' || !document.createElement) return null;
      var cv = document.createElement('canvas');
      cv.width = LOGICAL_W;
      cv.height = LOGICAL_H;
      var c = cv.getContext('2d');
      if (!c) return null;
      c.imageSmoothingEnabled = false;
      var PA = getPA();
      if (PA && typeof PA.enforceCrisp === 'function') PA.enforceCrisp(c);

      // Base nightclub dark pixel-dithered backdrop (zero linearGradient)
      c.fillStyle = '#0D0820';
      c.fillRect(0, 0, LOGICAL_W, 180);
      pxDitherBand(c, 0, 180, LOGICAL_W, 110, '#0D0820', '#161033');
      c.fillStyle = '#161033';
      c.fillRect(0, 290, LOGICAL_W, 110);
      pxDitherBand(c, 0, 400, LOGICAL_W, 120, '#161033', '#121024');
      c.fillStyle = '#121024';
      c.fillRect(0, 520, LOGICAL_W, LOGICAL_H - 520);

      // Subtle pre-baked tile grid texture
      if (PA && typeof PA.fillTileTexture === 'function') {
        c.save();
        c.globalAlpha = 0.24;
        PA.fillTileTexture(c, 10, 10, 340, LOGICAL_H - 20, 'grid');
        c.restore();
      }
      return cv;
    }

    function drawBoothBackground(ctx, beatPhase) {
      if (!boothBgCache) {
        boothBgCache = buildBoothBgCache();
      }
      if (boothBgCache) {
        ctx.drawImage(boothBgCache, 0, 0);
      } else {
        ctx.fillStyle = '#0D0820';
        ctx.fillRect(0, 0, LOGICAL_W, 200);
        pxDitherBand(ctx, 0, 200, LOGICAL_W, 96, '#0D0820', '#161033');
        ctx.fillStyle = '#161033';
        ctx.fillRect(0, 296, LOGICAL_W, 120);
        pxDitherBand(ctx, 0, 416, LOGICAL_W, 96, '#161033', '#121024');
        ctx.fillStyle = '#121024';
        ctx.fillRect(0, 512, LOGICAL_W, LOGICAL_H - 512);
      }

      // Subtle beat-pulsing diagonal stage laser beams (snapped to pixel grid)
      var pulse = Math.pow(Math.max(0, 1 - beatPhase), 2.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var sway = Math.round(Math.sin(elapsed * 1.1) * 28);

      ctx.fillStyle = 'rgba(179, 102, 255, ' + (0.045 + pulse * 0.05).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(40, 0);
      ctx.lineTo(130 + sway, LOGICAL_H);
      ctx.lineTo(75 + sway, LOGICAL_H);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 240, 255, ' + (0.04 + pulse * 0.045).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(320, 0);
      ctx.lineTo(230 - sway, LOGICAL_H);
      ctx.lineTo(285 - sway, LOGICAL_H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Subtle pixel grid texture
      ctx.fillStyle = 'rgba(179, 102, 255, 0.05)';
      for (var gy = 16; gy < LOGICAL_H; gy += 24) {
        ctx.fillRect(10, gy, 340, 2);
      }

      // Booth flash overlay on DROP
      if (boothFlash.alpha > 0.005) {
        ctx.save();
        ctx.globalAlpha = boothFlash.alpha;
        ctx.fillStyle = boothFlash.color;
        ctx.fillRect(FIELD_X, FIELD_Y, FIELD_W, FIELD_H);
        ctx.restore();
      }
    }

    function drawTopBanner(ctx, local, beatPulse) {
      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#161130', GAME_ACCENT, '#06040F');

      // Decorative mini vinyl / beat LED on left
      var ledCol = beatPulse > 0.45 ? '#00FF9D' : '#B366FF';
      ctx.fillStyle = '#0B091A';
      ctx.fillRect(18, 19, 10, 10);
      ctx.fillStyle = ledCol;
      ctx.fillRect(20, 21, 6, 6);

      var trackTitle = local ? ('#' + (local.trackIndex + 1) + ' ' + local.track.name) : '#1 NEON BASS';
      drawText(ctx, trackTitle, 34, 24, 10, '#FFFFFF', 'left', '#080614');

      // Second line: Streak or instruction
      if (local && local.streak >= 1) {
        var nextBonus = local.streak * STREAK_STEP_PTS;
        drawText(ctx, 'SERİ x' + local.streak + ' (+' + nextBonus + ' BONUS)', 20, 44, 8, '#FFE600', 'left', '#080614');
      } else {
        drawText(ctx, '3 FADER İLE DALGAYI EŞLEŞTİR!', 20, 44, 8, '#C8B8FF', 'left', '#080614');
      }

      // Right side: Timer + Drop count
      var sec = Math.ceil(Math.max(0, timeLeft));
      var timeColor = sec <= 8 ? ((Math.floor(elapsed * 8) % 2 === 0) ? '#FF3366' : '#FFE600') : '#00F0FF';
      drawText(ctx, sec + 's', 340, 24, 12, timeColor, 'right', '#080614');

      var dropCount = local ? local.drops : 0;
      drawText(ctx, 'DROP: ' + dropCount, 340, 44, 8, '#00FF9D', 'right', '#080614');

      // Bottom time bar inside top banner (y: 58..63)
      var barX = 18;
      var barY = 58;
      var barW = 324;
      var barH = 5;
      var ratio = clamp(timeLeft / Math.max(1, duration), 0, 1);
      ctx.fillStyle = '#0B091A';
      ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = sec <= 8 ? '#FF3366' : '#B366FF';
      ctx.fillRect(barX, barY, Math.round(barW * ratio), barH);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(barX, barY, Math.round(barW * ratio), 2);
    }

    function drawOscilloscope(ctx, local, beatPulse) {
      var matchPct = local ? local.matchPct : 50;
      var target = local ? local.track.target : [0.7, 0.5, 0.4];
      var faders = local ? local.faders : [0.5, 0.5, 0.5];
      var phases = local ? local.track.phases : [0, 0.3, 0.6];

      var borderCol = matchPct >= PERFECT_THRESHOLD ? '#00FF9D' : (matchPct >= GOOD_THRESHOLD ? '#FFE600' : '#B366FF');
      if (scopeFeedback.timer > 0 && scopeFeedback.isBad) {
        borderCol = '#FF3366';
      }
      drawBox(ctx, SCOPE_X, SCOPE_Y, SCOPE_W, SCOPE_H, '#120E28', borderCol, '#05040E');

      // Oscilloscope header row (y = 93, 13px from SCOPE_Y=80)
      // Legend: Target (Gold) + Live (Cyan/Mint)
      ctx.fillStyle = '#FFE666';
      ctx.fillRect(24, 90, 10, 5);
      drawText(ctx, 'HEDEF', 39, 93, 8, '#FFE666', 'left', '#05040E');

      var liveCol = matchPct >= PERFECT_THRESHOLD ? '#00FF9D' : (matchPct >= GOOD_THRESHOLD ? '#00F0FF' : '#FF5E9C');
      ctx.fillStyle = liveCol;
      ctx.fillRect(92, 90, 10, 5);
      drawText(ctx, 'CANLI', 107, 93, 8, liveCol, 'left', '#05040E');

      // Match badge on right
      var pctColor = matchPct >= PERFECT_THRESHOLD ? '#00FF9D' : (matchPct >= GOOD_THRESHOLD ? '#FFE600' : '#FF3366');
      drawText(ctx, 'EŞLEŞME %' + matchPct, 336, 93, 10, pctColor, 'right', '#05040E');

      // CRT Wave screen viewport (WAVE_X..WAVE_X+WAVE_W, WAVE_Y..WAVE_Y+WAVE_H)
      ctx.fillStyle = '#050712';
      ctx.fillRect(WAVE_X, WAVE_Y, WAVE_W, WAVE_H);
      ctx.strokeStyle = '#241F4A';
      ctx.lineWidth = 1;
      ctx.strokeRect(WAVE_X + 0.5, WAVE_Y + 0.5, WAVE_W - 1, WAVE_H - 1);

      // Clip to wave viewport
      ctx.save();
      ctx.beginPath();
      ctx.rect(WAVE_X + 1, WAVE_Y + 1, WAVE_W - 2, WAVE_H - 2);
      ctx.clip();

      // Oscilloscope pixel grid
      ctx.fillStyle = '#121833';
      for (var gx = WAVE_X + 32; gx < WAVE_X + WAVE_W; gx += 32) {
        ctx.fillRect(gx, WAVE_Y, 1, WAVE_H);
      }
      for (var gy = WAVE_Y + 20; gy < WAVE_Y + WAVE_H; gy += 20) {
        ctx.fillRect(WAVE_X, gy, WAVE_W, 1);
      }
      // Center zero line
      var midY = WAVE_Y + WAVE_H * 0.5;
      ctx.fillStyle = '#25305C';
      for (var dx = WAVE_X + 4; dx < WAVE_X + WAVE_W - 4; dx += 8) {
        ctx.fillRect(dx, Math.round(midY), 4, 1);
      }

      // Faint animated beat spectrum bars in background
      var barCount = 16;
      var bw = Math.floor((WAVE_W - 8) / barCount);
      for (var bi = 0; bi < barCount; bi++) {
        var bandIdx = bi < 5 ? 0 : (bi < 11 ? 1 : 2);
        var bLevel = faders[bandIdx] * (0.45 + 0.55 * Math.abs(Math.sin(elapsed * 5 + bi * 0.7)));
        var bh = Math.max(2, Math.round(bLevel * 22 * (0.75 + beatPulse * 0.35)));
        ctx.fillStyle = CHANNELS[bandIdx].glow;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(WAVE_X + 4 + bi * bw, WAVE_Y + WAVE_H - bh, bw - 3, bh);
      }
      ctx.globalAlpha = 1;

      // Sample points for Target and Live waves
      var steps = 80;
      var amp = WAVE_H * 0.41;
      var targetPts = [];
      var livePts = [];

      for (var s = 0; s <= steps; s++) {
        var u = s / steps;
        var px = WAVE_X + 4 + u * (WAVE_W - 8);
        var ty = midY - evalWaveSample(target, phases, u) * amp;
        var ly = midY - evalWaveSample(faders, phases, u) * amp;
        targetPts.push({ x: px, y: ty });
        livePts.push({ x: px, y: ly });
      }

      // Difference ribbon fill between Target & Live
      ctx.beginPath();
      ctx.moveTo(targetPts[0].x, targetPts[0].y);
      for (var i = 1; i <= steps; i++) {
        ctx.lineTo(targetPts[i].x, targetPts[i].y);
      }
      for (var j = steps; j >= 0; j--) {
        ctx.lineTo(livePts[j].x, livePts[j].y);
      }
      ctx.closePath();
      if (matchPct >= PERFECT_THRESHOLD) {
        ctx.fillStyle = 'rgba(0, 255, 157, 0.16)';
      } else if (matchPct >= GOOD_THRESHOLD) {
        ctx.fillStyle = 'rgba(255, 230, 0, 0.13)';
      } else {
        ctx.fillStyle = 'rgba(255, 51, 102, 0.16)';
      }
      ctx.fill();

      // 1) Draw bright Gold Target Waveform (Hedef Dalga Formu)
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Outer gold glow
      ctx.beginPath();
      ctx.moveTo(targetPts[0].x, targetPts[0].y);
      for (var t1 = 1; t1 <= steps; t1++) {
        ctx.lineTo(targetPts[t1].x, targetPts[t1].y);
      }
      ctx.strokeStyle = 'rgba(255, 214, 51, 0.36)';
      ctx.lineWidth = 6.5;
      ctx.stroke();

      // Crisp gold core
      ctx.strokeStyle = '#FFE047';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Bright highlight core
      ctx.strokeStyle = '#FFF9C4';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 2) Draw Live Waveform (Canlı Dalga)
      ctx.beginPath();
      ctx.moveTo(livePts[0].x, livePts[0].y);
      for (var l1 = 1; l1 <= steps; l1++) {
        ctx.lineTo(livePts[l1].x, livePts[l1].y);
      }
      ctx.strokeStyle = matchPct >= PERFECT_THRESHOLD ? 'rgba(0, 255, 157, 0.42)' : 'rgba(0, 240, 255, 0.32)';
      ctx.lineWidth = 5.5;
      ctx.stroke();

      ctx.strokeStyle = liveCol;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      if (matchPct >= PERFECT_THRESHOLD) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }

      // Rhythmic audio playhead scanner bead sweeping across waveform
      var sweepU = (elapsed * 0.55) % 1;
      var sweepIdx = Math.min(steps, Math.floor(sweepU * steps));
      var spT = targetPts[sweepIdx];
      var spL = livePts[sweepIdx];
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(Math.round(spT.x), WAVE_Y, 2, WAVE_H);
      ctx.fillStyle = '#FFF9C4';
      ctx.fillRect(Math.round(spT.x - 2), Math.round(spT.y - 2), 5, 5);
      ctx.fillStyle = liveCol;
      ctx.fillRect(Math.round(spL.x - 2), Math.round(spL.y - 2), 5, 5);

      // Static glitch lines on bad drop feedback
      if (scopeFeedback.timer > 0 && scopeFeedback.isBad) {
        ctx.fillStyle = 'rgba(255, 51, 102, 0.25)';
        for (var gl = 0; gl < 5; gl++) {
          var gY = WAVE_Y + ((Math.floor(elapsed * 90 + gl * 19)) % WAVE_H);
          ctx.fillRect(WAVE_X, gY, WAVE_W, 3);
        }
      }

      // Feedback banner inside oscilloscope after DROP
      if (scopeFeedback.timer > 0) {
        var alpha = clamp(scopeFeedback.timer / 0.35, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(8, 6, 20, 0.84)';
        ctx.fillRect(WAVE_X + 34, WAVE_Y + 14, WAVE_W - 68, 54);
        ctx.strokeStyle = scopeFeedback.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(WAVE_X + 35, WAVE_Y + 15, WAVE_W - 70, 52);
        drawText(ctx, scopeFeedback.text, WAVE_X + WAVE_W * 0.5, WAVE_Y + 32, 12, scopeFeedback.color, 'center', '#05040E');
        drawText(ctx, scopeFeedback.sub, WAVE_X + WAVE_W * 0.5, WAVE_Y + 52, 9, '#FFFFFF', 'center', '#05040E');
        ctx.restore();
      } else if (matchPct >= PERFECT_THRESHOLD) {
        // Subtle sweet-spot ready cue at bottom of scope
        var glowA = 0.65 + 0.35 * Math.sin(elapsed * 12);
        ctx.save();
        ctx.globalAlpha = glowA;
        ctx.fillStyle = 'rgba(0, 255, 157, 0.18)';
        ctx.fillRect(WAVE_X + 68, WAVE_Y + WAVE_H - 18, WAVE_W - 136, 15);
        drawText(ctx, '★ KUSURSUZ HİZADA! DROP! ★', WAVE_X + WAVE_W * 0.5, WAVE_Y + WAVE_H - 10, 8, '#00FF9D', 'center', '#05040E');
        ctx.restore();
      }

      ctx.restore();

      // Match meter bar below wave viewport (y: 193..202)
      var mbX = WAVE_X;
      var mbY = 193;
      var mbW = WAVE_W;
      var mbH = 9;
      ctx.fillStyle = '#0A0D1E';
      ctx.fillRect(mbX, mbY, mbW, mbH);
      var fillW = Math.round(mbW * (matchPct / 100));
      ctx.fillStyle = pctColor;
      ctx.fillRect(mbX, mbY, fillW, mbH);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.fillRect(mbX, mbY, fillW, 3);

      // 75% (Good) and 90% (Perfect) threshold ticks
      var tick75 = mbX + Math.round(mbW * 0.75);
      var tick90 = mbX + Math.round(mbW * 0.90);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(tick75 - 1, mbY - 2, 2, mbH + 4);
      ctx.fillStyle = '#00FF9D';
      ctx.fillRect(tick90 - 1, mbY - 2, 2, mbH + 4);
    }

    function drawFaderChannel(ctx, chIdx, val, isActive, isSelected, beatPulse) {
      var ch = CHANNELS[chIdx];
      var x = CH_XS[chIdx];
      var y = CH_Y;
      var w = CH_W;
      var h = CH_H;

      var borderCol = isActive ? '#FFFFFF' : (isSelected ? ch.color : '#2D2558');
      drawBox(ctx, x, y, w, h, '#14102B', borderCol, '#06040F');

      // Top colored accent strip inside channel
      ctx.fillStyle = isActive ? ch.color : ch.dark;
      ctx.fillRect(x + 3, y + 3, w - 6, 4);

      // Channel Name (y = 229, 15px below CH_Y=214)
      drawText(ctx, ch.name, x + w * 0.5, y + 16, 10, ch.color, 'center', '#070512');

      // Left side: 10-segment vertical pixel VU meter
      var vuX = x + 10;
      var vuSegs = 10;
      var vuTop = TRACK_TOP;
      var vuSegH = 11;
      var vuGap = 4;
      var litCount = Math.round(clamp(val + beatPulse * 0.08 * val, 0, 1) * vuSegs);
      for (var s = 0; s < vuSegs; s++) {
        var segIdxFromBottom = vuSegs - 1 - s;
        var sy = vuTop + s * (vuSegH + vuGap);
        var isLit = segIdxFromBottom < litCount;
        if (isLit) {
          ctx.fillStyle = segIdxFromBottom >= 7 ? ch.color : (segIdxFromBottom >= 4 ? '#FFE600' : '#00FF9D');
        } else {
          ctx.fillStyle = '#1E1A3A';
        }
        ctx.fillRect(vuX, sy, 10, vuSegH);
        if (isLit) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(vuX, sy, 10, 2);
        }
      }

      // Center vertical fader track
      var trackCx = x + 56;
      var railW = 12;
      var railX = trackCx - railW * 0.5;
      var railTop = TRACK_TOP - 4;
      var railH = TRACK_H + 8;

      // Scale tick marks alongside track
      ctx.fillStyle = '#3A3268';
      for (var tk = 0; tk <= 8; tk++) {
        var tky = Math.round(TRACK_TOP + (tk / 8) * TRACK_H);
        var tw = (tk % 4 === 0) ? 7 : 4;
        ctx.fillRect(railX - tw - 3, tky, tw, 2);
        ctx.fillRect(railX + railW + 3, tky, tw, 2);
      }

      // Recessed track slot
      ctx.fillStyle = '#070614';
      ctx.fillRect(railX, railTop, railW, railH);
      ctx.strokeStyle = '#29234D';
      ctx.lineWidth = 1;
      ctx.strokeRect(railX + 0.5, railTop + 0.5, railW - 1, railH - 1);

      // Neon power fill from bottom up to thumb
      var thumbY = faderValToY(val);
      var fillTop = Math.round(thumbY);
      var fillH = Math.max(0, (TRACK_BOTTOM + 3) - fillTop);
      if (fillH > 0) {
        ctx.fillStyle = ch.color;
        ctx.fillRect(railX + 2, fillTop, railW - 4, fillH);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(railX + 3, fillTop, 2, fillH);
      }

      // Right mini frequency wave preview icon (shows 1x / 3x / 7x shape)
      var iconX = x + 84;
      var iconTop = TRACK_TOP + 6;
      var iconH = TRACK_H - 12;
      ctx.save();
      ctx.beginPath();
      var miniSteps = 28;
      var miniAmp = 4 + val * 8;
      for (var ms = 0; ms <= miniSteps; ms++) {
        var mu = ms / miniSteps;
        var my = iconTop + mu * iconH;
        var mx = iconX + 6 + Math.sin(Math.PI * 2 * ch.cycles * mu) * miniAmp;
        if (ms === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      }
      ctx.strokeStyle = ch.color;
      ctx.globalAlpha = 0.45 + val * 0.5;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Tactile 32-bit DJ Fader Cap (Thumb)
      var capW = 54;
      var capH = 26;
      var capX = Math.round(trackCx - capW * 0.5);
      var capY = Math.round(thumbY - capH * 0.5);

      // Active grab aura
      if (isActive) {
        ctx.save();
        ctx.fillStyle = ch.glow;
        ctx.fillRect(capX - 4, capY - 4, capW + 8, capH + 8);
        ctx.restore();
      }

      // Cap drop shadow
      ctx.fillStyle = '#05040E';
      ctx.fillRect(capX + 3, capY + 4, capW, capH);

      // Cap body
      ctx.fillStyle = isActive ? '#34305C' : '#252245';
      ctx.fillRect(capX, capY, capW, capH);

      // Top bevel highlight & bottom dark bevel
      ctx.fillStyle = isActive ? '#6C66A8' : '#4A457A';
      ctx.fillRect(capX, capY, capW, 4);
      ctx.fillStyle = '#141229';
      ctx.fillRect(capX, capY + capH - 4, capW, 4);

      // Grip grooves
      ctx.fillStyle = '#110E24';
      ctx.fillRect(capX + 6, capY + 6, capW - 12, 2);
      ctx.fillRect(capX + 6, capY + capH - 8, capW - 12, 2);

      // Bright neon center indicator stripe
      ctx.fillStyle = ch.color;
      ctx.fillRect(capX + 4, capY + 11, capW - 8, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(capX + 12, capY + 12, capW - 24, 2);

      // Outer crisp pixel border on cap
      ctx.strokeStyle = isActive ? '#FFFFFF' : ch.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(capX + 1, capY + 1, capW - 2, capH - 2);

      // Bottom numeric readout (y = 417, 15px from CH_Y+CH_H=432)
      var numVal = Math.round(val * 100);
      drawText(ctx, numVal + '%', x + w * 0.5, y + h - 15, 9, '#E8ECFF', 'center', '#070512');
    }

    function drawDropButton(ctx, local, beatPulse) {
      var matchPct = local ? local.matchPct : 50;
      var streak = local ? local.streak : 0;
      var pressOffset = Math.round(dropBtnPress * 3);

      var fillCol = '#2C1842';
      var borderCol = '#FF3366';
      var titleCol = '#FFFFFF';
      var subText = 'BOZUK RİSKİ (-6 PUAN)';
      var subCol = '#FF8FA8';

      if (matchPct >= PERFECT_THRESHOLD) {
        fillCol = beatPulse > 0.4 ? '#0E5942' : '#0B4636';
        borderCol = '#00FF9D';
        titleCol = '#FFFFFF';
        var nextPts = PERFECT_BASE_PTS + streak * STREAK_STEP_PTS;
        subText = '★ KUSURSUZ! +' + nextPts + ' PUAN ★';
        subCol = '#00FF9D';
      } else if (matchPct >= GOOD_THRESHOLD) {
        fillCol = '#2B1F5C';
        borderCol = '#FFE600';
        titleCol = '#FFFFFF';
        subText = 'İYİ EŞLEŞME! +15 PUAN';
        subCol = '#FFE600';
      }

      // Outer pulse glow when Perfect ready
      if (matchPct >= PERFECT_THRESHOLD) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 255, 157, ' + (0.14 + beatPulse * 0.16).toFixed(3) + ')';
        ctx.fillRect(DROP_X - 3, DROP_Y - 3, DROP_W + 6, DROP_H + 6);
        ctx.restore();
      }

      drawBox(ctx, DROP_X, DROP_Y + pressOffset, DROP_W, DROP_H - pressOffset, fillCol, borderCol, '#05040E');

      // Decorative arcade side speaker bars on button
      var ledCol = borderCol;
      for (var k = 0; k < 3; k++) {
        var ly = DROP_Y + pressOffset + 14 + k * 12;
        var lw = 14 + ((k === 1) ? 6 : 0) + Math.round(beatPulse * 4);
        ctx.fillStyle = ledCol;
        ctx.globalAlpha = 0.75;
        ctx.fillRect(DROP_X + 10, ly, lw, 6);
        ctx.fillRect(DROP_X + DROP_W - 10 - lw, ly, lw, 6);
      }
      ctx.globalAlpha = 1;

      // Button primary & secondary text (strictly >= 12px from edges)
      var cyMain = DROP_Y + pressOffset + 22;
      var cySub = DROP_Y + pressOffset + 44;
      drawText(ctx, 'DROP! KİLİTLE', DROP_X + DROP_W * 0.5, cyMain, 13, titleCol, 'center', '#070512');
      drawText(ctx, subText, DROP_X + DROP_W * 0.5, cySub, 8, subCol, 'center', '#070512');
    }

    function drawScoreboard(ctx) {
      // Find leader score for crown highlight
      var bestScore = 0;
      for (var j = 0; j < pOrder.length; j++) {
        var st = pStates[pOrder[j]];
        if (st && st.score > bestScore) bestScore = st.score;
      }

      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * CARD_STEP;
        var cy = CARD_Y;
        var pid = pOrder[i];
        var ps = pid ? pStates[pid] : null;

        if (!ps) {
          drawBox(ctx, cx, cy, CARD_W, CARD_H, '#100E24', '#242044', '#05040E');
          drawText(ctx, 'BOŞ DECK', cx + CARD_W * 0.5, cy + CARD_H * 0.5, 8, '#4E4A75', 'center', '#05040E');
          continue;
        }

        var p = ps.player;
        var isLocal = (ps.id === localId);
        var isLeader = (bestScore > 0 && ps.score === bestScore);
        var cardBg = isLocal ? '#1D1640' : '#131029';
        var cardBorder = isLocal ? '#FFE600' : (isLeader ? '#00FF9D' : (p.color || '#6B5CE7'));

        if (ps.cardPulse > 0.05) {
          cardBorder = ps.lastDelta > 0 ? '#00FF9D' : '#FF3366';
        }

        drawBox(ctx, cx, cy, CARD_W, CARD_H, cardBg, cardBorder, '#05040E');

        // Top accent bar inside card
        ctx.fillStyle = p.color || '#B366FF';
        ctx.fillRect(cx + 3, cy + 3, CARD_W - 6, 3);

        // Local badge or crown dot
        if (isLeader) {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(cx + 6, cy + 9, 8, 5);
          ctx.fillRect(cx + 6, cy + 7, 2, 2);
          ctx.fillRect(cx + 9, cy + 7, 2, 2);
          ctx.fillRect(cx + 12, cy + 7, 2, 2);
        }
        if (isLocal) {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(cx + CARD_W - 11, cy + 9, 5, 5);
        }

        // Player Avatar (ALWAYS p.avatarId!)
        var avSize = 28;
        var avX = cx + Math.round((CARD_W - avSize) * 0.5);
        var avY = cy + 10;
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, avX, avY, avSize);
        } else {
          ctx.fillStyle = p.color || '#FFE600';
          ctx.fillRect(avX, avY, avSize, avSize);
        }

        // Name truncated to 7 chars (y = 550)
        var shortName = String(p.name || 'DJ').slice(0, 7);
        drawText(ctx, shortName, cx + CARD_W * 0.5, cy + 46, 8, p.color || '#FFFFFF', 'center', '#06040F');

        // Score (y = 577)
        drawText(ctx, String(ps.score), cx + CARD_W * 0.5, cy + 63, 12, '#FFFFFF', 'center', '#06040F');

        // Live mini 3-fader EQ + live match % (y = 588..602)
        var eqX = cx + 10;
        var eqBaseY = cy + 88;
        var eqMaxH = 14;
        for (var c = 0; c < 3; c++) {
          var bh = Math.max(2, Math.round(ps.faders[c] * eqMaxH));
          ctx.fillStyle = '#221E42';
          ctx.fillRect(eqX + c * 8, eqBaseY - eqMaxH, 5, eqMaxH);
          ctx.fillStyle = CHANNELS[c].color;
          ctx.fillRect(eqX + c * 8, eqBaseY - bh, 5, bh);
        }
        var mpCol = ps.matchPct >= PERFECT_THRESHOLD ? '#00FF9D' : (ps.matchPct >= GOOD_THRESHOLD ? '#FFE600' : '#A9A3CC');
        drawText(ctx, '%' + ps.matchPct, cx + 56, cy + 81, 8, mpCol, 'center', '#06040F');

        // Bottom line (y = 613, 13px from bottom edge 626): delta popup or streak
        if (ps.lastDeltaTimer > 0) {
          var dCol = ps.lastDelta >= 30 ? '#00FF9D' : (ps.lastDelta > 0 ? '#FFE600' : '#FF3366');
          var dStr = (ps.lastDelta >= 0 ? '+' : '') + ps.lastDelta;
          drawText(ctx, dStr, cx + CARD_W * 0.5, cy + 99, 9, dCol, 'center', '#06040F');
        } else if (ps.streak >= 1) {
          drawText(ctx, 'SERİ x' + ps.streak, cx + CARD_W * 0.5, cy + 99, 7, '#FFE600', 'center', '#06040F');
        } else {
          drawText(ctx, 'DROP:' + ps.drops, cx + CARD_W * 0.5, cy + 99, 7, '#8E88B8', 'center', '#06040F');
        }
      }
    }

    function drawFxLayer(ctx) {
      // Stepped pixel shockwaves (zero ctx.arc)
      for (var i = 0; i < shockwaves.length; i++) {
        var sw = shockwaves[i];
        var prog = 1 - (sw.life / sw.maxLife);
        var rad = Math.round(lerp(12, sw.maxR, prog));
        ctx.save();
        ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1) * 0.7;
        pxStrokeCircle(ctx, Math.round(sw.x), Math.round(sw.y), rad, sw.color, 4);
        ctx.restore();
      }

      // Pixel sparks
      for (var j = 0; j < sparks.length; j++) {
        var sp = sparks[j];
        ctx.save();
        ctx.globalAlpha = clamp(sp.life / sp.maxLife, 0, 1);
        ctx.fillStyle = sp.color;
        ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        ctx.restore();
      }
    }

    // Initialize state immediately so render() works cleanly BEFORE start()
    initAllPlayers();

    return {
      start: function () {
        started = true;
        finished = false;
        elapsed = 0;
        timeLeft = duration;
        beatTime = 0;
        activeFader = -1;
        selectedChannel = 0;
        heldKeys = {};
        dropBtnPress = 0;
        dropCooldown = 0;
        shockwaves = [];
        sparks = [];
        scopeFeedback.timer = 0;
        boothFlash.alpha = 0;
        initAllPlayers();
        var local = getLocalState();
        wasPerfectZone = local ? (local.matchPct >= PERFECT_THRESHOLD) : false;
        for (var i = 0; i < pOrder.length; i++) {
          if (api && typeof api.setScore === 'function') {
            api.setScore(pOrder[i], 0);
          }
        }
        if (api && api.sfx && api.sfx.start) api.sfx.start();
        broadcastSnapshot();
      },

      update: function (dt, engineTimeLeft) {
        var step = clamp(Number(dt) || 0, 0, 0.1);
        elapsed += step;
        beatTime += step;

        if (typeof engineTimeLeft === 'number' && !isNaN(engineTimeLeft)) {
          timeLeft = Math.max(0, engineTimeLeft);
        } else if (started && !finished) {
          timeLeft = Math.max(0, timeLeft - step);
        }

        // Decay animations
        if (dropBtnPress > 0) dropBtnPress = Math.max(0, dropBtnPress - step * 6);
        if (dropCooldown > 0) dropCooldown = Math.max(0, dropCooldown - step);
        if (scopeFeedback.timer > 0) scopeFeedback.timer = Math.max(0, scopeFeedback.timer - step);
        if (boothFlash.alpha > 0) boothFlash.alpha = Math.max(0, boothFlash.alpha - step * 1.1);

        // Update FX particles
        for (var i = shockwaves.length - 1; i >= 0; i--) {
          shockwaves[i].life -= step;
          if (shockwaves[i].life <= 0) shockwaves.splice(i, 1);
        }
        for (var j = sparks.length - 1; j >= 0; j--) {
          var sp = sparks[j];
          sp.x += sp.vx * step;
          sp.y += sp.vy * step;
          sp.vy += 180 * step;
          sp.life -= step;
          if (sp.life <= 0) sparks.splice(j, 1);
        }

        // Decay per-player UI timers
        for (var k = 0; k < pOrder.length; k++) {
          var st = pStates[pOrder[k]];
          if (!st) continue;
          if (st.lastDeltaTimer > 0) st.lastDeltaTimer = Math.max(0, st.lastDeltaTimer - step);
          if (st.cardPulse > 0) st.cardPulse = Math.max(0, st.cardPulse - step * 2.5);
        }

        if (!started || finished) return;

        // Keyboard fader movement
        updateKeyboardFaders(step);

        // Host updates bots and broadcasts state
        if (isHost) {
          for (var b = 0; b < pOrder.length; b++) {
            var bp = pStates[pOrder[b]];
            if (bp && bp.isBot) {
              updateBot(bp, step);
            }
          }
          hostSyncTimer += step;
          if (hostSyncTimer >= 0.14) {
            hostSyncTimer = 0;
            broadcastSnapshot();
          }
        } else {
          // Client periodically sends live fader positions for spectator/host display
          clientSyncTimer += step;
          if (clientSyncTimer >= 0.12) {
            clientSyncTimer = 0;
            var loc = getLocalState();
            if (loc && api && typeof api.sendAction === 'function') {
              api.sendAction({
                type: 'fader',
                faders: [
                  Math.round(loc.faders[0] * 100) / 100,
                  Math.round(loc.faders[1] * 100) / 100,
                  Math.round(loc.faders[2] * 100) / 100
                ]
              });
            }
          }
        }

        if (timeLeft <= 0 && !finished) {
          finished = true;
          if (isHost && api && typeof api.finish === 'function') {
            api.finish();
          }
        }
      },

      render: function (ctx) {
        if (!ctx) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        var PA = getPA();
        if (PA && typeof PA.enforceCrisp === 'function') PA.enforceCrisp(ctx);

        var beatPhase = (beatTime % beatPeriod) / beatPeriod;
        var beatPulse = Math.pow(Math.max(0, 1 - beatPhase), 2.2);
        var local = getLocalState();

        drawBoothBackground(ctx, beatPhase);
        drawTopBanner(ctx, local, beatPulse);

        // Main DJ console frame (y: 74..508)
        drawBox(ctx, FIELD_X, FIELD_Y, FIELD_W, FIELD_H, '#0F0C24', '#382C6B', '#121024');

        drawOscilloscope(ctx, local, beatPulse);

        // 3 Vertical Touch Neon Fader Channels
        var fVals = local ? local.faders : [0.5, 0.5, 0.5];
        for (var c = 0; c < 3; c++) {
          drawFaderChannel(ctx, c, fVals[c], activeFader === c, selectedChannel === c, beatPulse);
        }

        drawDropButton(ctx, local, beatPulse);
        drawFxLayer(ctx);
        drawScoreboard(ctx);
        ctx.restore();
      },

      onPointerDown: function (x, y) {
        if (!started || finished) return;

        // Check DROP! KİLİTLE button first
        if (x >= DROP_X && x <= DROP_X + DROP_W && y >= DROP_Y && y <= DROP_Y + DROP_H) {
          triggerLocalDrop();
          return;
        }

        // Check 3 Fader channels (generous column hitbox)
        if (y >= CH_Y - 4 && y <= CH_Y + CH_H + 4) {
          for (var c = 0; c < 3; c++) {
            var left = CH_XS[c] - 4;
            var right = CH_XS[c] + CH_W + 4;
            if (x >= left && x <= right) {
              activeFader = c;
              selectedChannel = c;
              setLocalFader(c, yToFaderVal(y), false);
              if (api && api.sfx && api.sfx.tap) api.sfx.tap();
              spawnSparks(CH_XS[c] + CH_W * 0.5, faderValToY(yToFaderVal(y)), CHANNELS[c].color, 5);
              return;
            }
          }
        }
      },

      onPointerMove: function (x, y) {
        if (!started || finished) return;
        if (activeFader >= 0) {
          setLocalFader(activeFader, yToFaderVal(y), false);
        }
      },

      onPointerUp: function () {
        activeFader = -1;
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !action || !started || finished) return;
        var ps = pStates[playerId];
        if (!ps || ps.isBot) return;

        if (action.type === 'fader' && Array.isArray(action.faders) && action.faders.length === 3) {
          ps.faders[0] = clamp(Number(action.faders[0]) || 0, 0, 1);
          ps.faders[1] = clamp(Number(action.faders[1]) || 0, 0, 1);
          ps.faders[2] = clamp(Number(action.faders[2]) || 0, 0, 1);
          ps.matchPct = calcMatchPct(ps.faders, ps.track.target);
        } else if (action.type === 'drop') {
          if (Array.isArray(action.faders) && action.faders.length === 3) {
            ps.faders[0] = clamp(Number(action.faders[0]) || 0, 0, 1);
            ps.faders[1] = clamp(Number(action.faders[1]) || 0, 0, 1);
            ps.faders[2] = clamp(Number(action.faders[2]) || 0, 0, 1);
          }
          if (typeof action.track === 'number' && action.track !== ps.trackIndex) {
            // Re-align track if needed to match client's evaluated track
            ps.trackIndex = Math.max(0, Math.floor(action.track));
            ps.track = generateTrack(baseSeed, ps.slot, ps.trackIndex, null);
          }
          applyDropResult(ps, false, true);
          broadcastSnapshot();
        }
      },

      onPrivateData: function () {
        // No secret per-player hidden state required for Ses Mikseri
      },

      onPublicData: function (payload) {
        if (isHost || !payload || payload.type !== 'mix_sync') return;
        if (typeof payload.t === 'number') {
          timeLeft = Math.max(0, payload.t);
        }
        if (!Array.isArray(payload.p)) return;
        for (var i = 0; i < payload.p.length; i++) {
          var row = payload.p[i];
          var ps = pStates[row.id];
          if (!ps) continue;
          var prevScore = ps.score;
          ps.score = Number(row.sc) || 0;
          ps.streak = Number(row.st) || 0;
          ps.drops = Number(row.dr) || 0;
          if (api && typeof api.setScore === 'function') {
            api.setScore(ps.id, ps.score);
          }
          if (ps.id !== localId) {
            if (Array.isArray(row.f) && row.f.length === 3) {
              ps.faders[0] = clamp((Number(row.f[0]) || 0) / 100, 0, 1);
              ps.faders[1] = clamp((Number(row.f[1]) || 0) / 100, 0, 1);
              ps.faders[2] = clamp((Number(row.f[2]) || 0) / 100, 0, 1);
            }
            ps.matchPct = Number(row.mp) || 0;
            if (row.ti !== ps.trackIndex) {
              ps.trackIndex = Number(row.ti) || 0;
              ps.track = generateTrack(baseSeed, ps.slot, ps.trackIndex, null);
            }
            if (ps.score !== prevScore && row.ld) {
              ps.lastDelta = Number(row.ld) || 0;
              ps.lastDeltaTimer = 1.1;
              ps.cardPulse = 1.0;
            }
          }
        }
      },

      onKeyDown: function (key) {
        if (!started || finished) return;
        var k = String(key || '');
        var lower = k.toLowerCase();
        heldKeys[k] = true;
        heldKeys[lower] = true;

        if (k === '1') selectedChannel = 0;
        else if (k === '2') selectedChannel = 1;
        else if (k === '3') selectedChannel = 2;
        else if (k === 'ArrowLeft') selectedChannel = (selectedChannel + 2) % 3;
        else if (k === 'ArrowRight') selectedChannel = (selectedChannel + 1) % 3;
        else if (k === ' ' || k === 'Spacebar' || k === 'Enter') {
          triggerLocalDrop();
        }
      },

      onKeyUp: function (key) {
        var k = String(key || '');
        var lower = k.toLowerCase();
        heldKeys[k] = false;
        heldKeys[lower] = false;
      },

      destroy: function () {
        started = false;
        finished = true;
        activeFader = -1;
        heldKeys = {};
        shockwaves = [];
        sparks = [];
      }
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
      turnBased: false,
      totalRounds: 0,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
