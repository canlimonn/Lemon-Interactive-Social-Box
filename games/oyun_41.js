/* Lemon Interactive - Social Box
 * Mini Game 41: Maskeli Balo (Blöf - Balo Salonu Gizli Bilgi & Blöf)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'maskeli-balo';
  var GAME_NUMBER = '41';
  var GAME_TITLE = 'Maskeli Balo';
  var GAME_GENRE = 'Blöf';
  var GAME_CATEGORY = 'Blöf';
  var GAME_DURATION = 60;
  var TOTAL_ROUNDS = 4;
  var GAME_ACCENT = '#FF3366';
  var GAME_RULE = 'Gizli balo kuralına uyup pist seç; kuralı bilmeyen Sahte Maskeyi oyla!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Phase timings (4 turn-based rounds with fast-advance when all players lock in)
  var SIGNAL_DURATION = 16.0;
  var VOTE_DURATION = 16.0;
  var REVEAL_DURATION = 3.6;
  var FAST_ADVANCE_DELAY = 0.7;

  // Scoring contract
  var SCORE_CORRECT_VOTE = 25;
  var SCORE_FAKE_ESCAPE = 35;

  // 32-bit Modern Pixel Art Palette (Nocturnal Masquerade Ballroom)
  var COL_BG = '#0D091A';
  var COL_VELVET = '#18102D';
  var COL_VELVET_DEEP = '#110B21';
  var COL_STAGE_BG = '#140E26';
  var COL_PANEL = '#1B1333';
  var COL_CARD = '#21183D';
  var COL_CARD_DARK = '#16102B';
  var COL_BORDER = '#4B3475';
  var COL_BORDER_SOFT = '#332354';
  var COL_SHADOW = '#06030D';
  var COL_GOLD = '#FFE600';
  var COL_GOLD_WARM = '#FFB800';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_CRIMSON_DARK = '#4A1026';
  var COL_MINT = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_TEXT = '#F7F4FF';
  var COL_MUTED = '#9E93C2';

  var SEAT_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Layout geometry (strictly inside x:[10..350], y:[8..630])
  var TOP_RECT = { x: 10, y: 10, w: 340, h: 58 };
  var SECRET_RECT = { x: 10, y: 74, w: 340, h: 74 };
  var STAGE_RECT = { x: 10, y: 154, w: 340, h: 354 };

  // Phase 1 touch rects (all >= 44x44px)
  var FLOOR_Y = 184;
  var FLOOR_W = 102;
  var FLOOR_H = 90;
  var FLOOR_START_X = 20;
  var FLOOR_STEP_X = 109;

  var SIGNAL_START_X = 20;
  var SIGNAL_START_Y = 306;
  var SIGNAL_W = 156;
  var SIGNAL_H = 58;
  var SIGNAL_GAP_X = 8;
  var SIGNAL_GAP_Y = 8;

  var LOCK_BTN_RECT = { x: 20, y: 444, w: 320, h: 52 };

  // Phase 2 & 3 2x2 ballroom player card grid
  var CARD_START_X = 20;
  var CARD_START_Y = 184;
  var CARD_W = 156;
  var CARD_H = 126;
  var CARD_GAP_X = 8;
  var CARD_GAP_Y = 8;
  var FOOTER_STRIP_RECT = { x: 20, y: 454, w: 320, h: 42 };

  // Bottom 4-player live scoreboard (y:514..626, w:82, h:112, x:10 + i*86)
  var SCORE_Y = 514;
  var SCORE_W = 82;
  var SCORE_H = 112;
  var SCORE_START_X = 10;
  var SCORE_STEP_X = 86;

  // 3 Stylish Ballroom Dance Floors
  var FLOORS = [
    {
      id: 'gold',
      label: 'ALTIN',
      sub: 'AVİZE',
      full: 'ALTIN PİST',
      hex: '#FFE600',
      dark: '#3C2E09',
      mid: '#7A5B0E',
      border: '#FFF27A',
      sprite: [
        '.....KK.....',
        '....KYYK....',
        '..KKKHYKKK..',
        '.KYYHYYYYYK.',
        'KKYKYKKYKYKK',
        'KWWKYKKYKWWK',
        '.KK.KYYK.KK.',
        '....KHYK....',
        '...KYYYYK...',
        '..KWWYYWWK..',
        '...KKKKKK...',
        '............'
      ]
    },
    {
      id: 'blue',
      label: 'MAVİ',
      sub: 'BALKON',
      full: 'MAVİ PİST',
      hex: '#00F0FF',
      dark: '#0A2E47',
      mid: '#155D8A',
      border: '#80F8FF',
      sprite: [
        '....KKKK....',
        '..KKCCCCKK..',
        '.KCCWHCCCCK.',
        '.KCCWCCCCCK.',
        '.KCCWCCCCCK.',
        '..KKCCCCKK..',
        '.KKKKKKKKKK.',
        '.KBKBBKBBKB.',
        '.KBKBBKBBKB.',
        'KBBBBBBBBBBK',
        '.KKKKKKKKKK.',
        '............'
      ]
    },
    {
      id: 'red',
      label: 'KIRMIZI',
      sub: 'SAHNE',
      full: 'KIRMIZI PİST',
      hex: '#FF3366',
      dark: '#420E24',
      mid: '#871842',
      border: '#FF85A6',
      sprite: [
        'KKKKKKKKKKKK',
        'KRRDRRDRRDRK',
        'KRRLRRDRRLRK',
        'KRRDRKKDRRRK',
        'KRRLKYYKRLRK',
        'KRRKYYYYKRRK',
        'KRRKYYYYKRRK',
        'KRKYYYYYYKRK',
        'KKKYYYYYYKKK',
        'KDDDDDDDDDDK',
        'KKKKKKKKKKKK',
        '............'
      ]
    }
  ];

  // 4 Distinct Masquerade Gestures / Signals
  var SIGNALS = [
    {
      id: 'bow',
      label: 'SELAM',
      sub: 'EĞİLİŞ',
      hex: '#00FF9D',
      dark: '#0C3B2B',
      sprite: [
        '....KKKK....',
        '...KGGGGK...',
        '..KGHGGGGK..',
        '..KGGGGGGK..',
        '.KKYYYYYYKK.',
        'KGGGGGGGGGGK',
        '.KKKKKKKKKK.',
        '...KWWWWK...',
        '..KWKWWKWK..',
        '...KWWWWK...',
        '....KKKK....',
        '............'
      ]
    },
    {
      id: 'spin',
      label: 'DÖNÜŞ',
      sub: 'VALS',
      hex: '#00F0FF',
      dark: '#0A3547',
      sprite: [
        '...KKKKKK...',
        '..KCCCCCCK..',
        '.KCCKKKKCCK.',
        '.KCK....KCK.',
        'KCCK.KK.KCCK',
        'KCCK.KK.KK..',
        '..KK.KK.KCCK',
        'KCCK.KK.KCCK',
        '.KCK....KCK.',
        '.KCCKKKKCCK.',
        '..KCCCCCCK..',
        '...KKKKKK...'
      ]
    },
    {
      id: 'fan',
      label: 'YELPAZE',
      sub: 'SALLA',
      hex: '#FF66A3',
      dark: '#47122C',
      sprite: [
        '....KKKK....',
        '..KKPPPPKK..',
        '.KPPHPPPHPK.',
        'KPPKPPPPKPPK',
        'KPPKPHPPKPPK',
        '.KPPKPPKPPK.',
        '..KPPKKPPK..',
        '...KYYYYK...',
        '....KYYK....',
        '....KYYK....',
        '....KKKK....',
        '............'
      ]
    },
    {
      id: 'toast',
      label: 'KADEH',
      sub: 'ŞÖLEN',
      hex: '#FFE600',
      dark: '#3D2F09',
      sprite: [
        '..KKKKKKKK..',
        '..KWWYYWWK..',
        '..KYYYYYYK..',
        '..KHYRRYHK..',
        '...KYYYYK...',
        '....KYYK....',
        '....KYYK....',
        '....KYYK....',
        '...KYYYYK...',
        '..KYYYYYYK..',
        '..KKKKKKKK..',
        '............'
      ]
    }
  ];

  // 8 Distinct Ballroom Dance Rules (3 floors x varied 2-signal combinations)
  var BALL_RULES = [
    {
      id: 'rule_gold_chandelier',
      ruleLabel: 'ALTIN AVİZE PİSTİ',
      validFloor: 'gold',
      validSignals: ['bow', 'spin'],
      clueText: 'ALTIN PİST · SELAM veya DÖNÜŞ'
    },
    {
      id: 'rule_blue_balcony',
      ruleLabel: 'MAVİ BALKON PİSTİ',
      validFloor: 'blue',
      validSignals: ['fan', 'toast'],
      clueText: 'MAVİ PİST · YELPAZE veya KADEH'
    },
    {
      id: 'rule_red_stage',
      ruleLabel: 'KIRMIZI SAHNE PİSTİ',
      validFloor: 'red',
      validSignals: ['spin', 'fan'],
      clueText: 'KIRMIZI PİST · DÖNÜŞ veya YELPAZE'
    },
    {
      id: 'rule_gold_throne',
      ruleLabel: 'ALTIN TAHT VALSİ',
      validFloor: 'gold',
      validSignals: ['fan', 'toast'],
      clueText: 'ALTIN PİST · YELPAZE veya KADEH'
    },
    {
      id: 'rule_blue_moon',
      ruleLabel: 'MAVİ AY IŞIĞI',
      validFloor: 'blue',
      validSignals: ['bow', 'spin'],
      clueText: 'MAVİ PİST · SELAM veya DÖNÜŞ'
    },
    {
      id: 'rule_red_velvet',
      ruleLabel: 'KIRMIZI KADİFE BALO',
      validFloor: 'red',
      validSignals: ['bow', 'toast'],
      clueText: 'KIRMIZI PİST · SELAM veya KADEH'
    },
    {
      id: 'rule_gold_royal',
      ruleLabel: 'ALTIN KRALİYET DANSI',
      validFloor: 'gold',
      validSignals: ['bow', 'fan'],
      clueText: 'ALTIN PİST · SELAM veya YELPAZE'
    },
    {
      id: 'rule_blue_crystal',
      ruleLabel: 'MAVİ KRİSTAL MASKELER',
      validFloor: 'blue',
      validSignals: ['spin', 'toast'],
      clueText: 'MAVİ PİST · DÖNÜŞ veya KADEH'
    }
  ];

  // Pixel art Venetian masquerade mask sprites (12x8)
  var MASK_NOBLE_SPRITE = [
    '..KK....KK..',
    '.KYYKKKKYYK.',
    'KYHYYYYYYHYK',
    'KYKKYCCYKKYK',
    'KYKKYYYYKKYK',
    '.KYYYYYYYYK.',
    '..KKKYYKKK..',
    '.....KK.....'
  ];

  var MASK_FAKE_SPRITE = [
    '.KK......KK.',
    'KRRKKKKKKRRK',
    'KRDRRRRRRDRK',
    'KRKKRYYRKKRK',
    'KRKKRRRRKKRK',
    '.KRRDRRDRRK.',
    '..KKKRRKKK..',
    '....K..K....'
  ];

  var SPRITE_PALETTE = {
    K: '#0B0714',
    Y: '#FFE600',
    H: '#FFF9B8',
    W: '#FFFFFF',
    C: '#00F0FF',
    B: '#287BB5',
    R: '#FF3366',
    D: '#8F163B',
    L: '#FF7FA0',
    G: '#00FF9D',
    P: '#FF66A3'
  };

  // Safe LemonBox helper wrappers
  function getLB() {
    return (typeof window !== 'undefined' && window.LemonBox) ? window.LemonBox : {};
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    var LB = getLB();
    if (typeof LB.drawPixelBox === 'function') {
      LB.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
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
    ctx.fillStyle = border || COL_BORDER;
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || COL_CARD;
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    var px = Math.round(size || 12);
    ctx.save();
    ctx.font = '900 ' + px + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), Math.round(x) + 2, Math.round(y) + 2);
    }
    ctx.fillStyle = color || COL_TEXT;
    ctx.fillText(String(text), Math.round(x), Math.round(y));
    ctx.restore();
  }

  function drawSprite(ctx, rows, cx, cy, pixelSize, paletteOverride) {
    if (!rows || !rows.length) return;
    var h = rows.length;
    var w = rows[0].length;
    var ps = pixelSize || 2;
    var startX = Math.round(cx - (w * ps) / 2);
    var startY = Math.round(cy - (h * ps) / 2);
    var pal = paletteOverride || SPRITE_PALETTE;
    for (var r = 0; r < h; r++) {
      var line = rows[r];
      for (var c = 0; c < w; c++) {
        var ch = line.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = pal[ch] || SPRITE_PALETTE[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(startX + c * ps, startY + r * ps, ps, ps);
      }
    }
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function countKeys(obj) {
    if (!obj) return 0;
    var n = 0;
    for (var k in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, k)) n++;
    }
    return n;
  }

  function getFloorById(id) {
    for (var i = 0; i < FLOORS.length; i++) {
      if (FLOORS[i].id === id) return FLOORS[i];
    }
    return FLOORS[0];
  }

  function getSignalById(id) {
    for (var i = 0; i < SIGNALS.length; i++) {
      if (SIGNALS[i].id === id) return SIGNALS[i];
    }
    return SIGNALS[0];
  }

  function shortName(p) {
    if (!p || !p.name) return 'Oyuncu';
    return String(p.name).slice(0, 7);
  }

  function getPlayerColor(p, idx) {
    if (p && p.color) return p.color;
    return SEAT_COLORS[(idx || 0) % SEAT_COLORS.length];
  }

  function getBotDifficulty(p) {
    if (!p) return 'normal';
    return p.difficulty || p.botDifficulty || 'normal';
  }

  function pickOtherFloor(excludeId, rng) {
    var list = [];
    for (var i = 0; i < FLOORS.length; i++) {
      if (FLOORS[i].id !== excludeId) list.push(FLOORS[i].id);
    }
    return list[Math.floor(rng() * list.length)] || FLOORS[0].id;
  }

  function pickOtherSignal(excludeList, rng) {
    var list = [];
    for (var i = 0; i < SIGNALS.length; i++) {
      if (excludeList.indexOf(SIGNALS[i].id) < 0) list.push(SIGNALS[i].id);
    }
    return list[Math.floor(rng() * list.length)] || SIGNALS[0].id;
  }

  function createGame(api) {
    var players = (api && Array.isArray(api.players) && api.players.length)
      ? api.players
      : [
          { id: 'p1', name: 'Oyuncu1', avatarId: 0, color: SEAT_COLORS[0], score: 0, isBot: false },
          { id: 'p2', name: 'Bot1', avatarId: 1, color: SEAT_COLORS[1], score: 0, isBot: true, difficulty: 'easy' },
          { id: 'p3', name: 'Bot2', avatarId: 2, color: SEAT_COLORS[2], score: 0, isBot: true, difficulty: 'normal' },
          { id: 'p4', name: 'Bot3', avatarId: 3, color: SEAT_COLORS[3], score: 0, isBot: true, difficulty: 'hard' }
        ];

    var localId = (api && api.localPlayerId) ? api.localPlayerId : (players[0] ? players[0].id : 'p1');
    var isHost = api ? (api.isHost !== false) : true;
    var rng = (api && typeof api.rng === 'function') ? api.rng : Math.random;

    // Ambient ballroom sparkles & dust motes (initialized immediately so render() works before start())
    var motes = [];
    for (var m = 0; m < 22; m++) {
      motes.push({
        x: 16 + ((m * 47 + 19) % 328),
        y: 22 + ((m * 83 + 11) % 580),
        vy: -5 - (m % 4) * 2.5,
        phase: m * 0.7,
        size: (m % 3 === 0) ? 3 : 2,
        color: (m % 3 === 0) ? COL_GOLD : ((m % 3 === 1) ? COL_PINK : COL_CYAN)
      });
    }

    // Public & UI state (clean defaults before start())
    var state = {
      started: false,
      destroyed: false,
      matchEnded: false,
      elapsed: 0,
      round: 0, // 0..3
      phase: 'signal', // 'signal' | 'vote' | 'reveal'
      phaseTimer: SIGNAL_DURATION,
      phaseDuration: SIGNAL_DURATION,
      phaseFlash: 0,
      revealAnim: 0,
      lastTickSec: -1,
      toastText: '',
      toastColor: COL_GOLD,
      toastTimer: 0,

      // Private screen payload received via onPrivateData
      privateRound: -1,
      privateData: null,

      // Local player input state for current round
      selectedFloor: null,
      selectedSignal: null,
      localLocked: false,
      localVoteTarget: null,

      // Public synchronized round state
      submittedIds: {},
      publicChoices: {}, // { [pid]: { floorId, signalId } } (published only in vote/reveal)
      votedIds: {},
      reveal: null, // populated ONLY in phase === 'reveal'
      lastRevealRoundFx: -1
    };

    // Host-only secret state (NEVER broadcast until reveal!)
    var hostSecret = {
      usedRuleIndices: [],
      fakeHistory: {},
      lastFakeId: null,
      currentRule: BALL_RULES[0],
      fakeMaskId: null,
      choices: {}, // { [pid]: { floorId, signalId } }
      votes: {}, // { [voterId]: targetId }
      botTimers: {},
      fastAdvanceArmed: false
    };

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function findPlayerIndex(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return i;
      }
      return 0;
    }

    function showToast(msg, color, duration) {
      state.toastText = msg;
      state.toastColor = color || COL_GOLD;
      state.toastTimer = duration || 1.6;
    }

    function getFloorRect(idx) {
      return {
        x: FLOOR_START_X + idx * FLOOR_STEP_X,
        y: FLOOR_Y,
        w: FLOOR_W,
        h: FLOOR_H
      };
    }

    function getSignalRect(idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      return {
        x: SIGNAL_START_X + col * (SIGNAL_W + SIGNAL_GAP_X),
        y: SIGNAL_START_Y + row * (SIGNAL_H + SIGNAL_GAP_Y),
        w: SIGNAL_W,
        h: SIGNAL_H
      };
    }

    function getPlayerCardRect(idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      return {
        x: CARD_START_X + col * (CARD_W + CARD_GAP_X),
        y: CARD_START_Y + row * (CARD_H + CARD_GAP_Y),
        w: CARD_W,
        h: CARD_H
      };
    }

    function getScoreSnapshot() {
      var snap = {};
      for (var i = 0; i < players.length; i++) {
        snap[players[i].id] = Math.round(Number(players[i].score) || 0);
      }
      return snap;
    }

    function broadcastPublicState() {
      if (!isHost || !api || typeof api.broadcastPublic !== 'function') return;
      var payload = {
        round: state.round,
        phase: state.phase,
        phaseTimer: Number(state.phaseTimer.toFixed(2)),
        phaseDuration: state.phaseDuration,
        submittedIds: state.submittedIds,
        publicChoices: (state.phase === 'signal') ? {} : state.publicChoices,
        votedIds: state.votedIds,
        reveal: (state.phase === 'reveal') ? state.reveal : null,
        scores: (state.phase === 'reveal') ? getScoreSnapshot() : null
      };
      api.broadcastPublic(payload);
    }

    function triggerRevealFeedback(revealObj) {
      if (!revealObj || state.lastRevealRoundFx === state.round) return;
      state.lastRevealRoundFx = state.round;
      state.revealAnim = 0;

      var fakeIdx = findPlayerIndex(revealObj.fakeMaskId);
      var fakeRect = getPlayerCardRect(fakeIdx);
      var fxX = fakeRect.x + fakeRect.w / 2;
      var fxY = fakeRect.y + fakeRect.h / 2;

      var myDelta = (revealObj.deltas && revealObj.deltas[localId]) ? revealObj.deltas[localId] : 0;
      if (api && typeof api.burst === 'function') {
        api.burst(fxX, fxY, revealObj.caught ? COL_MINT : COL_PINK, 20);
      }
      if (api && typeof api.shake === 'function') {
        api.shake(revealObj.caught ? 5 : 8);
      }
      if (api && typeof api.popup === 'function') {
        if (myDelta > 0) {
          api.popup(180, 140, '+' + myDelta + ' PUAN!', myDelta >= SCORE_FAKE_ESCAPE ? COL_GOLD : COL_MINT);
        } else if (revealObj.fakeMaskId === localId) {
          api.popup(180, 140, 'MASKELENDİN!', COL_PINK);
        } else {
          api.popup(180, 140, 'KAÇIRDIN!', COL_PINK);
        }
      }
      if (api && api.sfx) {
        if (myDelta > 0 && typeof api.sfx.good === 'function') {
          api.sfx.good();
        } else if (typeof api.sfx.bad === 'function') {
          api.sfx.bad();
        }
      }
    }

    // Host: select rule & Fake Mask, then dispatch private payloads via api.sendPrivate
    function hostStartRound(roundIdx) {
      if (!isHost) return;

      state.round = roundIdx;
      if (api && typeof api.setTurnInfo === 'function') {
        api.setTurnInfo(roundIdx + 1, TOTAL_ROUNDS);
      }

      state.phase = 'signal';
      state.phaseDuration = SIGNAL_DURATION;
      state.phaseTimer = SIGNAL_DURATION;
      state.phaseFlash = 1.0;
      state.revealAnim = 0;
      state.lastTickSec = -1;
      state.submittedIds = {};
      state.publicChoices = {};
      state.votedIds = {};
      state.reveal = null;
      state.selectedFloor = null;
      state.selectedSignal = null;
      state.localLocked = false;
      state.localVoteTarget = null;

      hostSecret.choices = {};
      hostSecret.votes = {};
      hostSecret.botTimers = {};
      hostSecret.fastAdvanceArmed = false;

      // Pick 1 of 8 ballroom rules without repeats during the 4 rounds
      var availRules = [];
      for (var r = 0; r < BALL_RULES.length; r++) {
        if (hostSecret.usedRuleIndices.indexOf(r) < 0) availRules.push(r);
      }
      if (!availRules.length) {
        hostSecret.usedRuleIndices = [];
        for (var r2 = 0; r2 < BALL_RULES.length; r2++) availRules.push(r2);
      }
      var pickedRuleIdx = availRules[Math.floor(rng() * availRules.length)];
      hostSecret.usedRuleIndices.push(pickedRuleIdx);
      var rule = BALL_RULES[pickedRuleIdx];
      hostSecret.currentRule = rule;

      // Pick 1 player as SAHTE MASKE (preferring players who haven't been fake yet, never twice in a row)
      var freshPool = [];
      var nonRepeatPool = [];
      for (var i = 0; i < players.length; i++) {
        var pid = players[i].id;
        if (pid !== hostSecret.lastFakeId) {
          nonRepeatPool.push(pid);
          if (!hostSecret.fakeHistory[pid]) freshPool.push(pid);
        }
      }
      var pickPool = freshPool.length ? freshPool : (nonRepeatPool.length ? nonRepeatPool : [players[0].id]);
      var fakeId = pickPool[Math.floor(rng() * pickPool.length)];
      hostSecret.fakeMaskId = fakeId;
      hostSecret.lastFakeId = fakeId;
      hostSecret.fakeHistory[fakeId] = (hostSecret.fakeHistory[fakeId] || 0) + 1;

      // Send secret payload ONCE per player via api.sendPrivate
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        var isFake = (pl.id === fakeId);
        if (api && typeof api.sendPrivate === 'function') {
          if (isFake) {
            api.sendPrivate(pl.id, {
              round: roundIdx,
              isFake: true,
              ruleLabel: '??? (SAHTE MASKE)'
            });
          } else {
            api.sendPrivate(pl.id, {
              round: roundIdx,
              isFake: false,
              ruleLabel: rule.ruleLabel,
              clueText: rule.clueText,
              validFloor: rule.validFloor,
              validSignals: rule.validSignals.slice()
            });
          }
        }

        // Schedule smart bot timings in Phase 1:
        // Asilzade bots lock earlier so Sahte Maske bot can observe & imitate the dominant floor!
        if (pl.isBot) {
          var diff = getBotDifficulty(pl);
          if (isFake) {
            hostSecret.botTimers[pl.id] = (diff === 'hard')
              ? (3.1 + rng() * 1.1)
              : (diff === 'normal' ? (3.3 + rng() * 1.3) : (2.9 + rng() * 1.5));
          } else {
            hostSecret.botTimers[pl.id] = (diff === 'hard')
              ? (1.1 + rng() * 1.1)
              : (diff === 'normal' ? (1.4 + rng() * 1.3) : (1.6 + rng() * 1.4));
          }
        }
      }

      if (api && api.sfx && typeof api.sfx.start === 'function') {
        api.sfx.start();
      }
      broadcastPublicState();
    }

    // Smart Bot Logic — Phase 1: Balo Sinyali
    function hostPickBotSignal(bot) {
      var diff = getBotDifficulty(bot);
      var rule = hostSecret.currentRule;
      var isFake = (bot.id === hostSecret.fakeMaskId);

      if (!isFake) {
        // Asilzade bot knows the secret rule; easy bot has a 22% chance to make an error!
        var validFloor = rule.validFloor;
        var validSig = rule.validSignals[Math.floor(rng() * rule.validSignals.length)];

        if (diff === 'easy' && rng() < 0.22) {
          // Half the time slip on signal, half the time slip on floor
          if (rng() < 0.55) {
            return { floorId: validFloor, signalId: pickOtherSignal(rule.validSignals, rng) };
          }
          return { floorId: pickOtherFloor(validFloor, rng), signalId: validSig };
        }
        if (diff === 'normal' && rng() < 0.05) {
          return { floorId: validFloor, signalId: pickOtherSignal(rule.validSignals, rng) };
        }
        return { floorId: validFloor, signalId: validSig };
      }

      // Sahte Maske bot imitates the dominant floor chosen so far by other players!
      var floorCounts = { gold: 0, blue: 0, red: 0 };
      var signalCounts = {};
      var observed = 0;

      for (var pid in hostSecret.choices) {
        if (!Object.prototype.hasOwnProperty.call(hostSecret.choices, pid)) continue;
        if (pid === bot.id) continue;
        var ch = hostSecret.choices[pid];
        if (!ch) continue;
        floorCounts[ch.floorId] = (floorCounts[ch.floorId] || 0) + 1;
        signalCounts[ch.signalId] = (signalCounts[ch.signalId] || 0) + 1;
        observed++;
      }

      var chosenFloor = FLOORS[Math.floor(rng() * FLOORS.length)].id;
      var chosenSignal = SIGNALS[Math.floor(rng() * SIGNALS.length)].id;

      if (observed > 0) {
        // Find dominant floor among observed choices
        var topFloorCount = -1;
        var topFloors = [];
        for (var f = 0; f < FLOORS.length; f++) {
          var fid = FLOORS[f].id;
          var cnt = floorCounts[fid] || 0;
          if (cnt > topFloorCount) {
            topFloorCount = cnt;
            topFloors = [fid];
          } else if (cnt === topFloorCount) {
            topFloors.push(fid);
          }
        }
        var imitateChance = (diff === 'hard') ? 0.92 : (diff === 'normal' ? 0.78 : 0.60);
        if (topFloors.length && rng() < imitateChance) {
          chosenFloor = topFloors[Math.floor(rng() * topFloors.length)];
        }

        // Also try to blend gesture with observed gestures at higher difficulty
        var sigPool = [];
        for (var sk in signalCounts) {
          if (Object.prototype.hasOwnProperty.call(signalCounts, sk)) sigPool.push(sk);
        }
        var copySigChance = (diff === 'hard') ? 0.55 : (diff === 'normal' ? 0.35 : 0.15);
        if (sigPool.length && rng() < copySigChance) {
          chosenSignal = sigPool[Math.floor(rng() * sigPool.length)];
        }
      }

      return { floorId: chosenFloor, signalId: chosenSignal };
    }

    // Smart Bot Logic — Phase 2: Maske Oylaması
    function hostPickBotVote(bot) {
      var diff = getBotDifficulty(bot);
      var rule = hostSecret.currentRule;
      var isFake = (bot.id === hostSecret.fakeMaskId);

      // Compute group frequency of floors and signals to spot outliers
      var floorFreq = {};
      var signalFreq = {};
      for (var p = 0; p < players.length; p++) {
        var chAll = state.publicChoices[players[p].id];
        if (!chAll) continue;
        floorFreq[chAll.floorId] = (floorFreq[chAll.floorId] || 0) + 1;
        signalFreq[chAll.signalId] = (signalFreq[chAll.signalId] || 0) + 1;
      }

      var bestTarget = null;
      var bestSuspicion = -9999;

      for (var i = 0; i < players.length; i++) {
        var cand = players[i];
        if (cand.id === bot.id) continue; // Never vote for self

        var ch = state.publicChoices[cand.id];
        var suspicion = 0;

        if (!isFake) {
          var floorWrong = (!ch || ch.floorId !== rule.validFloor) ? 1 : 0;
          var sigWrong = (!ch || rule.validSignals.indexOf(ch.signalId) < 0) ? 1 : 0;
          var isFloorOutlier = (ch && (floorFreq[ch.floorId] || 0) === 1) ? 1 : 0;
          var isSigOutlier = (ch && (signalFreq[ch.signalId] || 0) === 1) ? 1 : 0;

          if (diff === 'hard') {
            suspicion += floorWrong * 65 + sigWrong * 48 + isFloorOutlier * 14 + isSigOutlier * 8;
            suspicion += rng() * 10;
          } else if (diff === 'normal') {
            suspicion += floorWrong * 54 + sigWrong * 36 + isFloorOutlier * 12 + isSigOutlier * 6;
            suspicion += rng() * 22;
          } else {
            suspicion += floorWrong * 38 + sigWrong * 24 + isFloorOutlier * 10;
            suspicion += rng() * 40;
          }
        } else {
          // Sahte Maske bot deflects suspicion onto whoever looks most like an outlier to the crowd
          var fCnt = ch ? (floorFreq[ch.floorId] || 0) : 0;
          var sCnt = ch ? (signalFreq[ch.signalId] || 0) : 0;
          suspicion += (4 - fCnt) * 24 + (4 - sCnt) * 14;
          suspicion += rng() * (diff === 'hard' ? 16 : 30);
        }

        if (suspicion > bestSuspicion) {
          bestSuspicion = suspicion;
          bestTarget = cand.id;
        }
      }

      return bestTarget || players[0].id;
    }

    function hostRecordSignal(playerId, floorId, signalId) {
      if (!isHost || state.phase !== 'signal') return;
      if (hostSecret.choices[playerId]) return;

      var validFloorObj = getFloorById(floorId);
      var validSigObj = getSignalById(signalId);
      if (!validFloorObj || !validSigObj) return;

      hostSecret.choices[playerId] = {
        floorId: validFloorObj.id,
        signalId: validSigObj.id
      };
      state.submittedIds[playerId] = true;

      if (playerId === localId) {
        state.selectedFloor = validFloorObj.id;
        state.selectedSignal = validSigObj.id;
        state.localLocked = true;
      }

      if (countKeys(state.submittedIds) >= players.length && !hostSecret.fastAdvanceArmed) {
        hostSecret.fastAdvanceArmed = true;
        if (state.phaseTimer > FAST_ADVANCE_DELAY) {
          state.phaseTimer = FAST_ADVANCE_DELAY;
        }
      }

      broadcastPublicState();
    }

    function hostEnterVotePhase() {
      if (!isHost) return;

      // Auto-complete any missing signal choices on timeout
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!hostSecret.choices[pl.id]) {
          var pick;
          if (pl.isBot) {
            pick = hostPickBotSignal(pl);
          } else if (pl.id === localId) {
            pick = {
              floorId: state.selectedFloor || FLOORS[Math.floor(rng() * FLOORS.length)].id,
              signalId: state.selectedSignal || SIGNALS[Math.floor(rng() * SIGNALS.length)].id
            };
          } else {
            pick = {
              floorId: FLOORS[Math.floor(rng() * FLOORS.length)].id,
              signalId: SIGNALS[Math.floor(rng() * SIGNALS.length)].id
            };
          }
          hostSecret.choices[pl.id] = pick;
          state.submittedIds[pl.id] = true;
          if (pl.id === localId) {
            state.selectedFloor = pick.floorId;
            state.selectedSignal = pick.signalId;
            state.localLocked = true;
          }
        }
      }

      state.phase = 'vote';
      state.phaseDuration = VOTE_DURATION;
      state.phaseTimer = VOTE_DURATION;
      state.phaseFlash = 1.0;
      state.lastTickSec = -1;
      state.votedIds = {};
      state.localVoteTarget = null;
      hostSecret.votes = {};
      hostSecret.botTimers = {};
      hostSecret.fastAdvanceArmed = false;

      // Publish ONLY public floor + gesture combinations (never fakeMaskId or rule!)
      state.publicChoices = {};
      for (var p = 0; p < players.length; p++) {
        var pid = players[p].id;
        var ch = hostSecret.choices[pid];
        state.publicChoices[pid] = {
          floorId: ch.floorId,
          signalId: ch.signalId
        };
        if (players[p].isBot) {
          var diff = getBotDifficulty(players[p]);
          hostSecret.botTimers[pid] = (diff === 'hard')
            ? (1.6 + rng() * 2.0)
            : (diff === 'normal' ? (2.0 + rng() * 2.4) : (2.3 + rng() * 2.8));
        }
      }

      if (api && api.sfx && typeof api.sfx.combo === 'function') {
        api.sfx.combo();
      }
      broadcastPublicState();
    }

    function hostRecordVote(voterId, targetId) {
      if (!isHost || state.phase !== 'vote') return;
      if (hostSecret.votes[voterId]) return;
      if (!targetId || targetId === voterId) return;
      if (!findPlayer(targetId)) return;

      hostSecret.votes[voterId] = targetId;
      state.votedIds[voterId] = true;

      if (voterId === localId) {
        state.localVoteTarget = targetId;
      }

      if (countKeys(state.votedIds) >= players.length && !hostSecret.fastAdvanceArmed) {
        hostSecret.fastAdvanceArmed = true;
        if (state.phaseTimer > FAST_ADVANCE_DELAY) {
          state.phaseTimer = FAST_ADVANCE_DELAY;
        }
      }

      broadcastPublicState();
    }

    function hostEnterRevealPhase() {
      if (!isHost) return;

      // Auto-assign votes for anyone who timed out
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!hostSecret.votes[pl.id]) {
          var target;
          if (pl.isBot) {
            target = hostPickBotVote(pl);
          } else {
            var others = [];
            for (var j = 0; j < players.length; j++) {
              if (players[j].id !== pl.id) others.push(players[j].id);
            }
            target = others.length ? others[Math.floor(rng() * others.length)] : null;
          }
          if (target) {
            hostSecret.votes[pl.id] = target;
            state.votedIds[pl.id] = true;
            if (pl.id === localId) state.localVoteTarget = target;
          }
        }
      }

      // Tally votes
      var voteCounts = {};
      for (var k = 0; k < players.length; k++) {
        voteCounts[players[k].id] = 0;
      }
      for (var voter in hostSecret.votes) {
        if (!Object.prototype.hasOwnProperty.call(hostSecret.votes, voter)) continue;
        var votedPid = hostSecret.votes[voter];
        voteCounts[votedPid] = (voteCounts[votedPid] || 0) + 1;
      }

      var fakeId = hostSecret.fakeMaskId;
      var fakeVotes = voteCounts[fakeId] || 0;
      var maxOtherVotes = 0;
      for (var v = 0; v < players.length; v++) {
        var pid = players[v].id;
        if (pid === fakeId) continue;
        if ((voteCounts[pid] || 0) > maxOtherVotes) {
          maxOtherVotes = voteCounts[pid] || 0;
        }
      }

      // Caught if majority of voters (>= 2) or strict plurality caught the Fake Mask
      var caught = (fakeVotes >= 2) || (fakeVotes > 0 && fakeVotes > maxOtherVotes);

      var deltas = {};
      for (var s = 0; s < players.length; s++) {
        var sp = players[s];
        var delta = 0;
        if (sp.id === fakeId) {
          delta = caught ? 0 : SCORE_FAKE_ESCAPE;
        } else {
          if (hostSecret.votes[sp.id] === fakeId) {
            delta = SCORE_CORRECT_VOTE;
          }
        }
        deltas[sp.id] = delta;
        if (delta !== 0 && api && typeof api.addScore === 'function') {
          api.addScore(sp.id, delta);
        }
      }

      var rule = hostSecret.currentRule;
      state.phase = 'reveal';
      state.phaseDuration = REVEAL_DURATION;
      state.phaseTimer = REVEAL_DURATION;
      state.phaseFlash = 1.0;
      state.revealAnim = 0;
      state.lastTickSec = -1;

      state.reveal = {
        fakeMaskId: fakeId,
        ruleLabel: rule.ruleLabel,
        clueText: rule.clueText,
        validFloor: rule.validFloor,
        validSignals: rule.validSignals.slice(),
        votes: Object.assign({}, hostSecret.votes),
        voteCounts: voteCounts,
        caught: caught,
        deltas: deltas
      };

      triggerRevealFeedback(state.reveal);
      broadcastPublicState();
    }

    // Local user action dispatchers
    function attemptLockSignal() {
      if (state.phase !== 'signal' || state.localLocked) return;
      if (!state.selectedFloor || !state.selectedSignal) {
        if (api && api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        showToast('ÖNCE PİST VE JEST SEÇ!', COL_PINK, 1.3);
        return;
      }

      state.localLocked = true;
      if (api && api.sfx && typeof api.sfx.good === 'function') api.sfx.good();
      if (api && typeof api.burst === 'function') {
        api.burst(180, LOCK_BTN_RECT.y + 26, COL_MINT, 12);
      }

      if (isHost) {
        hostRecordSignal(localId, state.selectedFloor, state.selectedSignal);
      } else if (api && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'signal',
          round: state.round,
          floorId: state.selectedFloor,
          signalId: state.selectedSignal
        });
      }
    }

    function attemptVote(targetId) {
      if (state.phase !== 'vote' || state.localVoteTarget) return;
      if (targetId === localId) {
        if (api && api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        if (api && typeof api.shake === 'function') api.shake(3);
        showToast('KENDİNE OY VEREMEZSİN!', COL_PINK, 1.4);
        return;
      }

      state.localVoteTarget = targetId;
      if (api && api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      var idx = findPlayerIndex(targetId);
      var rect = getPlayerCardRect(idx);
      if (api && typeof api.burst === 'function') {
        api.burst(rect.x + rect.w / 2, rect.y + rect.h / 2, COL_PINK, 10);
      }

      if (isHost) {
        hostRecordVote(localId, targetId);
      } else if (api && typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'vote',
          round: state.round,
          targetId: targetId
        });
      }
    }

    // Lifecycle methods
    function start() {
      if (state.started) return;
      state.started = true;
      state.matchEnded = false;
      state.elapsed = 0;

      if (isHost) {
        hostStartRound(0);
      } else if (api && typeof api.setTurnInfo === 'function') {
        api.setTurnInfo(1, TOTAL_ROUNDS);
      }
    }

    function update(dt) {
      if (state.destroyed || state.matchEnded) return;
      var step = clamp(Number(dt) || 0, 0, 0.1);
      state.elapsed += step;

      if (state.phaseFlash > 0) {
        state.phaseFlash = Math.max(0, state.phaseFlash - step * 2.4);
      }
      if (state.toastTimer > 0) {
        state.toastTimer = Math.max(0, state.toastTimer - step);
      }
      if (state.phase === 'reveal') {
        state.revealAnim = Math.min(1, state.revealAnim + step * 2.6);
      }

      // Animate floating ballroom dust motes
      for (var m = 0; m < motes.length; m++) {
        var mt = motes[m];
        mt.y += mt.vy * step;
        mt.x += Math.sin(state.elapsed * 1.4 + mt.phase) * 6 * step;
        if (mt.y < 14) {
          mt.y = 620;
          mt.x = 18 + ((m * 53 + Math.floor(state.elapsed * 29)) % 324);
        }
        mt.x = clamp(mt.x, 14, 346);
      }

      if (!state.started) return;

      // Countdown timer
      state.phaseTimer = Math.max(0, state.phaseTimer - step);

      // Urgency tick sound in final 4 seconds of interactive phases
      if (state.phase === 'signal' || state.phase === 'vote') {
        var sec = Math.ceil(state.phaseTimer);
        if (sec > 0 && sec <= 4 && sec !== state.lastTickSec) {
          state.lastTickSec = sec;
          if (api && api.sfx && typeof api.sfx.tick === 'function') {
            api.sfx.tick();
          }
        }
      }

      if (!isHost) return;

      // Host bot timers
      if (state.phase === 'signal') {
        for (var i = 0; i < players.length; i++) {
          var b = players[i];
          if (!b.isBot || hostSecret.choices[b.id]) continue;
          if (hostSecret.botTimers[b.id] !== undefined) {
            hostSecret.botTimers[b.id] -= step;
            if (hostSecret.botTimers[b.id] <= 0) {
              var picked = hostPickBotSignal(b);
              hostRecordSignal(b.id, picked.floorId, picked.signalId);
            }
          }
        }
        if (state.phaseTimer <= 0) {
          hostEnterVotePhase();
        }
      } else if (state.phase === 'vote') {
        for (var j = 0; j < players.length; j++) {
          var vb = players[j];
          if (!vb.isBot || hostSecret.votes[vb.id]) continue;
          if (hostSecret.botTimers[vb.id] !== undefined) {
            hostSecret.botTimers[vb.id] -= step;
            if (hostSecret.botTimers[vb.id] <= 0) {
              var voteTarget = hostPickBotVote(vb);
              hostRecordVote(vb.id, voteTarget);
            }
          }
        }
        if (state.phaseTimer <= 0) {
          hostEnterRevealPhase();
        }
      } else if (state.phase === 'reveal') {
        if (state.phaseTimer <= 0) {
          if (state.round + 1 < TOTAL_ROUNDS) {
            hostStartRound(state.round + 1);
          } else {
            state.matchEnded = true;
            if (api && api.sfx && typeof api.sfx.win === 'function') {
              api.sfx.win();
            }
            if (api && typeof api.finish === 'function') {
              api.finish();
            }
          }
        }
      }
    }

    function onPointerDown(x, y) {
      if (!state.started || state.destroyed || state.matchEnded) return;

      if (state.phase === 'signal') {
        if (state.localLocked) return;

        // Check 3 dance floor cards
        for (var f = 0; f < FLOORS.length; f++) {
          var fr = getFloorRect(f);
          if (hitRect(x, y, fr)) {
            state.selectedFloor = FLOORS[f].id;
            if (api && api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
            return;
          }
        }

        // Check 4 mask gesture cards
        for (var s = 0; s < SIGNALS.length; s++) {
          var sr = getSignalRect(s);
          if (hitRect(x, y, sr)) {
            state.selectedSignal = SIGNALS[s].id;
            if (api && api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
            return;
          }
        }

        // Check Lock button
        if (hitRect(x, y, LOCK_BTN_RECT)) {
          attemptLockSignal();
        }
      } else if (state.phase === 'vote') {
        if (state.localVoteTarget) return;

        for (var i = 0; i < players.length; i++) {
          var cr = getPlayerCardRect(i);
          if (hitRect(x, y, cr)) {
            attemptVote(players[i].id);
            return;
          }
        }
      }
    }

    function onPointerMove() {}
    function onPointerUp() {}

    function onKeyDown(key) {
      if (!state.started || state.destroyed || state.matchEnded) return;
      var k = String(key || '').toLowerCase();

      if (state.phase === 'signal' && !state.localLocked) {
        if (k === '1') { state.selectedFloor = FLOORS[0].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === '2') { state.selectedFloor = FLOORS[1].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === '3') { state.selectedFloor = FLOORS[2].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === 'q' || k === '4') { state.selectedSignal = SIGNALS[0].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === 'w' || k === '5') { state.selectedSignal = SIGNALS[1].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === 'e' || k === '6') { state.selectedSignal = SIGNALS[2].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === 'r' || k === '7') { state.selectedSignal = SIGNALS[3].id; if (api.sfx && api.sfx.tap) api.sfx.tap(); }
        else if (k === 'enter' || k === ' ') { attemptLockSignal(); }
      } else if (state.phase === 'vote' && !state.localVoteTarget) {
        var idx = -1;
        if (k === '1') idx = 0;
        else if (k === '2') idx = 1;
        else if (k === '3') idx = 2;
        else if (k === '4') idx = 3;
        if (idx >= 0 && players[idx]) {
          attemptVote(players[idx].id);
        }
      }
    }

    function onKeyUp() {}

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || state.matchEnded) return;
      if (action.round !== undefined && action.round !== state.round) return;

      if (action.type === 'signal' && state.phase === 'signal') {
        hostRecordSignal(playerId, action.floorId, action.signalId);
      } else if (action.type === 'vote' && state.phase === 'vote') {
        hostRecordVote(playerId, action.targetId);
      }
    }

    function onPrivateData(payload) {
      if (!payload) return;
      state.privateData = {
        round: payload.round,
        isFake: Boolean(payload.isFake),
        ruleLabel: String(payload.ruleLabel || '??? (SAHTE MASKE)'),
        clueText: payload.clueText ? String(payload.clueText) : '',
        validFloor: payload.validFloor || null,
        validSignals: Array.isArray(payload.validSignals) ? payload.validSignals.slice() : []
      };

      if (payload.round !== state.privateRound) {
        state.privateRound = payload.round;
        state.selectedFloor = null;
        state.selectedSignal = null;
        state.localLocked = false;
        state.localVoteTarget = null;
      }
    }

    function onPublicData(payload) {
      if (isHost || !payload) return;

      var prevPhase = state.phase;
      var prevRound = state.round;

      if (typeof payload.round === 'number') {
        state.round = payload.round;
        if (api && typeof api.setTurnInfo === 'function') {
          api.setTurnInfo(payload.round + 1, TOTAL_ROUNDS);
        }
      }
      if (payload.phase) state.phase = payload.phase;
      if (typeof payload.phaseTimer === 'number') state.phaseTimer = payload.phaseTimer;
      if (typeof payload.phaseDuration === 'number') state.phaseDuration = payload.phaseDuration;
      if (payload.submittedIds) state.submittedIds = payload.submittedIds;
      if (payload.publicChoices) state.publicChoices = payload.publicChoices;
      if (payload.votedIds) state.votedIds = payload.votedIds;
      state.reveal = payload.reveal || null;

      if (state.round !== prevRound) {
        state.selectedFloor = null;
        state.selectedSignal = null;
        state.localLocked = false;
        state.localVoteTarget = null;
        state.phaseFlash = 1.0;
        if (api && api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
      } else if (state.phase !== prevPhase) {
        state.phaseFlash = 1.0;
        if (state.phase === 'vote') {
          state.localVoteTarget = null;
          if (api && api.sfx && typeof api.sfx.combo === 'function') api.sfx.combo();
        }
      }

      if (state.phase === 'reveal' && payload.scores && api && typeof api.setScore === 'function') {
        for (var pid in payload.scores) {
          if (Object.prototype.hasOwnProperty.call(payload.scores, pid)) {
            api.setScore(pid, payload.scores[pid]);
          }
        }
      }
      if (state.phase === 'reveal' && state.reveal) {
        triggerRevealFeedback(state.reveal);
      }
    }

    function destroy() {
      state.destroyed = true;
    }

    // ==================== RENDERING (32-bit Modern Pixel Art) ====================

    function drawBackground(ctx) {
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Velvet curtain vertical ribs along left/right edges (strictly inside x:[10..350])
      for (var col = 0; col < 10; col++) {
        var sx = 10 + col * 34;
        ctx.fillStyle = (col % 2 === 0) ? '#120C24' : '#0E091C';
        ctx.fillRect(sx, 8, 34, 622);
      }

      // Subtle chandelier spotlight cones descending onto the ballroom stage
      var pulse = 0.045 + 0.02 * Math.sin(state.elapsed * 2.2);
      ctx.save();
      ctx.fillStyle = 'rgba(255, 230, 0, ' + pulse.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(180, 12);
      ctx.lineTo(38, 508);
      ctx.lineTo(322, 508);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 51, 102, ' + (pulse * 0.7).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(64, 12);
      ctx.lineTo(14, 508);
      ctx.lineTo(144, 508);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(0, 240, 255, ' + (pulse * 0.7).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(296, 12);
      ctx.lineTo(216, 508);
      ctx.lineTo(346, 508);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Floating pixel ballroom dust motes
      for (var m = 0; m < motes.length; m++) {
        var mt = motes[m];
        var alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(state.elapsed * 3.0 + mt.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = mt.color;
        ctx.fillRect(Math.round(mt.x), Math.round(mt.y), mt.size, mt.size);
        ctx.restore();
      }
    }

    function drawTopBanner(ctx) {
      var phaseAccent = COL_GOLD;
      var phaseTitle = 'BALO SİNYALİ';
      var subText = state.localLocked
        ? 'SİNYAL KİLİTLENDİ · DİĞERLERİ BEKLENİYOR'
        : 'PİST + MASKE JESTİ SEÇ VE KİLİTLE!';

      if (state.phase === 'vote') {
        phaseAccent = COL_PINK;
        phaseTitle = 'MASKE OYLAMASI';
        subText = state.localVoteTarget
          ? 'OYUN KİLİTLENDİ · SONUÇ BEKLENİYOR'
          : 'SAHTE MASKE SANDIĞIN KARTA DOKUN!';
      } else if (state.phase === 'reveal') {
        phaseAccent = (state.reveal && state.reveal.caught) ? COL_MINT : COL_PINK;
        phaseTitle = 'MASKE DÜŞÜŞÜ!';
        subText = (state.reveal && state.reveal.caught)
          ? 'DOĞRU OYLAYANLAR +25 PUAN KAZANDI!'
          : 'SAHTE MASKE YAKALANMADI (+35 PUAN)!';
      }

      drawBox(ctx, TOP_RECT.x, TOP_RECT.y, TOP_RECT.w, TOP_RECT.h, COL_PANEL, phaseAccent, COL_SHADOW);

      // Left round badge
      drawBox(ctx, 18, 17, 66, 22, '#281A4A', COL_GOLD, null);
      drawText(ctx, 'TUR ' + (state.round + 1) + '/' + TOTAL_ROUNDS, 51, 28, 10, COL_GOLD, 'center', COL_SHADOW);

      // Center phase title
      drawText(ctx, phaseTitle, 182, 28, 13, phaseAccent, 'center', COL_SHADOW);

      // Right countdown pill
      var sec = Math.max(0, Math.ceil(state.phaseTimer));
      var urgent = (state.phase !== 'reveal') && sec <= 4;
      var timerBg = urgent ? COL_CRIMSON_DARK : '#120C24';
      var timerBorder = urgent ? COL_PINK : phaseAccent;
      var timerCol = urgent ? ((Math.floor(state.elapsed * 8) % 2 === 0) ? '#FFFFFF' : COL_PINK) : COL_TEXT;
      drawBox(ctx, 290, 17, 52, 22, timerBg, timerBorder, null);
      drawText(ctx, sec + 's', 316, 28, 11, timerCol, 'center', COL_SHADOW);

      // Subtitle
      drawText(ctx, subText, 180, 48, 9, COL_MUTED, 'center', COL_SHADOW);

      // Thin timer progress bar inside top banner
      var pct = state.phaseDuration > 0 ? clamp(state.phaseTimer / state.phaseDuration, 0, 1) : 0;
      ctx.fillStyle = '#0B0714';
      ctx.fillRect(18, 58, 324, 5);
      ctx.fillStyle = urgent ? COL_PINK : phaseAccent;
      ctx.fillRect(18, 58, Math.round(324 * pct), 5);
    }

    function drawSecretPanel(ctx) {
      var priv = state.privateData;
      var isReveal = (state.phase === 'reveal' && state.reveal);

      var fill = '#1E1538';
      var border = COL_GOLD;
      var roleTag = 'GİZLİ EKRAN · HAZIRLANIYOR';
      var roleTagCol = COL_MUTED;
      var mainLine = 'BALO DAVETİYESİ AÇILIYOR...';
      var mainCol = COL_TEXT;
      var detailLine = 'Kural gizli ekranında görünecek';
      var detailCol = COL_MUTED;
      var useFakeMask = false;

      if (isReveal) {
        var rFloor = getFloorById(state.reveal.validFloor);
        var rSig1 = getSignalById(state.reveal.validSignals[0]);
        var rSig2 = getSignalById(state.reveal.validSignals[1]);
        fill = '#1B1A3A';
        border = rFloor.hex;
        roleTag = 'GERÇEK BALO KURALI AÇIKLANDI';
        roleTagCol = COL_MINT;
        mainLine = state.reveal.ruleLabel;
        mainCol = rFloor.hex;
        detailLine = 'PİST: ' + rFloor.label + '  ·  JEST: ' + rSig1.label + ' / ' + rSig2.label;
        detailCol = COL_TEXT;
        useFakeMask = false;
      } else if (priv) {
        if (priv.isFake) {
          fill = '#2D0E21';
          border = COL_PINK;
          roleTag = 'GİZLİ EKRAN · SAHTE MASKE';
          roleTagCol = COL_PINK;
          mainLine = priv.ruleLabel || '??? (SAHTE MASKE)';
          mainCol = '#FF85A6';
          detailLine = (state.phase === 'vote')
            ? 'KURALI BİLMİYORSUN · SUÇU BAŞKASINA AT!'
            : 'KURAL GİZLİ! RASTGELE UYDUR VE KARIŞ!';
          detailCol = '#FFD1DF';
          useFakeMask = true;
        } else {
          var vFloor = getFloorById(priv.validFloor);
          var s1 = getSignalById(priv.validSignals[0]);
          var s2 = getSignalById(priv.validSignals[1]);
          fill = '#171C3B';
          border = vFloor.hex;
          roleTag = 'GİZLİ EKRAN · ASİLZADE';
          roleTagCol = COL_MINT;
          mainLine = priv.ruleLabel;
          mainCol = vFloor.hex;
          detailLine = 'PİST: ' + vFloor.label + '  ·  JEST: ' + s1.label + ' / ' + s2.label;
          detailCol = COL_TEXT;
          useFakeMask = false;
        }
      }

      drawBox(ctx, SECRET_RECT.x, SECRET_RECT.y, SECRET_RECT.w, SECRET_RECT.h, fill, border, COL_SHADOW);

      // Left masquerade mask emblem box
      drawBox(ctx, 18, 86, 46, 50, '#100A1F', border, null);
      drawSprite(
        ctx,
        useFakeMask ? MASK_FAKE_SPRITE : MASK_NOBLE_SPRITE,
        41,
        111,
        3
      );

      // Text lines (all >= 12px from panel borders y:74..148)
      drawText(ctx, roleTag, 74, 90, 9, roleTagCol, 'left', COL_SHADOW);
      drawText(ctx, mainLine, 74, 111, 13, mainCol, 'left', COL_SHADOW);
      drawText(ctx, detailLine, 74, 132, 9, detailCol, 'left', COL_SHADOW);
    }

    function drawStageBackdrop(ctx) {
      drawBox(ctx, STAGE_RECT.x, STAGE_RECT.y, STAGE_RECT.w, STAGE_RECT.h, COL_STAGE_BG, COL_BORDER, COL_SHADOW);

      // Subtle checkered ballroom parquet tiles inside stage
      ctx.save();
      ctx.globalAlpha = 0.16;
      var tileW = 28;
      var tileH = 22;
      for (var r = 0; r < 15; r++) {
        for (var c = 0; c < 11; c++) {
          if ((r + c) % 2 === 0) continue;
          var tx = 20 + c * tileW;
          var ty = 178 + r * tileH;
          if (tx + tileW > 346 || ty + tileH > 502) continue;
          ctx.fillStyle = '#33235C';
          ctx.fillRect(tx, ty, tileW, tileH);
        }
      }
      ctx.restore();

      // Top ornate gold valance bar inside stage
      ctx.fillStyle = '#2B1B4D';
      ctx.fillRect(14, 158, 332, 22);
      ctx.fillStyle = '#4B3475';
      ctx.fillRect(14, 180, 332, 2);
    }

    function drawSignalPhase(ctx) {
      var priv = state.privateData;
      var isNoble = priv && !priv.isFake;
      var readyCnt = countKeys(state.submittedIds);

      // Stage header
      drawText(ctx, '1. DANS PİSTİ SEÇ', 22, 169, 10, COL_GOLD, 'left', COL_SHADOW);
      drawText(ctx, 'HAZIR ' + readyCnt + '/' + players.length, 338, 169, 10, COL_MINT, 'right', COL_SHADOW);

      // 3 Dance Floor Cards
      for (var f = 0; f < FLOORS.length; f++) {
        var fl = FLOORS[f];
        var fr = getFloorRect(f);
        var isSelected = (state.selectedFloor === fl.id);
        var isRuleMatch = isNoble && priv.validFloor === fl.id;

        var bg = isSelected ? fl.mid : fl.dark;
        var brd = isSelected ? '#FFFFFF' : (isRuleMatch ? fl.hex : COL_BORDER);
        drawBox(ctx, fr.x, fr.y, fr.w, fr.h, bg, brd, COL_SHADOW);

        // Floor spotlight accent stripe
        ctx.fillStyle = fl.hex;
        ctx.fillRect(fr.x + 6, fr.y + 5, fr.w - 12, 3);

        // Pixel art floor icon
        drawSprite(ctx, fl.sprite, fr.x + fr.w / 2, fr.y + 32, 3);

        // Rule match hint star (ONLY visible to Asilzade on their own secret screen)
        if (isRuleMatch) {
          drawBox(ctx, fr.x + fr.w - 30, fr.y + 8, 24, 15, '#120C24', fl.hex, null);
          drawText(ctx, '★', fr.x + fr.w - 18, fr.y + 16, 10, fl.hex, 'center', null);
        }

        // Selected check badge
        if (isSelected) {
          drawBox(ctx, fr.x + 6, fr.y + 8, 22, 15, COL_MINT, '#0B0714', null);
          drawText(ctx, '✓', fr.x + 17, fr.y + 16, 10, '#0B0714', 'center', null);
        }

        // Labels (strictly >= 12px from bottom)
        drawText(ctx, fl.label, fr.x + fr.w / 2, fr.y + 62, 11, isSelected ? '#FFFFFF' : fl.hex, 'center', COL_SHADOW);
        drawText(ctx, fl.sub, fr.x + fr.w / 2, fr.y + 77, 9, isSelected ? '#FFF9D6' : COL_MUTED, 'center', COL_SHADOW);
      }

      // Section 2 header
      drawText(ctx, '2. MASKE JESTİ SEÇ', 22, 292, 10, COL_CYAN, 'left', COL_SHADOW);
      if (isNoble) {
        drawText(ctx, '★ = KURALA UYGUN', 338, 292, 9, COL_GOLD, 'right', COL_SHADOW);
      } else if (priv && priv.isFake) {
        drawText(ctx, 'TAHMİN ET & BLÖF YAP', 338, 292, 9, COL_PINK, 'right', COL_SHADOW);
      }

      // 4 Mask Gesture Cards (2x2)
      for (var s = 0; s < SIGNALS.length; s++) {
        var sg = SIGNALS[s];
        var sr = getSignalRect(s);
        var sSelected = (state.selectedSignal === sg.id);
        var sRuleMatch = isNoble && priv.validSignals && priv.validSignals.indexOf(sg.id) >= 0;

        var sBg = sSelected ? '#2E2359' : sg.dark;
        var sBrd = sSelected ? '#FFFFFF' : (sRuleMatch ? sg.hex : COL_BORDER);
        drawBox(ctx, sr.x, sr.y, sr.w, sr.h, sBg, sBrd, COL_SHADOW);

        // Left icon well
        drawBox(ctx, sr.x + 8, sr.y + 9, 40, 40, '#100A1F', sSelected ? '#FFFFFF' : sg.hex, null);
        drawSprite(ctx, sg.sprite, sr.x + 28, sr.y + 29, 2.5);

        // Text
        drawText(ctx, sg.label, sr.x + 56, sr.y + 22, 11, sSelected ? '#FFFFFF' : sg.hex, 'left', COL_SHADOW);
        drawText(ctx, sg.sub, sr.x + 56, sr.y + 40, 9, sSelected ? '#E6E0FF' : COL_MUTED, 'left', COL_SHADOW);

        // Rule hint / check on right
        if (sSelected) {
          drawBox(ctx, sr.x + sr.w - 28, sr.y + 18, 20, 22, COL_MINT, '#0B0714', null);
          drawText(ctx, '✓', sr.x + sr.w - 18, sr.y + 29, 11, '#0B0714', 'center', null);
        } else if (sRuleMatch) {
          drawText(ctx, '★', sr.x + sr.w - 16, sr.y + 29, 12, COL_GOLD, 'center', COL_SHADOW);
        }
      }

      // Lock / Confirm Button
      var canLock = Boolean(state.selectedFloor && state.selectedSignal) && !state.localLocked;
      var btnFill = '#221A3B';
      var btnBorder = COL_BORDER;
      var btnText = 'ÖNCE PİST VE JEST SEÇ';
      var btnTextCol = COL_MUTED;

      if (state.localLocked) {
        var lf = getFloorById(state.selectedFloor);
        var ls = getSignalById(state.selectedSignal);
        btnFill = '#12382D';
        btnBorder = COL_MINT;
        btnText = '✓ KİLİTLENDİ: ' + lf.label + ' · ' + ls.label;
        btnTextCol = COL_MINT;
      } else if (canLock) {
        var pulseOn = (Math.floor(state.elapsed * 4) % 2 === 0);
        btnFill = pulseOn ? '#0D5E45' : '#127355';
        btnBorder = pulseOn ? COL_MINT : COL_GOLD;
        btnText = 'SAHNEYE ÇIK & KİLİTLE!';
        btnTextCol = '#FFFFFF';
      }

      drawBox(ctx, LOCK_BTN_RECT.x, LOCK_BTN_RECT.y, LOCK_BTN_RECT.w, LOCK_BTN_RECT.h, btnFill, btnBorder, COL_SHADOW);
      drawText(ctx, btnText, 180, LOCK_BTN_RECT.y + LOCK_BTN_RECT.h / 2, 12, btnTextCol, 'center', COL_SHADOW);
    }

    function drawVoteAndRevealPhase(ctx) {
      var isReveal = (state.phase === 'reveal' && state.reveal);
      var voteCnt = countKeys(state.votedIds);

      if (isReveal) {
        var caught = state.reveal.caught;
        drawText(
          ctx,
          caught ? 'SAHTE MASKE YAKALANDI!' : 'SAHTE MASKE KAÇTI! (+35)',
          180,
          169,
          11,
          caught ? COL_MINT : COL_PINK,
          'center',
          COL_SHADOW
        );
      } else {
        drawText(ctx, 'BALO SALONU · SAHTE MASKE KİM?', 22, 169, 9, COL_GOLD, 'left', COL_SHADOW);
        drawText(ctx, 'OY ' + voteCnt + '/' + players.length, 338, 169, 10, COL_PINK, 'right', COL_SHADOW);
      }

      // 2x2 Ballroom Dancer Cards
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var r = getPlayerCardRect(i);
        var seatCol = getPlayerColor(p, i);
        var isMe = (p.id === localId);
        var ch = state.publicChoices[p.id] || { floorId: 'gold', signalId: 'bow' };
        var fl = getFloorById(ch.floorId);
        var sg = getSignalById(ch.signalId);

        var isMyVote = (state.localVoteTarget === p.id);
        var isFakeRevealed = isReveal && (state.reveal.fakeMaskId === p.id);

        var cardFill = COL_CARD;
        var cardBorder = COL_BORDER;

        if (isReveal) {
          if (isFakeRevealed) {
            var pulseFake = (Math.floor(state.elapsed * 6) % 2 === 0);
            cardFill = '#421026';
            cardBorder = pulseFake ? COL_PINK : COL_GOLD;
          } else {
            cardFill = '#191C3B';
            cardBorder = (state.reveal.deltas && state.reveal.deltas[p.id] > 0) ? COL_MINT : COL_BORDER;
          }
        } else {
          if (isMyVote) {
            cardFill = '#3B152C';
            cardBorder = COL_PINK;
          } else if (isMe) {
            cardFill = '#1B1A38';
            cardBorder = COL_BORDER_SOFT;
          }
        }

        drawBox(ctx, r.x, r.y, r.w, r.h, cardFill, cardBorder, COL_SHADOW);

        // Top seat accent bar
        ctx.fillStyle = seatCol;
        ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, 3);

        // Player Avatar (ALWAYS p.avatarId!)
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, r.x + 26, r.y + 28, 30);
        }

        // Player Name & Role/Self badge
        drawText(ctx, shortName(p), r.x + 48, r.y + 21, 11, '#FFFFFF', 'left', COL_SHADOW);

        if (isReveal) {
          var roleText = isFakeRevealed ? 'SAHTE MASKE!' : 'ASİLZADE';
          var roleCol = isFakeRevealed ? COL_PINK : COL_MINT;
          drawText(ctx, roleText, r.x + 48, r.y + 36, 9, roleCol, 'left', COL_SHADOW);
        } else if (isMe) {
          drawText(ctx, 'SEN (OYLANMAZ)', r.x + 48, r.y + 36, 8, COL_CYAN, 'left', COL_SHADOW);
        } else if (isMyVote) {
          drawText(ctx, '★ OYLADIN!', r.x + 48, r.y + 36, 9, COL_PINK, 'left', COL_SHADOW);
        } else {
          drawText(ctx, state.localVoteTarget ? 'DAVETLİ' : 'OYLAMAK İÇİN BAS', r.x + 48, r.y + 36, 8, COL_MUTED, 'left', COL_SHADOW);
        }

        // Floor badge pill (y: r.y + 48 .. r.y + 74)
        var floorOk = isReveal ? (ch.floorId === state.reveal.validFloor) : null;
        drawBox(ctx, r.x + 8, r.y + 48, r.w - 16, 26, fl.dark, fl.hex, null);
        drawSprite(ctx, fl.sprite, r.x + 22, r.y + 61, 1.5);
        drawText(ctx, fl.full, r.x + 36, r.y + 61, 9, fl.hex, 'left', COL_SHADOW);
        if (isReveal) {
          drawText(ctx, floorOk ? '✓' : '✗', r.x + r.w - 16, r.y + 61, 11, floorOk ? COL_MINT : COL_PINK, 'center', COL_SHADOW);
        }

        // Gesture badge pill (y: r.y + 78 .. r.y + 104)
        var sigOk = isReveal ? (state.reveal.validSignals.indexOf(ch.signalId) >= 0) : null;
        drawBox(ctx, r.x + 8, r.y + 78, r.w - 16, 26, sg.dark, sg.hex, null);
        drawSprite(ctx, sg.sprite, r.x + 22, r.y + 91, 1.5);
        drawText(ctx, sg.label, r.x + 36, r.y + 91, 9, sg.hex, 'left', COL_SHADOW);
        if (isReveal) {
          drawText(ctx, sigOk ? '✓' : '✗', r.x + r.w - 16, r.y + 91, 11, sigOk ? COL_MINT : COL_PINK, 'center', COL_SHADOW);
        }

        // Bottom strip of card (y: r.y + 114, 12px from bottom)
        if (isReveal) {
          var vCount = (state.reveal.voteCounts && state.reveal.voteCounts[p.id]) ? state.reveal.voteCounts[p.id] : 0;
          var pDelta = (state.reveal.deltas && state.reveal.deltas[p.id]) ? state.reveal.deltas[p.id] : 0;
          drawText(ctx, vCount + ' OY', r.x + 14, r.y + 114, 9, vCount > 0 ? COL_GOLD : COL_MUTED, 'left', COL_SHADOW);

          // Colored voter pips next to vote count
          var pipX = r.x + 52;
          for (var vi = 0; vi < players.length; vi++) {
            var vp = players[vi];
            if (state.reveal.votes && state.reveal.votes[vp.id] === p.id) {
              ctx.fillStyle = getPlayerColor(vp, vi);
              ctx.fillRect(pipX, r.y + 110, 8, 8);
              ctx.strokeStyle = '#0B0714';
              ctx.lineWidth = 1;
              ctx.strokeRect(pipX, r.y + 110, 8, 8);
              pipX += 11;
            }
          }

          var deltaStr = pDelta > 0 ? ('+' + pDelta) : '+0';
          var deltaCol = pDelta >= SCORE_FAKE_ESCAPE ? COL_GOLD : (pDelta > 0 ? COL_MINT : COL_MUTED);
          drawText(ctx, deltaStr, r.x + r.w - 12, r.y + 114, 10, deltaCol, 'right', COL_SHADOW);
        } else {
          // Show subtle ready/voted indicator for that dancer
          var hasVoted = Boolean(state.votedIds[p.id]);
          drawText(
            ctx,
            hasVoted ? '✓ OYLADI' : 'DÜŞÜNÜYOR...',
            r.x + r.w / 2,
            r.y + 114,
            8,
            hasVoted ? COL_CYAN : COL_MUTED,
            'center',
            COL_SHADOW
          );
        }
      }

      // Stage footer strip
      var footFill = '#1A1233';
      var footBorder = COL_BORDER;
      var footText = 'KURAL DIŞI PİST VEYA JEST YAPAN KARTA BAS!';
      var footCol = COL_GOLD;

      if (isReveal) {
        var fakePlayer = findPlayer(state.reveal.fakeMaskId);
        footFill = state.reveal.caught ? '#103329' : '#3B1022';
        footBorder = state.reveal.caught ? COL_MINT : COL_PINK;
        footText = 'SAHTE MASKE: ' + shortName(fakePlayer) + '  ·  ' +
          (state.round + 1 < TOTAL_ROUNDS ? 'SONRAKİ TUR...' : 'MAÇ BİTİYOR...');
        footCol = '#FFFFFF';
      } else if (state.localVoteTarget) {
        var votedP = findPlayer(state.localVoteTarget);
        footFill = '#30142C';
        footBorder = COL_PINK;
        footText = 'OYUN: ' + shortName(votedP) + ' · DİĞER OYLAR BEKLENİYOR';
        footCol = '#FFB8CF';
      }

      drawBox(ctx, FOOTER_STRIP_RECT.x, FOOTER_STRIP_RECT.y, FOOTER_STRIP_RECT.w, FOOTER_STRIP_RECT.h, footFill, footBorder, COL_SHADOW);
      drawText(ctx, footText, 180, FOOTER_STRIP_RECT.y + FOOTER_STRIP_RECT.h / 2, 10, footCol, 'center', COL_SHADOW);
    }

    function drawScoreboard(ctx) {
      // Find leader score for crown highlight
      var topScore = 0;
      for (var k = 0; k < players.length; k++) {
        var sc = Math.round(Number(players[k].score) || 0);
        if (sc > topScore) topScore = sc;
      }

      for (var i = 0; i < players.length && i < 4; i++) {
        var p = players[i];
        var sx = SCORE_START_X + i * SCORE_STEP_X;
        var sy = SCORE_Y;
        var seatCol = getPlayerColor(p, i);
        var isMe = (p.id === localId);
        var score = Math.round(Number(p.score) || 0);
        var isLeader = (topScore > 0 && score === topScore);

        var cardBg = isMe ? '#231A45' : COL_CARD_DARK;
        var cardBrd = isMe ? seatCol : (isLeader ? COL_GOLD : COL_BORDER);
        drawBox(ctx, sx, sy, SCORE_W, SCORE_H, cardBg, cardBrd, COL_SHADOW);

        // Seat top bar
        ctx.fillStyle = seatCol;
        ctx.fillRect(sx + 4, sy + 4, SCORE_W - 8, 3);

        // Crown / Self tag
        if (isLeader) {
          drawText(ctx, '★', sx + SCORE_W - 12, sy + 16, 10, COL_GOLD, 'center', COL_SHADOW);
        }
        if (isMe) {
          drawText(ctx, 'SEN', sx + 16, sy + 16, 8, seatCol, 'center', COL_SHADOW);
        }

        // Player Avatar (ALWAYS p.avatarId!)
        if (api && typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, sx + SCORE_W / 2, sy + 38, 34);
        }

        // Truncated Name
        drawText(ctx, shortName(p), sx + SCORE_W / 2, sy + 68, 10, '#FFFFFF', 'center', COL_SHADOW);

        // Live Score
        drawText(ctx, String(score), sx + SCORE_W / 2, sy + 86, 14, COL_GOLD, 'center', COL_SHADOW);

        // Bottom live status badge (y: sy + 101, 11px -> use sy + 100 -> 12px from bottom 626)
        var statusTxt = '';
        var statusCol = COL_MUTED;
        if (state.phase === 'signal') {
          var sub = Boolean(state.submittedIds[p.id]);
          statusTxt = sub ? '✓ HAZIR' : 'SEÇİYOR';
          statusCol = sub ? COL_MINT : COL_MUTED;
        } else if (state.phase === 'vote') {
          var vtd = Boolean(state.votedIds[p.id]);
          statusTxt = vtd ? '✓ OYLADI' : 'OYLUYOR';
          statusCol = vtd ? COL_CYAN : COL_MUTED;
        } else if (state.phase === 'reveal' && state.reveal) {
          var d = (state.reveal.deltas && state.reveal.deltas[p.id]) ? state.reveal.deltas[p.id] : 0;
          statusTxt = d > 0 ? ('+' + d + ' PT') : (state.reveal.fakeMaskId === p.id ? 'YAKALANDI' : '+0');
          statusCol = d >= SCORE_FAKE_ESCAPE ? COL_GOLD : (d > 0 ? COL_MINT : COL_PINK);
        }
        drawText(ctx, statusTxt, sx + SCORE_W / 2, sy + 100, 8, statusCol, 'center', COL_SHADOW);
      }
    }

    function drawToastAndFlash(ctx) {
      if (state.toastTimer > 0 && state.toastText) {
        var tw = 246;
        var th = 32;
        var tx = Math.round((LOGICAL_W - tw) / 2);
        var ty = 406;
        drawBox(ctx, tx, ty, tw, th, '#180B24', state.toastColor, COL_SHADOW);
        drawText(ctx, state.toastText, 180, ty + th / 2, 10, state.toastColor, 'center', COL_SHADOW);
      }

      if (state.phaseFlash > 0) {
        ctx.save();
        ctx.globalAlpha = state.phaseFlash * 0.22;
        ctx.fillStyle = (state.phase === 'vote') ? COL_PINK : (state.phase === 'reveal' ? COL_GOLD : COL_CYAN);
        ctx.fillRect(10, 10, 340, 498);
        ctx.restore();
      }
    }

    function render(ctx) {
      if (!ctx) return;
      ctx.save();
      drawBackground(ctx);
      drawTopBanner(ctx);
      drawSecretPanel(ctx);
      drawStageBackdrop(ctx);

      if (state.phase === 'signal') {
        drawSignalPhase(ctx);
      } else {
        drawVoteAndRevealPhase(ctx);
      }

      drawScoreboard(ctx);
      drawToastAndFlash(ctx);
      ctx.restore();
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
