/* Lemon Interactive - Social Box
 * Mini Game 39: Kimlik Kontrolu (Blof - Gizli Bilgi & Sinir Gisesi)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'kimlik-kontrolu';
  var GAME_NUMBER = '39';
  var GAME_TITLE = 'Kimlik Kontrolü';
  var GAME_GENRE = 'Blöf';
  var GAME_CATEGORY = 'Blöf';
  var GAME_DURATION = 55;
  var GAME_ACCENT = '#00F0FF';
  var GAME_RULE = 'Gizli pasaportunla 2 doğru 1 yalan beyan ver! Kaçakçıyı oyla ya da sız!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  // Match pacing: 4 turn-based border control rounds with fast-advance when all players lock in
  var TOTAL_ROUNDS = 4;
  var DECLARE_DURATION = 16.0;
  var VOTE_DURATION = 18.0;
  var STAMP_DURATION = 4.0;
  var FAST_ADVANCE_BUFFER = 0.7;

  // Scoring contract
  var SCORE_CORRECT_VOTE = 25;
  var SCORE_SMUGGLER_ESCAPE = 35;
  var SCORE_SMUGGLER_CAUGHT = 0;

  // Layout coordinates (strictly inside x:[10..350], y:[8..630])
  var TOP_X = 10;
  var TOP_Y = 10;
  var TOP_W = 340;
  var TOP_H = 58;

  var RULE_X = 10;
  var RULE_Y = 74;
  var RULE_W = 340;
  var RULE_H = 48;

  var PRIVATE_X = 10;
  var PRIVATE_Y = 128;
  var PRIVATE_W = 340;
  var PRIVATE_H = 62;

  var DESK_X = 10;
  var DESK_Y = 196;
  var DESK_W = 340;
  var DESK_H = 312;

  // Phase 1: 3 large statement cards
  var STMT_X = 20;
  var STMT_Y = 226;
  var STMT_W = 320;
  var STMT_H = 76;
  var STMT_GAP = 8;

  // Phase 2 & 3: 2x2 grid of 4 player passport cards
  var VOTE_X = 20;
  var VOTE_Y = 226;
  var VOTE_W = 156;
  var VOTE_H = 120;
  var VOTE_GAP_X = 8;
  var VOTE_GAP_Y = 8;

  // Bottom 4-player live scoreboard (y:514..626, w:82, h:112, x:10 + i*86)
  var SCORE_Y = 514;
  var SCORE_W = 82;
  var SCORE_H = 112;
  var SCORE_START_X = 10;
  var SCORE_STEP_X = 86;

  var FALLBACK_COLORS = ['#FFE600', '#00F0FF', '#FF3366', '#00FF9D'];

  // Border checkpoint gates
  var GATE_NAMES = [
    'GİŞE-01: NEON GEÇİDİ',
    'GİŞE-02: LİMON SINIRI',
    'GİŞE-03: PİKSEL GÜMRÜK',
    'GİŞE-04: KUZEY HATTI'
  ];

  // Declaration titles to give cards distinct border-booth flavor
  var DECLARE_TITLES = [
    'TURİST GEÇİŞİ',
    'RESMİ GÖREV',
    'HIZLI TRANSİT',
    'TİCARET VİZESİ',
    'DİPLOMATİK HAT',
    'ÖZEL İZİN'
  ];

  // Passport colors
  var COLORS = [
    { id: 'mavi', label: 'MAVİ', hex: '#00F0FF', dark: '#0B3A52', border: '#5CEEFF' },
    { id: 'sari', label: 'SARI', hex: '#FFE600', dark: '#4A3F08', border: '#FFF275' },
    { id: 'yesil', label: 'YEŞİL', hex: '#00FF9D', dark: '#0B4530', border: '#75FFC7' },
    { id: 'mor', label: 'MOR', hex: '#B366FF', dark: '#351854', border: '#D4A6FF' }
  ];

  // Passport regions
  var REGIONS = [
    { id: 'kuzey', label: 'KUZEY', arrow: '↑', hex: '#00F0FF' },
    { id: 'guney', label: 'GÜNEY', arrow: '↓', hex: '#FF9933' },
    { id: 'dogu', label: 'DOĞU', arrow: '→', hex: '#00FF9D' },
    { id: 'bati', label: 'BATI', arrow: '←', hex: '#B366FF' }
  ];

  // Passport seals with custom 12x12 pixel art sprites
  var SEALS = [
    {
      id: 'yildiz',
      label: 'YILDIZ',
      hex: '#FFE600',
      rows: [
        '.....KK.....',
        '....KYYK....',
        '....KHYK....',
        '.KKKYYYYKKK.',
        'KYYYHYYYYYYK',
        '.KYYYYYYYYK.',
        '..KYYYYYYK..',
        '..KYYKKYYK..',
        '.KYYK..KYYK.',
        '.KAK....KAK.',
        '..KK....KK..',
        '............'
      ]
    },
    {
      id: 'tac',
      label: 'TAÇ',
      hex: '#FF9933',
      rows: [
        '............',
        '.KK..KK..KK.',
        'KYYKKYYKKYYK',
        'KHYKKHYKKHYK',
        'KYYYKYYYKYYK',
        'KYYYYYYYYYYK',
        'KYRYYCCYYRYK',
        'KYYYYYYYYYYK',
        'KOOOOOOOOOOK',
        '.KKKKKKKKKK.',
        '............',
        '............'
      ]
    },
    {
      id: 'kalkan',
      label: 'KALKAN',
      hex: '#00FF9D',
      rows: [
        '..KKKKKKKK..',
        '.KGGGGGGGGK.',
        'KGHHGGGGGGGK',
        'KGGGGCGGGGGK',
        'KGGGCCCGGGGK',
        'KGGGGCGGGGGK',
        'KGGGGGGGGGGK',
        '.KGGFFFFGGK.',
        '..KGGFFGGK..',
        '...KGGGGK...',
        '....KGGK....',
        '.....KK.....'
      ]
    },
    {
      id: 'ay',
      label: 'AY',
      hex: '#C8D6FF',
      rows: [
        '....KKKKK...',
        '..KKWWWWKK..',
        '.KWHWWSSKK..',
        '.KWWWWKK....',
        'KWWWWK......',
        'KWWWWK......',
        'KWWWWK......',
        '.KWWWWKK....',
        '.KWWSSSSKK..',
        '..KKSSSSKK..',
        '....KKKKK...',
        '............'
      ]
    }
  ];

  // Small lock icon sprite (10x10) for private screen badge
  var LOCK_ROWS = [
    '...KKKK...',
    '..KCCCCK..',
    '..KC..CK..',
    '.KKKKKKKK.',
    'KYYYYYYYYK',
    'KYYHKKYYYK',
    'KYYYKYYYYK',
    'KYYYKYYYYK',
    'KOOOOOOOOK',
    '.KKKKKKKK.'
  ];

  // Shared pixel sprite palette
  var SPRITE_PAL = {
    K: '#0B0C18',
    Y: '#FFE600',
    H: '#FFFFFF',
    A: '#CC9900',
    O: '#FF9933',
    R: '#FF3366',
    C: '#00F0FF',
    G: '#00FF9D',
    F: '#00A86B',
    W: '#F4F6FF',
    S: '#8D9AC7'
  };

  // Safe helpers bound to window.LemonBox with fallbacks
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
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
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
    ctx.font = '900 ' + px + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), x + 2, y + 2);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawSprite(ctx, rows, x, y, pixelSize) {
    var s = pixelSize || 1;
    var ox = Math.round(x);
    var oy = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.' || ch === ' ') continue;
        var col = SPRITE_PAL[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }
  }

  function findById(list, id) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0];
  }

  function pickOther(list, excludeId, rng) {
    var pool = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== excludeId) pool.push(list[i]);
    }
    if (!pool.length) return list[0];
    return pool[Math.floor(rng() * pool.length)];
  }

  function shuffleArray(arr, rng) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function countMismatches(stmt, rule) {
    if (!stmt || !rule) return 0;
    var m = 0;
    if (stmt.colorId !== rule.colorId) m += 1;
    if (stmt.regionId !== rule.regionId) m += 1;
    if (stmt.sealId !== rule.sealId) m += 1;
    return m;
  }

  function countKeys(obj) {
    var n = 0;
    for (var k in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k]) n++;
    }
    return n;
  }

  function createGame(api) {
    var players = api.players || [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    // Public game state (synced to all clients; NEVER holds secret roles/passports before stamp!)
    var state = {
      started: false,
      ended: false,
      round: 1,
      phase: 'waiting', // 'waiting' | 'declare' | 'vote' | 'stamp'
      phaseTimer: 0,
      phaseDuration: DECLARE_DURATION,
      rule: {
        colorId: 'mavi',
        regionId: 'kuzey',
        sealId: 'yildiz',
        gateName: GATE_NAMES[0]
      },
      submittedIds: {}, // playerId -> true (during declare phase)
      publicStatements: {}, // playerId -> { title, colorId, regionId, sealId } (populated in vote & stamp)
      votedIds: {}, // playerId -> true (during vote phase)
      reveal: null, // populated ONLY in stamp phase: { smugglerId, smugglerPassport, smugglerCaught, votes, voteCounts, scoreDeltas }
      animTime: 0,
      phaseFlash: 0,
      stampAnim: 0,
      secretFlash: 0,
      lastTickSec: -1,
      hoverIdx: -1,
      localStmtChoice: null,
      localVoteChoice: null
    };

    // Private screen state for LOCAL player ONLY (updated solely via onPrivateData)
    var localSecret = null; // { round, isSmuggler, passport, statements }

    // Host-only confidential state (NEVER broadcast until stamp!)
    var hostSecret = {
      lastSmugglerId: null,
      lastRule: null,
      smugglerId: null,
      playerPassports: {}, // playerId -> passport obj (Host memory only)
      playerStatements: {}, // playerId -> [stmt0, stmt1, stmt2] (Host memory only)
      chosenStatements: {}, // playerId -> chosen stmt obj (live during declare)
      submitOrder: [], // order of playerIds who submitted
      votes: {}, // voterId -> targetId (live during vote)
      botTimers: {}, // botId -> seconds remaining
      fastAdvanceArmed: false,
      usedGateIdx: []
    };

    function getPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getPlayerIndex(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return i;
      }
      return -1;
    }

    function getPlayerColor(p, idx) {
      return (p && p.color) || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
    }

    function getStatementCardRect(idx) {
      return {
        x: STMT_X,
        y: STMT_Y + idx * (STMT_H + STMT_GAP),
        w: STMT_W,
        h: STMT_H
      };
    }

    function getVoteCardRect(idx) {
      var col = idx % 2;
      var row = Math.floor(idx / 2);
      return {
        x: VOTE_X + col * (VOTE_W + VOTE_GAP_X),
        y: VOTE_Y + row * (VOTE_H + VOTE_GAP_Y),
        w: VOTE_W,
        h: VOTE_H
      };
    }

    function broadcastPublicState() {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      var payload = {
        round: state.round,
        phase: state.phase,
        phaseTimer: Number(state.phaseTimer.toFixed(2)),
        phaseDuration: state.phaseDuration,
        rule: {
          colorId: state.rule.colorId,
          regionId: state.rule.regionId,
          sealId: state.rule.sealId,
          gateName: state.rule.gateName
        },
        submittedIds: state.submittedIds,
        publicStatements: state.phase === 'declare' ? {} : state.publicStatements,
        votedIds: state.votedIds,
        reveal: state.phase === 'stamp' ? state.reveal : null
      };
      api.broadcastPublic(payload);
    }

    function makeSerial(prefix) {
      var num = 1000 + Math.floor(rng() * 8999);
      return prefix + '-' + num;
    }

    function buildRoundRule() {
      var prev = hostSecret.lastRule;
      var chosenColor = COLORS[Math.floor(rng() * COLORS.length)];
      var chosenRegion = REGIONS[Math.floor(rng() * REGIONS.length)];
      var chosenSeal = SEALS[Math.floor(rng() * SEALS.length)];

      // Ensure Round 2 changes at least 2 traits so players actively re-check the rule
      if (prev) {
        chosenColor = pickOther(COLORS, prev.colorId, rng);
        chosenRegion = pickOther(REGIONS, prev.regionId, rng);
        if (rng() < 0.75) {
          chosenSeal = pickOther(SEALS, prev.sealId, rng);
        }
      }

      var gatePool = [];
      for (var g = 0; g < GATE_NAMES.length; g++) {
        if (hostSecret.usedGateIdx.indexOf(g) < 0) gatePool.push(g);
      }
      var gIdx = gatePool.length ? gatePool[Math.floor(rng() * gatePool.length)] : Math.floor(rng() * GATE_NAMES.length);
      hostSecret.usedGateIdx.push(gIdx);

      return {
        colorId: chosenColor.id,
        regionId: chosenRegion.id,
        sealId: chosenSeal.id,
        gateName: GATE_NAMES[gIdx]
      };
    }

    function buildPlayerStatements(isSmuggler, passport, rule) {
      var titles = shuffleArray(DECLARE_TITLES, rng);
      var list = [];

      if (!isSmuggler) {
        // YOLCU: 2 true/valid statements (3/3 rule match) + 1 contradictory trap statement (2/3 match, 1 mismatch)
        var sTrue1 = {
          id: 'st_t1',
          title: titles[0],
          colorId: rule.colorId,
          regionId: rule.regionId,
          sealId: rule.sealId,
          kind: 'true',
          mismatchCount: 0
        };
        var sTrue2 = {
          id: 'st_t2',
          title: titles[1],
          colorId: rule.colorId,
          regionId: rule.regionId,
          sealId: rule.sealId,
          kind: 'true',
          mismatchCount: 0
        };

        // Pick 1 attribute to contradict the border rule
        var badAttr = Math.floor(rng() * 3);
        var cColor = badAttr === 0 ? pickOther(COLORS, rule.colorId, rng).id : rule.colorId;
        var cRegion = badAttr === 1 ? pickOther(REGIONS, rule.regionId, rng).id : rule.regionId;
        var cSeal = badAttr === 2 ? pickOther(SEALS, rule.sealId, rng).id : rule.sealId;

        var sContra = {
          id: 'st_c1',
          title: titles[2],
          colorId: cColor,
          regionId: cRegion,
          sealId: cSeal,
          kind: 'contradict',
          mismatchCount: 1
        };

        list = shuffleArray([sTrue1, sTrue2, sContra], rng);
      } else {
        // KAÇAKÇI: Forged passport has 1 valid trait & 2 forged traits.
        // 1) Convincing Bluff ('bluff'): overrides 1 forged trait to match rule -> 2/3 match, only 1 subtle mismatch!
        // 2) Honest to forged passport ('passport_a'): matches own forged passport -> 1/3 match, 2 mismatches!
        // 3) Risky forged statement ('passport_b'): 2 or 3 mismatches!
        var forgedAttrs = [];
        if (passport.colorId !== rule.colorId) forgedAttrs.push('color');
        if (passport.regionId !== rule.regionId) forgedAttrs.push('region');
        if (passport.sealId !== rule.sealId) forgedAttrs.push('seal');

        // Prefer keeping seal or region as the single subtle mismatch on the bluff (color is easiest to spot)
        var keepMismatchAttr = forgedAttrs[0];
        if (forgedAttrs.indexOf('seal') >= 0 && rng() < 0.65) {
          keepMismatchAttr = 'seal';
        } else if (forgedAttrs.indexOf('region') >= 0 && rng() < 0.6) {
          keepMismatchAttr = 'region';
        }

        var bColor = keepMismatchAttr === 'color' ? passport.colorId : rule.colorId;
        var bRegion = keepMismatchAttr === 'region' ? passport.regionId : rule.regionId;
        var bSeal = keepMismatchAttr === 'seal' ? passport.sealId : rule.sealId;

        var sBluff = {
          id: 'st_bluff',
          title: titles[0],
          colorId: bColor,
          regionId: bRegion,
          sealId: bSeal,
          kind: 'bluff',
          mismatchCount: countMismatches({ colorId: bColor, regionId: bRegion, sealId: bSeal }, rule)
        };

        var sPass1 = {
          id: 'st_pass1',
          title: titles[1],
          colorId: passport.colorId,
          regionId: passport.regionId,
          sealId: passport.sealId,
          kind: 'passport',
          mismatchCount: countMismatches(passport, rule)
        };

        // 3rd statement: contradicts all 3 traits (or alt forged combo)
        var rColor = passport.colorId !== rule.colorId ? passport.colorId : pickOther(COLORS, rule.colorId, rng).id;
        var rRegion = passport.regionId !== rule.regionId ? passport.regionId : pickOther(REGIONS, rule.regionId, rng).id;
        var rSeal = passport.sealId !== rule.sealId ? passport.sealId : pickOther(SEALS, rule.sealId, rng).id;

        var sPass2 = {
          id: 'st_pass2',
          title: titles[2],
          colorId: rColor,
          regionId: rRegion,
          sealId: rSeal,
          kind: 'passport',
          mismatchCount: countMismatches({ colorId: rColor, regionId: rRegion, sealId: rSeal }, rule)
        };

        list = shuffleArray([sBluff, sPass1, sPass2], rng);
      }

      return list;
    }

    // Host: generate round secrets and send privately per player via api.sendPrivate
    function hostStartRound(roundNum) {
      if (!isHost) return;

      state.round = roundNum;
      if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
      state.phase = 'declare';
      state.phaseDuration = DECLARE_DURATION;
      state.phaseTimer = DECLARE_DURATION;
      state.submittedIds = {};
      state.publicStatements = {};
      state.votedIds = {};
      state.reveal = null;
      state.phaseFlash = 1.0;
      state.stampAnim = 0;
      state.lastTickSec = -1;
      state.localStmtChoice = null;
      state.localVoteChoice = null;

      hostSecret.playerPassports = {};
      hostSecret.playerStatements = {};
      hostSecret.chosenStatements = {};
      hostSecret.submitOrder = [];
      hostSecret.votes = {};
      hostSecret.botTimers = {};
      hostSecret.fastAdvanceArmed = false;

      var rule = buildRoundRule();
      state.rule = rule;
      hostSecret.lastRule = rule;

      // Pick 1 Smuggler (avoid repeating last round's smuggler when possible)
      var candPool = [];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id !== hostSecret.lastSmugglerId) {
          candPool.push(players[i]);
        }
      }
      if (!candPool.length) candPool = players.slice();
      var chosenSmuggler = candPool[Math.floor(rng() * candPool.length)];
      hostSecret.smugglerId = chosenSmuggler ? chosenSmuggler.id : null;
      hostSecret.lastSmugglerId = hostSecret.smugglerId;

      // Build each player's individual secret passport & 3 statements, then send privately
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        var isSmug = pl.id === hostSecret.smugglerId;
        var passport;

        if (!isSmug) {
          passport = {
            colorId: rule.colorId,
            regionId: rule.regionId,
            sealId: rule.sealId,
            serial: makeSerial('TR'),
            valid: true
          };
        } else {
          // 1 matching trait + 2 forged traits
          var validSlot = Math.floor(rng() * 3);
          passport = {
            colorId: validSlot === 0 ? rule.colorId : pickOther(COLORS, rule.colorId, rng).id,
            regionId: validSlot === 1 ? rule.regionId : pickOther(REGIONS, rule.regionId, rng).id,
            sealId: validSlot === 2 ? rule.sealId : pickOther(SEALS, rule.sealId, rng).id,
            serial: makeSerial('FX'),
            valid: false
          };
        }

        var stmts = buildPlayerStatements(isSmug, passport, rule);
        hostSecret.playerPassports[pl.id] = passport;
        hostSecret.playerStatements[pl.id] = stmts;

        // Send private secret ONCE per player (app.js routes locally to Host, privately via PeerJS to guests, and ignores bot IDs)
        if (typeof api.sendPrivate === 'function') {
          api.sendPrivate(pl.id, {
            round: roundNum,
            isSmuggler: isSmug,
            passport: {
              colorId: passport.colorId,
              regionId: passport.regionId,
              sealId: passport.sealId,
              serial: passport.serial,
              valid: passport.valid
            },
            statements: stmts.map(function (st) {
              return {
                id: st.id,
                title: st.title,
                colorId: st.colorId,
                regionId: st.regionId,
                sealId: st.sealId,
                kind: st.kind,
                mismatchCount: st.mismatchCount
              };
            })
          });
        }
        if (pl.isBot) {
          // Schedule smart bot submission delay
          var diff = pl.difficulty || 'normal';
          if (diff === 'hard') {
            hostSecret.botTimers[pl.id] = 1.4 + rng() * 2.1;
          } else if (diff === 'normal') {
            hostSecret.botTimers[pl.id] = 1.8 + rng() * 2.7;
          } else {
            hostSecret.botTimers[pl.id] = 2.2 + rng() * 3.1;
          }
        }
      }

      if (api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
      broadcastPublicState();
    }

    // Smart Bot Decision Logic — Phase 1 (Statement Selection)
    function hostPickBotStatement(bot) {
      var stmts = hostSecret.playerStatements[bot.id] || [];
      if (!stmts.length) return null;

      var diff = bot.difficulty || 'normal';
      var isBotSmuggler = bot.id === hostSecret.smugglerId;

      if (!isBotSmuggler) {
        var validList = [];
        var trapList = [];
        for (var i = 0; i < stmts.length; i++) {
          if (stmts[i].mismatchCount === 0) validList.push(stmts[i]);
          else trapList.push(stmts[i]);
        }
        // Hard always truthful, normal mostly truthful, easy sometimes slips (dalgınlık)
        var truthfulChance = diff === 'hard' ? 1.0 : (diff === 'normal' ? 0.90 : 0.66);
        if (validList.length && (rng() < truthfulChance || !trapList.length)) {
          return validList[Math.floor(rng() * validList.length)];
        }
        if (trapList.length) {
          return trapList[Math.floor(rng() * trapList.length)];
        }
        return stmts[0];
      } else {
        // Smuggler bot sorts by fewest mismatches against border rule (most convincing bluff first)
        var sorted = stmts.slice().sort(function (a, b) {
          return a.mismatchCount - b.mismatchCount;
        });
        var bestBluffChance = diff === 'hard' ? 0.95 : (diff === 'normal' ? 0.82 : 0.56);
        if (rng() < bestBluffChance) {
          return sorted[0];
        }
        return sorted[Math.min(sorted.length - 1, 1 + Math.floor(rng() * (sorted.length - 1)))];
      }
    }

    // Smart Bot Decision Logic — Phase 2 (Suspicion & Voting)
    function hostPickBotVote(bot) {
      var diff = bot.difficulty || 'normal';
      var isBotSmuggler = bot.id === hostSecret.smugglerId;
      var rule = state.rule;

      var bestTarget = null;
      var bestScore = -9999;

      for (var i = 0; i < players.length; i++) {
        var cand = players[i];
        if (cand.id === bot.id) continue; // Never vote for self

        var stmt = state.publicStatements[cand.id];
        var colorBad = stmt && stmt.colorId !== rule.colorId ? 1 : 0;
        var regionBad = stmt && stmt.regionId !== rule.regionId ? 1 : 0;
        var sealBad = stmt && stmt.sealId !== rule.sealId ? 1 : 0;
        var totalBad = colorBad + regionBad + sealBad;

        var suspicion = 0;

        if (!isBotSmuggler) {
          if (diff === 'hard') {
            // Hard bots thoroughly check all 3 attributes against border rule
            suspicion += colorBad * 48 + regionBad * 45 + sealBad * 42;
            if (hostSecret.submitOrder.length && hostSecret.submitOrder[hostSecret.submitOrder.length - 1] === cand.id) {
              suspicion += 8;
            }
            suspicion += rng() * 14;
          } else if (diff === 'normal') {
            // Normal bots spot color & region well, seal slightly less reliably
            suspicion += colorBad * 42 + regionBad * 34 + sealBad * 26;
            suspicion += rng() * 28;
          } else {
            // Easy bots catch glaring multi-mismatches, can be fooled by subtle 1-trait bluffs
            suspicion += totalBad * 24;
            suspicion += rng() * 48;
          }
        } else {
          // Smuggler bot deflects blame onto any traveler who slipped up, or splits votes smartly
          suspicion += totalBad * 55;
          if (hostSecret.submitOrder.length && hostSecret.submitOrder[hostSecret.submitOrder.length - 1] === cand.id) {
            suspicion += 12;
          }
          suspicion += rng() * (diff === 'hard' ? 18 : 34);
        }

        if (suspicion > bestScore) {
          bestScore = suspicion;
          bestTarget = cand.id;
        }
      }

      return bestTarget;
    }

    function hostRecordDeclaration(playerId, statementId) {
      if (!isHost || state.phase !== 'declare') return;
      if (hostSecret.chosenStatements[playerId]) return;

      var pool = hostSecret.playerStatements[playerId] || [];
      var found = null;
      for (var i = 0; i < pool.length; i++) {
        if (pool[i].id === statementId) {
          found = pool[i];
          break;
        }
      }
      if (!found) return;

      hostSecret.chosenStatements[playerId] = found;
      hostSecret.submitOrder.push(playerId);
      state.submittedIds[playerId] = true;

      if (playerId === localId) {
        state.localStmtChoice = found.id;
      }

      if (countKeys(state.submittedIds) >= players.length && !hostSecret.fastAdvanceArmed) {
        hostSecret.fastAdvanceArmed = true;
        if (state.phaseTimer > FAST_ADVANCE_BUFFER) {
          state.phaseTimer = FAST_ADVANCE_BUFFER;
        }
      }

      broadcastPublicState();
    }

    function hostEnterVotePhase() {
      if (!isHost) return;

      // Auto-assign declaration for anyone who timed out
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!hostSecret.chosenStatements[pl.id]) {
          var pool = hostSecret.playerStatements[pl.id] || [];
          var pick = pl.isBot ? hostPickBotStatement(pl) : (pool.length ? pool[Math.floor(rng() * pool.length)] : null);
          if (pick) {
            hostSecret.chosenStatements[pl.id] = pick;
            hostSecret.submitOrder.push(pl.id);
            state.submittedIds[pl.id] = true;
            if (pl.id === localId) state.localStmtChoice = pick.id;
          }
        }
      }

      state.phase = 'vote';
      state.phaseDuration = VOTE_DURATION;
      state.phaseTimer = VOTE_DURATION;
      state.publicStatements = {};

      // Publish ONLY public declaration traits (strip kind, mismatchCount, isSmuggler, passport!)
      for (var p = 0; p < players.length; p++) {
        var pid = players[p].id;
        var st = hostSecret.chosenStatements[pid];
        if (st) {
          state.publicStatements[pid] = {
            title: st.title,
            colorId: st.colorId,
            regionId: st.regionId,
            sealId: st.sealId
          };
        }
      }

      state.votedIds = {};
      state.localVoteChoice = null;
      state.phaseFlash = 1.0;
      state.lastTickSec = -1;
      hostSecret.votes = {};
      hostSecret.botTimers = {};
      hostSecret.fastAdvanceArmed = false;

      // Schedule smart bot vote delays
      for (var b = 0; b < players.length; b++) {
        var bp = players[b];
        if (!bp.isBot) continue;
        var diff = bp.difficulty || 'normal';
        if (diff === 'hard') {
          hostSecret.botTimers[bp.id] = 1.9 + rng() * 2.0;
        } else if (diff === 'normal') {
          hostSecret.botTimers[bp.id] = 2.3 + rng() * 2.6;
        } else {
          hostSecret.botTimers[bp.id] = 2.6 + rng() * 3.0;
        }
      }

      if (api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
      broadcastPublicState();
    }

    function hostRecordVote(voterId, targetId) {
      if (!isHost || state.phase !== 'vote') return;
      if (hostSecret.votes[voterId]) return;
      if (!targetId || targetId === voterId) return;
      if (!getPlayer(targetId)) return;

      hostSecret.votes[voterId] = targetId;
      state.votedIds[voterId] = true;

      if (voterId === localId) {
        state.localVoteChoice = targetId;
      }

      if (countKeys(state.votedIds) >= players.length && !hostSecret.fastAdvanceArmed) {
        hostSecret.fastAdvanceArmed = true;
        if (state.phaseTimer > FAST_ADVANCE_BUFFER) {
          state.phaseTimer = FAST_ADVANCE_BUFFER;
        }
      }

      broadcastPublicState();
    }

    function hostEnterStampPhase() {
      if (!isHost) return;

      // Ensure any pending bots cast their vote before tally
      for (var b = 0; b < players.length; b++) {
        var bp = players[b];
        if (bp.isBot && !hostSecret.votes[bp.id]) {
          var bPick = hostPickBotVote(bp);
          if (bPick) {
            hostSecret.votes[bp.id] = bPick;
            state.votedIds[bp.id] = true;
          }
        }
      }

      // Tally votes
      var voteCounts = {};
      for (var i = 0; i < players.length; i++) {
        voteCounts[players[i].id] = 0;
      }
      for (var vid in hostSecret.votes) {
        if (Object.prototype.hasOwnProperty.call(hostSecret.votes, vid)) {
          var tid = hostSecret.votes[vid];
          if (typeof voteCounts[tid] === 'number') {
            voteCounts[tid] += 1;
          }
        }
      }

      var smugId = hostSecret.smugglerId;
      var smugVotes = voteCounts[smugId] || 0;
      var maxOtherVotes = 0;
      for (var m = 0; m < players.length; m++) {
        var pid = players[m].id;
        if (pid !== smugId && (voteCounts[pid] || 0) > maxOtherVotes) {
          maxOtherVotes = voteCounts[pid];
        }
      }

      // Smuggler caught if strictly most votes (or >=1 in 2-player room)
      var smugglerCaught = players.length <= 2
        ? (smugVotes >= 1)
        : (smugVotes > 0 && smugVotes > maxOtherVotes);

      // Compute & apply scores
      var scoreDeltas = {};
      for (var s = 0; s < players.length; s++) {
        var pl = players[s];
        var delta = 0;
        if (pl.id === smugId) {
          delta = smugglerCaught ? SCORE_SMUGGLER_CAUGHT : SCORE_SMUGGLER_ESCAPE;
        } else if (smugglerCaught && hostSecret.votes[pl.id] === smugId) {
          delta = SCORE_CORRECT_VOTE;
        }
        scoreDeltas[pl.id] = delta;
        if (delta !== 0 && typeof api.addScore === 'function') {
          api.addScore(pl.id, delta);
        }
      }

      var votesCopy = {};
      for (var vk in hostSecret.votes) {
        if (Object.prototype.hasOwnProperty.call(hostSecret.votes, vk)) {
          votesCopy[vk] = hostSecret.votes[vk];
        }
      }

      var smugPass = hostSecret.playerPassports[smugId] || null;
      state.phase = 'stamp';
      state.phaseDuration = STAMP_DURATION;
      state.phaseTimer = STAMP_DURATION;
      state.phaseFlash = 1.0;
      state.stampAnim = 1.0;
      state.lastTickSec = -1;
      state.reveal = {
        smugglerId: smugId,
        smugglerPassport: smugPass ? {
          colorId: smugPass.colorId,
          regionId: smugPass.regionId,
          sealId: smugPass.sealId,
          serial: smugPass.serial
        } : null,
        smugglerCaught: smugglerCaught,
        votes: votesCopy,
        voteCounts: voteCounts,
        scoreDeltas: scoreDeltas
      };

      triggerStampJuice(state.reveal);
      broadcastPublicState();
    }

    function triggerStampJuice(rev) {
      if (!rev) return;
      var smugIdx = getPlayerIndex(rev.smugglerId);
      var smugRect = smugIdx >= 0 ? getVoteCardRect(smugIdx) : { x: 100, y: 280, w: 156, h: 120 };
      var cx = smugRect.x + smugRect.w / 2;
      var cy = smugRect.y + smugRect.h / 2;

      if (typeof api.shake === 'function') api.shake(10);

      if (rev.smugglerCaught) {
        if (typeof api.burst === 'function') api.burst(cx, cy, '#00FF9D', 18);
        if (typeof api.popup === 'function') api.popup(cx, cy - 12, 'YAKALANDI!', '#00FF9D');
        if (api.sfx) {
          if (localId === rev.smugglerId && typeof api.sfx.bad === 'function') api.sfx.bad();
          else if (typeof api.sfx.good === 'function') api.sfx.good();
        }
      } else {
        if (typeof api.burst === 'function') api.burst(cx, cy, '#FFE600', 20);
        if (typeof api.popup === 'function') api.popup(cx, cy - 12, 'SIZDI! +35', '#FFE600');
        if (api.sfx) {
          if (localId === rev.smugglerId && typeof api.sfx.win === 'function') api.sfx.win();
          else if (typeof api.sfx.bad === 'function') api.sfx.bad();
        }
      }

      // Score popups on bottom scoreboard cards
      for (var i = 0; i < players.length; i++) {
        var pid = players[i].id;
        var d = rev.scoreDeltas ? rev.scoreDeltas[pid] : 0;
        if (d > 0 && typeof api.popup === 'function') {
          var sx = SCORE_START_X + i * SCORE_STEP_X + SCORE_W / 2;
          api.popup(sx, SCORE_Y - 8, '+' + d, pid === rev.smugglerId ? '#FFE600' : '#00FF9D');
        }
      }
    }

    // Local player actions
    function submitLocalStatement(idx) {
      if (!state.started || state.ended || state.phase !== 'declare') return;
      if (state.localStmtChoice) return;
      if (!localSecret || !Array.isArray(localSecret.statements)) return;
      var st = localSecret.statements[idx];
      if (!st) return;

      state.localStmtChoice = st.id;
      var rect = getStatementCardRect(idx);
      if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      if (typeof api.burst === 'function') api.burst(rect.x + rect.w / 2, rect.y + rect.h / 2, '#00F0FF', 10);
      if (typeof api.popup === 'function') api.popup(rect.x + rect.w / 2, rect.y + 12, 'BEYAN SUNULDU!', '#00F0FF');

      if (isHost) {
        hostRecordDeclaration(localId, st.id);
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'DECLARE', round: state.round, statementId: st.id });
      }
    }

    function submitLocalVote(playerIdx) {
      if (!state.started || state.ended || state.phase !== 'vote') return;
      if (state.localVoteChoice) return;
      var target = players[playerIdx];
      if (!target) return;

      var rect = getVoteCardRect(playerIdx);
      if (target.id === localId) {
        if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
        if (typeof api.popup === 'function') api.popup(rect.x + rect.w / 2, rect.y + 24, 'KENDİNE OY YOK!', '#FF9933');
        return;
      }

      state.localVoteChoice = target.id;
      if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
      if (typeof api.burst === 'function') api.burst(rect.x + rect.w / 2, rect.y + rect.h / 2, '#FF3366', 12);
      if (typeof api.popup === 'function') api.popup(rect.x + rect.w / 2, rect.y + 18, 'OYLANDI!', '#FFE600');

      if (isHost) {
        hostRecordVote(localId, target.id);
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'VOTE', round: state.round, targetId: target.id });
      }
    }

    // Lifecycle methods
    function start() {
      state.started = true;
      state.ended = false;
      if (isHost) {
        hostStartRound(1);
      }
    }

    function update(dt, timeLeft) {
      state.animTime += dt;
      if (state.phaseFlash > 0) state.phaseFlash = Math.max(0, state.phaseFlash - dt * 2.4);
      if (state.secretFlash > 0) state.secretFlash = Math.max(0, state.secretFlash - dt * 1.8);
      if (state.stampAnim > 0) state.stampAnim = Math.max(0, state.stampAnim - dt * 3.6);

      if (!state.started || state.ended) return;

      // Countdown timer
      state.phaseTimer = Math.max(0, state.phaseTimer - dt);

      // Urgent countdown ticks for interactive phases
      if (state.phase === 'declare' || state.phase === 'vote') {
        var ceilSec = Math.ceil(state.phaseTimer);
        if (ceilSec > 0 && ceilSec <= 3 && ceilSec !== state.lastTickSec) {
          state.lastTickSec = ceilSec;
          if (api.sfx && typeof api.sfx.tick === 'function') api.sfx.tick();
        }
      }

      if (!isHost) return;

      // Update smart bot timers
      if (state.phase === 'declare') {
        for (var i = 0; i < players.length; i++) {
          var p = players[i];
          if (!p.isBot || hostSecret.chosenStatements[p.id]) continue;
          if (typeof hostSecret.botTimers[p.id] === 'number') {
            hostSecret.botTimers[p.id] -= dt;
            if (hostSecret.botTimers[p.id] <= 0) {
              var bStmt = hostPickBotStatement(p);
              if (bStmt) hostRecordDeclaration(p.id, bStmt.id);
            }
          }
        }
        if (state.phaseTimer <= 0) {
          hostEnterVotePhase();
        }
      } else if (state.phase === 'vote') {
        for (var j = 0; j < players.length; j++) {
          var vp = players[j];
          if (!vp.isBot || hostSecret.votes[vp.id]) continue;
          if (typeof hostSecret.botTimers[vp.id] === 'number') {
            hostSecret.botTimers[vp.id] -= dt;
            if (hostSecret.botTimers[vp.id] <= 0) {
              var bVote = hostPickBotVote(vp);
              if (bVote) hostRecordVote(vp.id, bVote);
            }
          }
        }
        // Force stamp resolution if round timer expires OR match time is almost out in Round 2
        if (state.phaseTimer <= 0 || (state.round >= TOTAL_ROUNDS && typeof timeLeft === 'number' && timeLeft <= 1.2)) {
          hostEnterStampPhase();
        }
      } else if (state.phase === 'stamp') {
        if (state.phaseTimer <= 0) {
          if (state.round < TOTAL_ROUNDS) {
            hostStartRound(state.round + 1);
          } else {
            state.ended = true;
            if (typeof api.finish === 'function') api.finish();
          }
        }
      }
    }

    function onPointerDown(x, y) {
      if (!state.started || state.ended) return;

      if (state.phase === 'declare') {
        for (var i = 0; i < 3; i++) {
          var r = getStatementCardRect(i);
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            submitLocalStatement(i);
            return;
          }
        }
      } else if (state.phase === 'vote') {
        for (var j = 0; j < players.length; j++) {
          var vr = getVoteCardRect(j);
          if (x >= vr.x && x <= vr.x + vr.w && y >= vr.y && y <= vr.y + vr.h) {
            submitLocalVote(j);
            return;
          }
        }
      }
    }

    function onPointerMove(x, y) {
      var found = -1;
      if (state.phase === 'declare') {
        for (var i = 0; i < 3; i++) {
          var r = getStatementCardRect(i);
          if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
            found = i;
            break;
          }
        }
      } else if (state.phase === 'vote') {
        for (var j = 0; j < players.length; j++) {
          var vr = getVoteCardRect(j);
          if (x >= vr.x && x <= vr.x + vr.w && y >= vr.y && y <= vr.y + vr.h) {
            found = j;
            break;
          }
        }
      }
      state.hoverIdx = found;
    }

    function onPointerUp() {
      state.hoverIdx = -1;
    }

    function onKeyDown(key) {
      if (!state.started || state.ended) return;
      if (state.phase === 'declare') {
        if (key === '1' || key === '2' || key === '3') {
          submitLocalStatement(Number(key) - 1);
        }
      } else if (state.phase === 'vote') {
        if (key === '1' || key === '2' || key === '3' || key === '4') {
          submitLocalVote(Number(key) - 1);
        }
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || typeof action !== 'object') return;
      if (action.round !== state.round) return;
      if (action.type === 'DECLARE') {
        hostRecordDeclaration(playerId, action.statementId);
      } else if (action.type === 'VOTE') {
        hostRecordVote(playerId, action.targetId);
      }
    }

    function onPrivateData(payload) {
      if (!payload || typeof payload !== 'object') return;
      localSecret = {
        round: payload.round || state.round,
        isSmuggler: Boolean(payload.isSmuggler),
        passport: payload.passport || null,
        statements: Array.isArray(payload.statements) ? payload.statements : []
      };
      state.localStmtChoice = null;
      state.secretFlash = 1.0;
    }

    function onPublicData(payload) {
      if (!payload || typeof payload !== 'object') return;
      var prevPhase = state.phase;
      var prevRound = state.round;

      if (typeof payload.round === 'number') state.round = payload.round;
      if (typeof payload.phase === 'string') state.phase = payload.phase;
      if (typeof payload.phaseTimer === 'number') state.phaseTimer = payload.phaseTimer;
      if (typeof payload.phaseDuration === 'number') state.phaseDuration = payload.phaseDuration;
      if (payload.rule && typeof payload.rule === 'object') state.rule = payload.rule;
      if (payload.submittedIds && typeof payload.submittedIds === 'object') state.submittedIds = payload.submittedIds;
      if (payload.publicStatements && typeof payload.publicStatements === 'object') state.publicStatements = payload.publicStatements;
      if (payload.votedIds && typeof payload.votedIds === 'object') state.votedIds = payload.votedIds;
      state.reveal = payload.reveal || null;

      if (state.phase !== prevPhase || state.round !== prevRound) {
        state.phaseFlash = 1.0;
        state.lastTickSec = -1;
        if (state.phase === 'declare') {
          if (typeof api.setTurnInfo === 'function') api.setTurnInfo(state.round, TOTAL_ROUNDS);
          state.localStmtChoice = null;
          state.localVoteChoice = null;
          if (api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
        } else if (state.phase === 'vote') {
          state.localVoteChoice = null;
          if (api.sfx && typeof api.sfx.start === 'function') api.sfx.start();
        } else if (state.phase === 'stamp') {
          state.stampAnim = 1.0;
          triggerStampJuice(state.reveal);
        }
      }
    }

    function destroy() {
      state.ended = true;
    }

    // =========================================================================
    // RENDERING (32-bit Modern Pixel Art — Sınır Gişesi)
    // =========================================================================

    function renderBackground(ctx) {
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle architectural pixel grid
      ctx.fillStyle = '#121428';
      for (var gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (var gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Faint booth spotlight glow behind main desk
      ctx.fillStyle = 'rgba(0, 240, 255, 0.035)';
      ctx.fillRect(14, 196, 332, 312);
    }

    function renderHazardBar(ctx, x, y, w, h) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.fillStyle = '#171A2E';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFE600';
      var step = 14;
      for (var sx = x - h; sx < x + w + h; sx += step) {
        ctx.beginPath();
        ctx.moveTo(sx, y + h);
        ctx.lineTo(sx + 6, y + h);
        ctx.lineTo(sx + 6 + h, y);
        ctx.lineTo(sx + h, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function renderTopBanner(ctx) {
      var borderCol = '#00F0FF';
      var title = 'SINIR GİŞESİ HAZIRLANIYOR';
      var sub = 'GİZLİ PASAPORTLAR DAĞITILIYOR...';

      if (state.phase === 'declare') {
        borderCol = '#00F0FF';
        title = '1. BEYAN SUN';
        sub = state.rule ? state.rule.gateName : GATE_NAMES[0];
      } else if (state.phase === 'vote') {
        borderCol = '#FFE600';
        title = '2. SORGU & OYLAMA';
        sub = 'BEYANLARI SINIR KURALIYLA KARŞILAŞTIR!';
      } else if (state.phase === 'stamp') {
        var caught = state.reveal && state.reveal.smugglerCaught;
        borderCol = caught ? '#00FF9D' : '#FF3366';
        title = '3. DAMGA ZAMANI';
        sub = caught ? 'KAÇAKÇI YAKALANDI!' : 'KAÇAKÇI SINIRDAN SIZDI!';
      }

      drawBox(ctx, TOP_X, TOP_Y, TOP_W, TOP_H, '#161933', borderCol, '#080912');
      renderHazardBar(ctx, TOP_X + 4, TOP_Y + 4, TOP_W - 8, 4);

      // Left round badge
      drawBox(ctx, TOP_X + 8, TOP_Y + 13, 68, 22, '#0E1022', '#3B457A', null);
      drawText(ctx, 'TUR ' + state.round + '/' + TOTAL_ROUNDS, TOP_X + 42, TOP_Y + 24, 9.5, '#FFE600', 'center', '#0B0C18');

      // Center phase title
      drawText(ctx, title, LOGICAL_W / 2, TOP_Y + 24, 13, borderCol, 'center', '#0B0C18');

      // Right countdown timer pill
      var secVal = Math.max(0, Math.ceil(state.phaseTimer));
      var urgent = (state.phase === 'declare' || state.phase === 'vote') && secVal <= 3;
      var timerBorder = urgent ? '#FF3366' : borderCol;
      drawBox(ctx, TOP_X + TOP_W - 60, TOP_Y + 13, 52, 22, urgent ? '#3B0F20' : '#0E1022', timerBorder, null);
      drawText(ctx, state.phase === 'waiting' ? '--' : (secVal + 's'), TOP_X + TOP_W - 34, TOP_Y + 24, 10.5, urgent ? '#FF3366' : '#F4F6FF', 'center', '#0B0C18');

      // Subtitle + progress bar
      drawText(ctx, sub, LOGICAL_W / 2, TOP_Y + 44, 8.5, '#C4CCE8', 'center', '#0B0C18');

      var barX = TOP_X + 10;
      var barY = TOP_Y + 54;
      var barW = TOP_W - 20;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(barX, barY, barW, 5);
      if (state.phase !== 'waiting' && state.phaseDuration > 0) {
        var frac = Math.max(0, Math.min(1, state.phaseTimer / state.phaseDuration));
        ctx.fillStyle = urgent ? '#FF3366' : borderCol;
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * frac), 3);
      }
    }

    function renderBorderRuleStrip(ctx) {
      drawBox(ctx, RULE_X, RULE_Y, RULE_W, RULE_H, '#141730', '#FFE600', '#080912');
      drawText(ctx, 'GEÇERLİ SINIR KURALI', LOGICAL_W / 2, RULE_Y + 13, 9, '#FFE600', 'center', '#0B0C18');

      var rColor = findById(COLORS, state.rule.colorId);
      var rRegion = findById(REGIONS, state.rule.regionId);
      var rSeal = findById(SEALS, state.rule.sealId);

      // 3 crisp rule chips side by side
      var chipY = RULE_Y + 22;
      var chipH = 21;
      var chipW = 104;
      var xs = [RULE_X + 8, RULE_X + 118, RULE_X + 228];

      // Chip 1: Color
      drawBox(ctx, xs[0], chipY, chipW, chipH, rColor.dark, rColor.hex, null);
      ctx.fillStyle = rColor.hex;
      ctx.fillRect(xs[0] + 7, chipY + 6, 9, 9);
      drawText(ctx, rColor.label, xs[0] + 60, chipY + 11, 9.5, rColor.hex, 'center', '#0B0C18');

      // Chip 2: Region
      drawBox(ctx, xs[1], chipY, chipW, chipH, '#101A36', '#00F0FF', null);
      drawText(ctx, rRegion.arrow + ' ' + rRegion.label, xs[1] + chipW / 2, chipY + 11, 9.5, '#F4F6FF', 'center', '#0B0C18');

      // Chip 3: Seal
      drawBox(ctx, xs[2], chipY, chipW, chipH, '#211B38', rSeal.hex, null);
      drawSprite(ctx, rSeal.rows, xs[2] + 7, chipY + 4, 1);
      drawText(ctx, rSeal.label, xs[2] + 60, chipY + 11, 9.5, rSeal.hex, 'center', '#0B0C18');
    }

    function renderMiniPassportBook(ctx, x, y, colorObj, sealObj, isForged) {
      // 34x42 pixel passport booklet
      drawBox(ctx, x, y, 36, 44, colorObj.dark, isForged ? '#FF3366' : colorObj.hex, '#080912');
      // Spine stripe
      ctx.fillStyle = colorObj.hex;
      ctx.fillRect(x + 3, y + 3, 4, 38);
      // Gold corner brackets
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(x + 29, y + 3, 4, 2);
      ctx.fillRect(x + 31, y + 3, 2, 4);
      ctx.fillRect(x + 29, y + 39, 4, 2);
      ctx.fillRect(x + 31, y + 37, 2, 4);
      // Centered mini seal sprite (12x12 at scale 1.5 -> draw 1x at offset)
      drawSprite(ctx, sealObj.rows, x + 14, y + 12, 1);
      // Bottom passport micro-stripe
      ctx.fillStyle = isForged ? '#FF3366' : '#F4F6FF';
      ctx.fillRect(x + 11, y + 31, 18, 2);
      ctx.fillRect(x + 13, y + 35, 14, 2);
    }

    function renderPrivateScreenStrip(ctx) {
      var hasSecret = Boolean(localSecret && localSecret.passport);
      var isSmug = hasSecret && localSecret.isSmuggler;
      var pulse = 0.5 + 0.5 * Math.sin(state.animTime * 6);

      var fillCol = !hasSecret ? '#14172C' : (isSmug ? '#2B1022' : '#0E2426');
      var borderCol = !hasSecret ? '#3E4782' : (isSmug ? (pulse > 0.5 ? '#FF3366' : '#FF6B8A') : '#00FF9D');

      drawBox(ctx, PRIVATE_X, PRIVATE_Y, PRIVATE_W, PRIVATE_H, fillCol, borderCol, '#080912');

      if (!hasSecret) {
        drawSprite(ctx, LOCK_ROWS, PRIVATE_X + 14, PRIVATE_Y + 21, 2);
        drawText(ctx, 'GİZLİ EKRAN • PASAPORT BEKLENİYOR', PRIVATE_X + 188, PRIVATE_Y + 31, 10, '#8E97BF', 'center', '#0B0C18');
        return;
      }

      var pp = localSecret.passport;
      var pColor = findById(COLORS, pp.colorId);
      var pRegion = findById(REGIONS, pp.regionId);
      var pSeal = findById(SEALS, pp.sealId);

      // Left mini passport booklet
      renderMiniPassportBook(ctx, PRIVATE_X + 8, PRIVATE_Y + 9, pColor, pSeal, isSmug);

      // Top row: GİZLİ EKRAN tag + Role + Serial
      ctx.fillStyle = isSmug ? '#FF3366' : '#00F0FF';
      ctx.fillRect(PRIVATE_X + 50, PRIVATE_Y + 9, 78, 16);
      drawText(ctx, 'GİZLİ EKRAN', PRIVATE_X + 89, PRIVATE_Y + 17, 8, '#0B0C18', 'center', null);

      var roleLabel = isSmug ? 'KAÇAKÇI (SAHTE)' : 'YOLCU (GEÇERLİ)';
      var roleCol = isSmug ? '#FF3366' : '#00FF9D';
      drawText(ctx, roleLabel, PRIVATE_X + 206, PRIVATE_Y + 17, 10, roleCol, 'center', '#0B0C18');

      drawText(ctx, pp.serial || 'TR-0000', PRIVATE_X + PRIVATE_W - 10, PRIVATE_Y + 17, 8, '#9AA4CC', 'right', null);

      // Bottom row: Local player's secret passport attributes with vs-rule match indicators
      var cOk = pp.colorId === state.rule.colorId;
      var rOk = pp.regionId === state.rule.regionId;
      var sOk = pp.sealId === state.rule.sealId;

      var rowY = PRIVATE_Y + 41;
      var chipW = 90;
      var startX = PRIVATE_X + 50;

      // Attr 1: Color
      drawBox(ctx, startX, rowY - 10, chipW, 20, '#0D1022', cOk ? '#00FF9D' : '#FF3366', null);
      drawText(ctx, pColor.label + (cOk ? ' ✓' : ' ✗'), startX + chipW / 2, rowY, 8.5, cOk ? pColor.hex : '#FF3366', 'center', '#0B0C18');

      // Attr 2: Region
      drawBox(ctx, startX + 95, rowY - 10, chipW, 20, '#0D1022', rOk ? '#00FF9D' : '#FF3366', null);
      drawText(ctx, pRegion.label + (rOk ? ' ✓' : ' ✗'), startX + 95 + chipW / 2, rowY, 8.5, rOk ? '#F4F6FF' : '#FF3366', 'center', '#0B0C18');

      // Attr 3: Seal
      drawBox(ctx, startX + 190, rowY - 10, chipW, 20, '#0D1022', sOk ? '#00FF9D' : '#FF3366', null);
      drawText(ctx, pSeal.label + (sOk ? ' ✓' : ' ✗'), startX + 190 + chipW / 2, rowY, 8.5, sOk ? pSeal.hex : '#FF3366', 'center', '#0B0C18');

      if (state.secretFlash > 0.05) {
        ctx.fillStyle = 'rgba(255, 255, 255, ' + (state.secretFlash * 0.25).toFixed(3) + ')';
        ctx.fillRect(PRIVATE_X + 3, PRIVATE_Y + 3, PRIVATE_W - 6, PRIVATE_H - 6);
      }
    }

    function renderDeskFrame(ctx) {
      var borderCol = state.phase === 'vote' ? '#FFE600' : (state.phase === 'stamp' ? '#FF3366' : '#31396B');
      drawBox(ctx, DESK_X, DESK_Y, DESK_W, DESK_H, '#12152A', borderCol, '#080912');

      // Decorative checkpoint booth rivets in corners
      ctx.fillStyle = '#3E487F';
      ctx.fillRect(DESK_X + 6, DESK_Y + 6, 4, 4);
      ctx.fillRect(DESK_X + DESK_W - 10, DESK_Y + 6, 4, 4);
      ctx.fillRect(DESK_X + 6, DESK_Y + DESK_H - 10, 4, 4);
      ctx.fillRect(DESK_X + DESK_W - 10, DESK_Y + DESK_H - 10, 4, 4);
    }

    function renderWaitingDesk(ctx) {
      drawText(ctx, 'SINIR KONTROL GİŞESİ', LOGICAL_W / 2, DESK_Y + 40, 14, '#00F0FF', 'center', '#0B0C18');

      // Pixel art checkpoint boom barrier
      var bx = DESK_X + 34;
      var by = DESK_Y + 96;
      var bw = 272;
      drawBox(ctx, bx, by, 26, 76, '#23294D', '#5B67A6', '#080912');
      // Blinking lamp on barrier post
      var blinkOn = Math.floor(state.animTime * 3) % 2 === 0;
      ctx.fillStyle = blinkOn ? '#FF3366' : '#00FF9D';
      ctx.fillRect(bx + 7, by + 10, 12, 10);

      // Striped boom arm
      for (var i = 0; i < 11; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FF3366' : '#F4F6FF';
        ctx.fillRect(bx + 26 + i * 22, by + 22, 22, 12);
      }
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(bx + 26, by + 34, 242, 3);

      // 3 preview seal icons
      drawSprite(ctx, SEALS[0].rows, LOGICAL_W / 2 - 74, DESK_Y + 196, 2);
      drawSprite(ctx, SEALS[1].rows, LOGICAL_W / 2 - 12, DESK_Y + 196, 2);
      drawSprite(ctx, SEALS[2].rows, LOGICAL_W / 2 + 50, DESK_Y + 196, 2);

      drawText(ctx, '1. GİZLİ PASAPORTUNU GÖR & BEYAN SEÇ', LOGICAL_W / 2, DESK_Y + 244, 9.5, '#F4F6FF', 'center', '#0B0C18');
      drawText(ctx, '2. ÇELİŞKİLİ BEYAN VEREN KAÇAKÇIYI OYLA!', LOGICAL_W / 2, DESK_Y + 264, 9.5, '#FFE600', 'center', '#0B0C18');
    }

    function renderDeclarePhaseDesk(ctx) {
      var isSmug = Boolean(localSecret && localSecret.isSmuggler);
      var hasPicked = Boolean(state.localStmtChoice);

      var promptTxt = hasPicked
        ? 'BEYANIN GİŞEYE SUNULDU! DİĞERLERİ BEKLENİYOR...'
        : (isSmug ? 'EN İNANDIRICI BLÖFÜ SEÇ VE GİŞEYE SUN!' : 'SINIR KURALINA UYAN DOĞRU BEYANI SEÇ!');
      var promptCol = hasPicked ? '#00FF9D' : (isSmug ? '#FF3366' : '#FFE600');
      drawText(ctx, promptTxt, LOGICAL_W / 2, DESK_Y + 16, 9, promptCol, 'center', '#0B0C18');

      var stmts = (localSecret && Array.isArray(localSecret.statements)) ? localSecret.statements : [];

      for (var i = 0; i < 3; i++) {
        var r = getStatementCardRect(i);
        var st = stmts[i];

        if (!st) {
          drawBox(ctx, r.x, r.y, r.w, r.h, '#161932', '#2E3563', '#080912');
          drawText(ctx, 'BEYAN YÜKLENİYOR...', r.x + r.w / 2, r.y + r.h / 2, 10, '#6F78A6', 'center', null);
          continue;
        }

        var isPicked = state.localStmtChoice === st.id;
        var isHover = !hasPicked && state.hoverIdx === i;
        var dimmed = hasPicked && !isPicked;

        var fillCol = isPicked ? '#13302E' : (isHover ? '#242A52' : (dimmed ? '#111324' : '#1B1F3D'));
        var borderCol = isPicked ? '#00FF9D' : (isHover ? '#FFE600' : (dimmed ? '#282E52' : '#4C5794'));

        drawBox(ctx, r.x, r.y, r.w, r.h, fillCol, borderCol, '#080912');

        // Top row inside card: Key badge + Title + Right badge
        ctx.fillStyle = isPicked ? '#00FF9D' : '#2A315E';
        ctx.fillRect(r.x + 8, r.y + 8, 20, 18);
        drawText(ctx, String(i + 1), r.x + 18, r.y + 17, 10, isPicked ? '#0B0C18' : '#FFE600', 'center', null);

        drawText(ctx, st.title, r.x + 36, r.y + 17, 10.5, dimmed ? '#6B749E' : '#F4F6FF', 'left', '#0B0C18');

        // Right badge
        if (isPicked) {
          ctx.fillStyle = '#00FF9D';
          ctx.fillRect(r.x + r.w - 76, r.y + 8, 68, 18);
          drawText(ctx, 'SUNULDU ✓', r.x + r.w - 42, r.y + 17, 8.5, '#0B0C18', 'center', null);
        } else if (isSmug && st.kind === 'bluff') {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(r.x + r.w - 74, r.y + 8, 66, 18);
          drawText(ctx, 'BLÖF KART', r.x + r.w - 41, r.y + 17, 8, '#0B0C18', 'center', null);
        } else if (isSmug) {
          ctx.fillStyle = '#3B182C';
          ctx.fillRect(r.x + r.w - 74, r.y + 8, 66, 18);
          drawText(ctx, 'SAHTE BELGE', r.x + r.w - 41, r.y + 17, 7.5, '#FF85A2', 'center', null);
        } else if (!hasPicked) {
          drawText(ctx, 'SEÇ ▸', r.x + r.w - 14, r.y + 17, 9, isHover ? '#FFE600' : '#00F0FF', 'right', null);
        }

        // Bottom row inside card: 3 crisp attribute chips
        var cObj = findById(COLORS, st.colorId);
        var regObj = findById(REGIONS, st.regionId);
        var sealObj = findById(SEALS, st.sealId);

        var cy = r.y + 34;
        var ch = 32;
        var cw = 96;
        var cxs = [r.x + 8, r.x + 112, r.x + 216];

        // Color chip
        drawBox(ctx, cxs[0], cy, cw, ch, dimmed ? '#0D0F1E' : cObj.dark, dimmed ? '#2E3454' : cObj.hex, null);
        ctx.fillStyle = cObj.hex;
        ctx.fillRect(cxs[0] + 8, cy + 10, 12, 12);
        drawText(ctx, cObj.label, cxs[0] + 58, cy + 16, 10, dimmed ? '#6F779E' : cObj.hex, 'center', '#0B0C18');

        // Region chip
        drawBox(ctx, cxs[1], cy, cw, ch, dimmed ? '#0D0F1E' : '#111C38', dimmed ? '#2E3454' : '#00F0FF', null);
        drawText(ctx, regObj.arrow + ' ' + regObj.label, cxs[1] + cw / 2, cy + 16, 10, dimmed ? '#6F779E' : '#F4F6FF', 'center', '#0B0C18');

        // Seal chip
        drawBox(ctx, cxs[2], cy, cw, ch, dimmed ? '#0D0F1E' : '#1E1838', dimmed ? '#2E3454' : sealObj.hex, null);
        drawSprite(ctx, sealObj.rows, cxs[2] + 8, cy + 10, 1);
        drawText(ctx, sealObj.label, cxs[2] + 58, cy + 16, 9.5, dimmed ? '#6F779E' : sealObj.hex, 'center', '#0B0C18');
      }

      // Desk footer bar
      var footY = DESK_Y + DESK_H - 30;
      drawBox(ctx, DESK_X + 8, footY, DESK_W - 16, 22, '#0E1022', '#2E3663', null);
      var subCount = countKeys(state.submittedIds);
      drawText(ctx, 'SUNULAN BEYAN: ' + subCount + '/' + players.length + ' • DOKUN VEYA 1-2-3', LOGICAL_W / 2, footY + 11, 8.5, '#00F0FF', 'center', '#0B0C18');
    }

    function renderRubberStamp(ctx, cx, cy, label, color, scale) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.18);
      ctx.scale(scale, scale);

      var w = 112;
      var h = 28;
      ctx.fillStyle = 'rgba(11, 12, 24, 0.86)';
      ctx.fillRect(-w / 2, -h / 2, w, h);

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(-w / 2, -h / 2, w, h);
      ctx.lineWidth = 1;
      ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);

      drawText(ctx, label, 0, 1, 12, color, 'center', '#0B0C18');
      ctx.restore();
    }

    function renderVoteOrStampDesk(ctx) {
      var isStamp = state.phase === 'stamp' && Boolean(state.reveal);
      var rev = state.reveal;

      // Desk top prompt
      var topTxt = '';
      var topCol = '#FFE600';
      if (isStamp && rev) {
        topTxt = rev.smugglerCaught
          ? 'KAÇAKÇI YAKALANDI! DOĞRU OYLAR +25 PUAN'
          : 'KAÇAKÇI SIZDI! KAÇAKÇI +35 PUAN ALDI';
        topCol = rev.smugglerCaught ? '#00FF9D' : '#FF3366';
      } else if (state.localVoteChoice) {
        topTxt = 'OYUN KİLİTLENDİ! DİĞER OYLAR BEKLENİYOR...';
        topCol = '#00F0FF';
      } else {
        topTxt = 'KAÇAKÇI KİM? ŞÜPHELİ PASAPORTA DOKUN!';
        topCol = '#FFE600';
      }
      drawText(ctx, topTxt, LOGICAL_W / 2, DESK_Y + 16, 9, topCol, 'center', '#0B0C18');

      // 2x2 grid of 4 player passport dossiers
      for (var i = 0; i < 4; i++) {
        var r = getVoteCardRect(i);
        var pl = players[i];

        if (!pl) {
          drawBox(ctx, r.x, r.y, r.w, r.h, '#0F1121', '#252B4A', '#080912');
          drawText(ctx, 'KAPALI GİŞE', r.x + r.w / 2, r.y + r.h / 2, 10, '#49527A', 'center', null);
          continue;
        }

        var isSelf = pl.id === localId;
        var isVotedTarget = state.localVoteChoice === pl.id;
        var isHover = !isStamp && !state.localVoteChoice && !isSelf && state.hoverIdx === i;
        var isSmugCard = isStamp && rev && rev.smugglerId === pl.id;
        var stmt = state.publicStatements[pl.id] || null;

        var fillCol = '#181C38';
        var borderCol = getPlayerColor(pl, i);

        if (isStamp) {
          if (isSmugCard) {
            fillCol = '#311022';
            borderCol = rev.smugglerCaught ? '#FF3366' : '#FFE600';
          } else {
            fillCol = '#12222A';
            borderCol = '#00FF9D';
          }
        } else {
          if (isVotedTarget) {
            fillCol = '#2E142B';
            borderCol = '#FF3366';
          } else if (isHover) {
            fillCol = '#252B54';
            borderCol = '#FFE600';
          } else if (isSelf) {
            fillCol = '#151932';
            borderCol = '#00F0FF';
          }
        }

        drawBox(ctx, r.x, r.y, r.w, r.h, fillCol, borderCol, '#080912');

        // Header row: Avatar + Name + Badge
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, r.x + 7, r.y + 7, 22);
        }
        drawText(ctx, pl.name.slice(0, 7), r.x + 34, r.y + 18, 10, isSmugCard ? '#FF3366' : '#F4F6FF', 'left', '#0B0C18');

        if (isStamp) {
          ctx.fillStyle = isSmugCard ? '#FF3366' : '#00FF9D';
          ctx.fillRect(r.x + r.w - 56, r.y + 8, 49, 16);
          drawText(ctx, isSmugCard ? 'KAÇAKÇI' : 'YOLCU', r.x + r.w - 31, r.y + 16, 7.5, '#0B0C18', 'center', null);
        } else if (isSelf) {
          ctx.fillStyle = '#1E2D52';
          ctx.fillRect(r.x + r.w - 34, r.y + 8, 27, 16);
          drawText(ctx, 'SEN', r.x + r.w - 20, r.y + 16, 8, '#00F0FF', 'center', null);
        } else {
          ctx.fillStyle = '#242A4F';
          ctx.fillRect(r.x + r.w - 22, r.y + 8, 15, 16);
          drawText(ctx, String(i + 1), r.x + r.w - 14, r.y + 16, 8, '#A9B2D9', 'center', null);
        }

        // Middle dossier: 3 declared traits (compared against Border Rule!)
        var bodyX = r.x + 7;
        var bodyW = r.w - 14;
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(bodyX, r.y + 33, bodyW, 56);

        if (stmt) {
          var cObj = findById(COLORS, stmt.colorId);
          var regObj = findById(REGIONS, stmt.regionId);
          var sealObj = findById(SEALS, stmt.sealId);

          var cOk = stmt.colorId === state.rule.colorId;
          var rOk = stmt.regionId === state.rule.regionId;
          var sOk = stmt.sealId === state.rule.sealId;

          // Row 1: Color
          ctx.fillStyle = cObj.hex;
          ctx.fillRect(bodyX + 6, r.y + 38, 9, 9);
          drawText(ctx, 'RENK: ' + cObj.label, bodyX + 20, r.y + 43, 8.5, cObj.hex, 'left', '#0B0C18');
          if (isStamp) {
            drawText(ctx, cOk ? '✓' : '✗', bodyX + bodyW - 10, r.y + 43, 10, cOk ? '#00FF9D' : '#FF3366', 'center', '#0B0C18');
          }

          // Row 2: Region
          drawText(ctx, regObj.arrow + ' BÖLGE: ' + regObj.label, bodyX + 6, r.y + 61, 8.5, '#F4F6FF', 'left', '#0B0C18');
          if (isStamp) {
            drawText(ctx, rOk ? '✓' : '✗', bodyX + bodyW - 10, r.y + 61, 10, rOk ? '#00FF9D' : '#FF3366', 'center', '#0B0C18');
          }

          // Row 3: Seal
          drawSprite(ctx, sealObj.rows, bodyX + 5, r.y + 73, 1);
          drawText(ctx, 'MÜHÜR: ' + sealObj.label, bodyX + 20, r.y + 79, 8.5, sealObj.hex, 'left', '#0B0C18');
          if (isStamp) {
            drawText(ctx, sOk ? '✓' : '✗', bodyX + bodyW - 10, r.y + 79, 10, sOk ? '#00FF9D' : '#FF3366', 'center', '#0B0C18');
          }
        } else {
          drawText(ctx, 'BEYAN YOK', r.x + r.w / 2, r.y + 61, 9, '#6C749C', 'center', null);
        }

        // Footer inside card (y: cardY + 94..114, center at +104 -> 16px above bottom!)
        if (isStamp && rev) {
          var vCount = (rev.voteCounts && rev.voteCounts[pl.id]) || 0;
          var sDelta = (rev.scoreDeltas && rev.scoreDeltas[pl.id]) || 0;

          ctx.fillStyle = '#0D0F20';
          ctx.fillRect(r.x + 7, r.y + 93, r.w - 14, 20);
          drawText(ctx, vCount + ' OY', r.x + 34, r.y + 103, 9, vCount > 0 ? '#FFE600' : '#7B84AC', 'center', '#0B0C18');

          var pTxt = sDelta > 0 ? ('+' + sDelta + ' PUAN') : '0 PUAN';
          var pCol = sDelta > 0 ? (isSmugCard ? '#FFE600' : '#00FF9D') : '#7B84AC';
          drawText(ctx, pTxt, r.x + 108, r.y + 103, 9, pCol, 'center', '#0B0C18');

          // Animated rubber stamp slam on smuggler card (and subtle ONAY on travelers)
          var stampScale = 1 + state.stampAnim * 0.9;
          if (isSmugCard) {
            renderRubberStamp(
              ctx,
              r.x + r.w / 2,
              r.y + 62,
              rev.smugglerCaught ? 'YAKALANDI!' : 'SIZDI! +35',
              rev.smugglerCaught ? '#FF3366' : '#FFE600',
              stampScale
            );
          }
        } else {
          // Voting controls inside card footer
          if (isSelf) {
            drawText(ctx, 'SENİN BEYANIN', r.x + r.w / 2, r.y + 103, 8.5, '#7A83AC', 'center', null);
          } else if (isVotedTarget) {
            drawBox(ctx, r.x + 12, r.y + 92, r.w - 24, 22, '#FF3366', '#FFE600', null);
            drawText(ctx, 'OYUN BU! ★', r.x + r.w / 2, r.y + 103, 9.5, '#FFFFFF', 'center', '#0B0C18');
          } else if (state.localVoteChoice) {
            var hasVoted = Boolean(state.votedIds[pl.id]);
            drawText(ctx, hasVoted ? 'OY KULLANDI ✓' : 'İNCELİYOR...', r.x + r.w / 2, r.y + 103, 8.5, hasVoted ? '#00F0FF' : '#7A83AC', 'center', null);
          } else {
            drawBox(ctx, r.x + 14, r.y + 92, r.w - 28, 22, isHover ? '#36264E' : '#22284D', '#FFE600', null);
            drawText(ctx, 'ŞÜPHELİ OYLA!', r.x + r.w / 2, r.y + 103, 9, '#FFE600', 'center', '#0B0C18');
          }
        }
      }

      // Subtle animated UV scanner line during voting phase
      if (state.phase === 'vote') {
        var scanFrac = (state.animTime * 0.42) % 1;
        var scanY = VOTE_Y + Math.round(scanFrac * (VOTE_H * 2 + VOTE_GAP_Y));
        ctx.fillStyle = 'rgba(0, 240, 255, 0.22)';
        ctx.fillRect(DESK_X + 10, scanY, DESK_W - 20, 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.06)';
        ctx.fillRect(DESK_X + 10, scanY - 6, DESK_W - 20, 12);
      }

      // Desk bottom bar
      var footY = DESK_Y + DESK_H - 30;
      drawBox(ctx, DESK_X + 8, footY, DESK_W - 16, 22, '#0E1022', '#2E3663', null);
      if (isStamp) {
        var nextTxt = state.round < TOTAL_ROUNDS ? ((state.round + 1) + '. SINIR TURU HAZIRLANIYOR...') : 'FİNAL PUANLAR HESAPLANIYOR...';
        drawText(ctx, nextTxt, LOGICAL_W / 2, footY + 11, 8.5, '#FFE600', 'center', '#0B0C18');
      } else {
        var vTotal = countKeys(state.votedIds);
        drawText(ctx, 'OYLAR: ' + vTotal + '/' + players.length + ' • YAKALA +25 • SIZ +35', LOGICAL_W / 2, footY + 11, 8.5, '#00F0FF', 'center', '#0B0C18');
      }
    }

    function renderScoreboard(ctx) {
      var isStamp = state.phase === 'stamp' && Boolean(state.reveal);
      var rev = state.reveal;

      for (var i = 0; i < 4; i++) {
        var sx = SCORE_START_X + i * SCORE_STEP_X;
        var sy = SCORE_Y;
        var pl = players[i];

        if (!pl) {
          drawBox(ctx, sx, sy, SCORE_W, SCORE_H, '#101222', '#252A47', '#080912');
          drawText(ctx, 'BOŞ', sx + SCORE_W / 2, sy + SCORE_H / 2, 11, '#48507A', 'center', null);
          continue;
        }

        var pCol = getPlayerColor(pl, i);
        var isLocal = pl.id === localId;
        var isSmugRev = isStamp && rev && rev.smugglerId === pl.id;
        var cardBorder = isSmugRev ? (rev.smugglerCaught ? '#FF3366' : '#FFE600') : (isLocal ? '#FFE600' : pCol);
        var cardFill = isSmugRev ? '#2E1122' : (isLocal ? '#1E2242' : '#161932');

        drawBox(ctx, sx, sy, SCORE_W, SCORE_H, cardFill, cardBorder, '#080912');

        // Top seat accent bar
        ctx.fillStyle = cardBorder;
        ctx.fillRect(sx + 3, sy + 3, SCORE_W - 6, 4);

        // Player avatar (32x32 centered)
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, sx + Math.round((SCORE_W - 32) / 2), sy + 12, 32);
        }

        // Truncated player name (<= 7 chars)
        drawText(ctx, pl.name.slice(0, 7), sx + SCORE_W / 2, sy + 56, 9.5, isLocal ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

        // Live score
        drawText(ctx, String(pl.score || 0), sx + SCORE_W / 2, sy + 76, 15, '#FFE600', 'center', '#0B0C18');

        // Bottom live status tag (14px above bottom edge 626)
        var tagTxt = 'HAZIR';
        var tagCol = '#8E97BF';

        if (state.phase === 'waiting') {
          tagTxt = isLocal ? 'SEN' : 'HAZIR';
          tagCol = isLocal ? '#00F0FF' : '#8E97BF';
        } else if (state.phase === 'declare') {
          tagTxt = state.submittedIds[pl.id] ? 'SUNDU ✓' : 'SEÇİYOR';
          tagCol = state.submittedIds[pl.id] ? '#00FF9D' : '#8E97BF';
        } else if (state.phase === 'vote') {
          tagTxt = state.votedIds[pl.id] ? 'OYLADI ✓' : 'SORGUDA';
          tagCol = state.votedIds[pl.id] ? '#00F0FF' : '#8E97BF';
        } else if (isStamp && rev) {
          var delta = (rev.scoreDeltas && rev.scoreDeltas[pl.id]) || 0;
          if (isSmugRev) {
            tagTxt = rev.smugglerCaught ? 'YAKALANDI' : 'SIZDI +35';
            tagCol = rev.smugglerCaught ? '#FF3366' : '#FFE600';
          } else if (delta > 0) {
            tagTxt = '+' + delta + ' P';
            tagCol = '#00FF9D';
          } else {
            tagTxt = 'YOLCU';
            tagCol = '#8E97BF';
          }
        }

        drawText(ctx, tagTxt, sx + SCORE_W / 2, sy + 98, 8.5, tagCol, 'center', '#0B0C18');
      }
    }

    function render(ctx) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;

      renderBackground(ctx);
      renderTopBanner(ctx);
      renderBorderRuleStrip(ctx);
      renderPrivateScreenStrip(ctx);
      renderDeskFrame(ctx);

      if (state.phase === 'waiting') {
        renderWaitingDesk(ctx);
      } else if (state.phase === 'declare') {
        renderDeclarePhaseDesk(ctx);
      } else {
        renderVoteOrStampDesk(ctx);
      }

      renderScoreboard(ctx);

      if (state.phaseFlash > 0.02) {
        ctx.fillStyle = state.phase === 'stamp'
          ? 'rgba(255, 51, 102, ' + (state.phaseFlash * 0.16).toFixed(3) + ')'
          : 'rgba(0, 240, 255, ' + (state.phaseFlash * 0.12).toFixed(3) + ')';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      }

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
      destroy: destroy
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
      turnBased: true,
      totalRounds: 4,
      accent: GAME_ACCENT,
      ruleText: GAME_RULE,
      create: createGame
    });
  }
})();
