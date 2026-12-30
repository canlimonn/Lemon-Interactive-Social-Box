/* Lemon Interactive - Social Box | Mini-Game #24: Piksel Karikatür */
(function () {
  'use strict';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;
  var GRID_SIZE = 8;
  var CELL_COUNT = 64;
  var TOTAL_ROUNDS = 4;
  var DRAW_DURATION = 25.0;
  var REVEAL_DURATION = 3.2;
  var WRONG_COOLDOWN = 2.4;
  var RANK_POINTS = [30, 20, 12];
  var DRAWER_BONUS = 20;

  var PALETTE = [
    null,
    { id: 1, name: 'SARI', hex: '#FFE600', dark: '#B39E00' },
    { id: 2, name: 'KIRMIZI', hex: '#FF3366', dark: '#A81C40' },
    { id: 3, name: 'TURKUAZ', hex: '#00F0FF', dark: '#0099A8' },
    { id: 4, name: 'YEŞİL', hex: '#00FF9D', dark: '#00A364' }
  ];

  var CONCEPTS = [
    {
      id: 'kedi',
      word: 'KEDİ',
      rows: [
        '11....11',
        '121..121',
        '11111111',
        '13111131',
        '11122111',
        '21111112',
        '.111111.',
        '..1111..'
      ]
    },
    {
      id: 'elma',
      word: 'ELMA',
      rows: [
        '....144.',
        '...144..',
        '.222222.',
        '22122222',
        '22222222',
        '22222222',
        '.222222.',
        '..22.22.'
      ]
    },
    {
      id: 'roket',
      word: 'ROKET',
      rows: [
        '...22...',
        '..2222..',
        '..3333..',
        '..3113..',
        '.233332.',
        '22333322',
        '..1221..',
        '...11...'
      ]
    },
    {
      id: 'kalp',
      word: 'KALP',
      rows: [
        '........',
        '.22..22.',
        '21222222',
        '22222222',
        '22222222',
        '.222222.',
        '..2222..',
        '...22...'
      ]
    },
    {
      id: 'ev',
      word: 'EV',
      rows: [
        '...22...',
        '..2222..',
        '.222222.',
        '22222222',
        '.111111.',
        '.131121.',
        '.111121.',
        '44444444'
      ]
    },
    {
      id: 'gunes',
      word: 'GÜNEŞ',
      rows: [
        '1..11..1',
        '.1....1.',
        '..1111..',
        '1.1221.1',
        '1.1221.1',
        '..1111..',
        '.1....1.',
        '1..11..1'
      ]
    },
    {
      id: 'balik',
      word: 'BALIK',
      rows: [
        '........',
        '...44...',
        '..3333..',
        '3.33133.',
        '33333333',
        '3.33333.',
        '..3333..',
        '...44...'
      ]
    },
    {
      id: 'tac',
      word: 'TAÇ',
      rows: [
        '........',
        '1..11..1',
        '1..11..1',
        '11.11.11',
        '11111111',
        '13122131',
        '11111111',
        '.111111.'
      ]
    },
    {
      id: 'araba',
      word: 'ARABA',
      rows: [
        '........',
        '..2222..',
        '.233332.',
        '22222222',
        '22222221',
        '22222222',
        '.33..33.',
        '........'
      ]
    },
    {
      id: 'agac',
      word: 'AĞAÇ',
      rows: [
        '..4444..',
        '.442444.',
        '44444244',
        '44244444',
        '.444444.',
        '...11...',
        '...11...',
        '..1111..'
      ]
    },
    {
      id: 'kupa',
      word: 'KUPA',
      rows: [
        '.111111.',
        '11133111',
        '1.1111.1',
        '.112211.',
        '..1111..',
        '...11...',
        '..1111..',
        '.111111.'
      ]
    },
    {
      id: 'robot',
      word: 'ROBOT',
      rows: [
        '...22...',
        '.333333.',
        '33433433',
        '33333333',
        '.322223.',
        '..3333..',
        '.331133.',
        '..3..3..'
      ]
    }
  ];

  // Pre-parse each concept template into flat 64-byte array
  var CONCEPT_BY_ID = {};
  var CONCEPT_BY_WORD = {};
  for (var ci = 0; ci < CONCEPTS.length; ci++) {
    var cObj = CONCEPTS[ci];
    var flat = new Array(CELL_COUNT);
    var pCount = 0;
    for (var rr = 0; rr < GRID_SIZE; rr++) {
      var rowStr = cObj.rows[rr];
      for (var cc = 0; cc < GRID_SIZE; cc++) {
        var ch = rowStr.charAt(cc);
        var val = (ch >= '1' && ch <= '4') ? parseInt(ch, 10) : 0;
        flat[rr * GRID_SIZE + cc] = val;
        if (val > 0) pCount++;
      }
    }
    cObj.grid = flat;
    cObj.pixelCount = pCount;
    CONCEPT_BY_ID[cObj.id] = cObj;
    CONCEPT_BY_WORD[cObj.word] = cObj;
  }

  // Safe helpers from window.LemonBox with fallbacks
  function getLB() {
    return window.LemonBox || {};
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
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    var LB = getLB();
    if (typeof LB.drawPixelText === 'function') {
      LB.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 14) + 'px monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), x + 1, y + 1);
    }
    ctx.fillStyle = color || '#F4F6FF';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function emptyGrid() {
    var g = new Array(CELL_COUNT);
    for (var i = 0; i < CELL_COUNT; i++) g[i] = 0;
    return g;
  }

  function shuffleCopy(arr, rng) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  // Translation-tolerant IoU & pixel-overlap score between live canvas and a concept template
  function computeTemplateMatch(liveGrid, templateGrid) {
    var painted = 0;
    for (var i = 0; i < CELL_COUNT; i++) {
      if (liveGrid[i] > 0) painted++;
    }
    if (painted === 0) return 0;

    var bestScore = 0;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var inter = 0;
        var union = 0;
        var colorMatch = 0;
        for (var r = 0; r < GRID_SIZE; r++) {
          var sr = r - dy;
          for (var c = 0; c < GRID_SIZE; c++) {
            var sc = c - dx;
            var lv = liveGrid[r * GRID_SIZE + c];
            var tv = (sr >= 0 && sr < GRID_SIZE && sc >= 0 && sc < GRID_SIZE)
              ? templateGrid[sr * GRID_SIZE + sc]
              : 0;
            if (lv > 0 && tv > 0) {
              inter++;
              union++;
              if (lv === tv) colorMatch++;
            } else if (lv > 0 || tv > 0) {
              union++;
            }
          }
        }
        var iou = union > 0 ? inter / union : 0;
        var precision = painted > 0 ? inter / painted : 0;
        var colRatio = inter > 0 ? colorMatch / inter : 0;
        var shiftPenalty = (dx === 0 && dy === 0) ? 1.0 : 0.94;
        var score = (0.55 * iou + 0.30 * precision + 0.15 * colRatio) * shiftPenalty;
        if (score > bestScore) bestScore = score;
      }
    }
    return bestScore;
  }

  // Layout geometry constants (strictly inside x:[10..350], y:[8..630])
  var DRAWER_CANVAS = {
    frameX: 36,
    frameY: 132,
    frameW: 288,
    frameH: 288,
    gridX: 44,
    gridY: 140,
    cell: 34
  };

  var GUESSER_CANVAS = {
    frameX: 76,
    frameY: 130,
    frameW: 208,
    frameH: 208,
    gridX: 84,
    gridY: 138,
    cell: 24
  };

  function getToolButtons() {
    // 6 buttons across x:12..348, y:436..494 (each 50x58 >= 44x44)
    var list = [];
    var tools = [
      { id: 'c1', colorIdx: 1, label: 'SARI', fill: '#FFE600', border: '#FFF599' },
      { id: 'c2', colorIdx: 2, label: 'KRM', fill: '#FF3366', border: '#FF85A3' },
      { id: 'c3', colorIdx: 3, label: 'MAVİ', fill: '#00F0FF', border: '#99F9FF' },
      { id: 'c4', colorIdx: 4, label: 'YŞL', fill: '#00FF9D', border: '#99FFD6' },
      { id: 'erase', colorIdx: 0, label: 'SİLGİ', fill: '#222645', border: '#B366FF' },
      { id: 'clear', colorIdx: -1, label: 'TEMİZ', fill: '#2B162B', border: '#FF3366' }
    ];
    for (var i = 0; i < tools.length; i++) {
      list.push({
        id: tools[i].id,
        colorIdx: tools[i].colorIdx,
        label: tools[i].label,
        fill: tools[i].fill,
        border: tools[i].border,
        x: 12 + i * 57,
        y: 434,
        w: 51,
        h: 58
      });
    }
    return list;
  }

  function getOptionButtons() {
    // 2 cols x 3 rows, each 166x46 (>= 44x44), y:348..502, x:10..350
    var rects = [];
    for (var i = 0; i < 6; i++) {
      var col = i % 2;
      var row = Math.floor(i / 2);
      rects.push({
        index: i,
        x: 10 + col * 174,
        y: 348 + row * 54,
        w: 166,
        h: 46
      });
    }
    return rects;
  }

  var TOOL_BUTTONS = getToolButtons();
  var OPTION_BUTTONS = getOptionButtons();

  function createGame(api) {
    var players = api.players || [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    // Public/shared round state
    var state = {
      started: false,
      ended: false,
      round: 1,
      phase: 'waiting', // 'waiting' | 'drawing' | 'reveal'
      phaseTime: DRAW_DURATION,
      elapsedInRound: 0,
      drawerId: localId,
      grid: emptyGrid(),
      cellPop: new Array(CELL_COUNT),
      correctList: [], // [{ playerId, rank, points }]
      drawerBonus: false,
      revealedWord: '',
      revealedPromptId: '',
      animTime: 0,
      lastTickSec: 4
    };

    for (var pIdx = 0; pIdx < CELL_COUNT; pIdx++) state.cellPop[pIdx] = 0;

    // Local player's PRIVATE screen state (updated ONLY via onPrivateData)
    var localSecret = {
      round: 0,
      isDrawer: false,
      secretWord: '',
      promptId: '',
      options: []
    };

    // Local UI interaction state
    var ui = {
      selectedColor: 1, // 1..4 or 0 for eraser
      showGhostGuide: true,
      isPainting: false,
      lastPaintCell: -1,
      wrongWords: {}, // word -> true for current round
      localCooldown: 0,
      pressedOptIdx: -1,
      pressedOptTimer: 0,
      strokeCounter: 0
    };

    // Host-only authoritative memory (NEVER sent publicly during drawing!)
    var hostOnly = {
      drawerOrder: [],
      usedPromptIds: {},
      secretWord: '',
      promptId: '',
      options: [],
      botPlan: [], // [{ idx, color }]
      botPlanPos: 0,
      botDrawTimer: 0,
      botDrawInterval: 0.2,
      botErrPending: -1,
      guesserStates: {}, // playerId -> { cooldown, wrongWords, nextThink, guessed }
      roundEndEarlyTimer: -1
    };

    function findPlayer(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) return players[i];
      }
      return null;
    }

    function getPlayerCardCenter(pid) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === pid) {
          return { x: 10 + i * 86 + 41, y: 550 };
        }
      }
      return { x: 180, y: 550 };
    }

    function countPaintedCells() {
      var cnt = 0;
      for (var i = 0; i < CELL_COUNT; i++) {
        if (state.grid[i] > 0) cnt++;
      }
      return cnt;
    }

    function hasGuessed(pid) {
      for (var i = 0; i < state.correctList.length; i++) {
        if (state.correctList[i].playerId === pid) return true;
      }
      return false;
    }

    function getCorrectEntry(pid) {
      for (var i = 0; i < state.correctList.length; i++) {
        if (state.correctList[i].playerId === pid) return state.correctList[i];
      }
      return null;
    }

    function buildDrawerOrder() {
      var order = [];
      var others = [];
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === localId) {
          order.push(players[i].id);
        } else {
          others.push(players[i].id);
        }
      }
      if (order.length === 0 && players.length > 0) {
        order.push(players[0].id);
      }
      // Put other players in rounds 2..TOTAL_ROUNDS
      for (var r = 1; r < TOTAL_ROUNDS; r++) {
        if (others.length > 0) {
          order.push(others[(r - 1) % others.length]);
        } else if (order.length > 0) {
          order.push(order[0]);
        }
      }
      return order;
    }

    function buildBotDrawingPlan(promptObj, difficulty) {
      // Order pixels organically: primary colors first, clustered mildly from center/top
      var items = [];
      for (var r = 0; r < GRID_SIZE; r++) {
        for (var c = 0; c < GRID_SIZE; c++) {
          var idx = r * GRID_SIZE + c;
          var col = promptObj.grid[idx];
          if (col > 0) {
            var dist = Math.abs(r - 3.5) + Math.abs(c - 3.5);
            items.push({
              idx: idx,
              color: col,
              sortKey: col * 10 + dist * 0.7 + rng() * 3.5
            });
          }
        }
      }
      items.sort(function (a, b) { return a.sortKey - b.sortKey; });

      // Easy bot occasionally slips 1 off-color pixel early then fixes it later
      if (difficulty === 'easy' && items.length > 8) {
        var slipPos = Math.floor(items.length * 0.35);
        var target = items[slipPos];
        var wrongCol = (target.color % 4) + 1;
        items.splice(slipPos, 0, { idx: target.idx, color: wrongCol, sortKey: 0 });
      }
      return items;
    }

    function resetLocalRoundUi() {
      ui.isPainting = false;
      ui.lastPaintCell = -1;
      ui.wrongWords = {};
      ui.localCooldown = 0;
      ui.pressedOptIdx = -1;
      ui.pressedOptTimer = 0;
      ui.strokeCounter = 0;
      if (ui.selectedColor <= 0) ui.selectedColor = 1;
    }

    function hostStartRound(roundNum) {
      if (!isHost) return;
      state.round = roundNum;
      if (typeof api.setTurnInfo === 'function') api.setTurnInfo(roundNum, TOTAL_ROUNDS);
      state.phase = 'drawing';
      state.phaseTime = DRAW_DURATION;
      state.elapsedInRound = 0;
      state.grid = emptyGrid();
      for (var i = 0; i < CELL_COUNT; i++) state.cellPop[i] = 0;
      state.correctList = [];
      state.drawerBonus = false;
      state.revealedWord = '';
      state.revealedPromptId = '';
      state.lastTickSec = 4;
      resetLocalRoundUi();

      var drawerId = hostOnly.drawerOrder[(roundNum - 1) % hostOnly.drawerOrder.length] || localId;
      state.drawerId = drawerId;

      // Pick unused secret concept
      var pool = [];
      for (var c = 0; c < CONCEPTS.length; c++) {
        if (!hostOnly.usedPromptIds[CONCEPTS[c].id]) {
          pool.push(CONCEPTS[c]);
        }
      }
      if (pool.length === 0) pool = CONCEPTS.slice();
      var chosen = pool[Math.floor(rng() * pool.length)];
      hostOnly.usedPromptIds[chosen.id] = true;
      hostOnly.secretWord = chosen.word;
      hostOnly.promptId = chosen.id;

      // Build 6 options: secret word + 5 distinct distractors
      var distractors = [];
      for (var d = 0; d < CONCEPTS.length; d++) {
        if (CONCEPTS[d].id !== chosen.id) distractors.push(CONCEPTS[d].word);
      }
      distractors = shuffleCopy(distractors, rng).slice(0, 5);
      var options = shuffleCopy([chosen.word].concat(distractors), rng);
      hostOnly.options = options;
      hostOnly.roundEndEarlyTimer = -1;

      // Prepare drawer bot plan if drawer is a bot
      var drawerPlayer = findPlayer(drawerId);
      if (drawerPlayer && drawerPlayer.isBot) {
        var diff = drawerPlayer.difficulty || 'normal';
        hostOnly.botPlan = buildBotDrawingPlan(chosen, diff);
        hostOnly.botPlanPos = 0;
        if (diff === 'hard') {
          hostOnly.botDrawInterval = 0.14 + rng() * 0.03;
        } else if (diff === 'easy') {
          hostOnly.botDrawInterval = 0.24 + rng() * 0.04;
        } else {
          hostOnly.botDrawInterval = 0.19 + rng() * 0.04;
        }
        hostOnly.botDrawTimer = 0.35;
      } else {
        hostOnly.botPlan = [];
        hostOnly.botPlanPos = 0;
      }

      // Reset guesser states on Host
      hostOnly.guesserStates = {};
      for (var p = 0; p < players.length; p++) {
        var pl = players[p];
        if (pl.id === drawerId) continue;
        hostOnly.guesserStates[pl.id] = {
          cooldown: 0,
          wrongWords: {},
          nextThink: 1.2 + rng() * 0.9,
          guessed: false
        };
      }

      // 1) Broadcast PUBLIC round start (ZERO secret info!)
      if (typeof api.broadcastPublic === 'function') {
        api.broadcastPublic({
          type: 'round_start',
          round: roundNum,
          drawerId: drawerId,
          phaseTime: DRAW_DURATION
        });
      }

      // 2) Send PRIVATE payloads individually (strict secret isolation!)
      if (typeof api.sendPrivate === 'function') {
        for (var k = 0; k < players.length; k++) {
          var target = players[k];
          if (target.id === drawerId) {
            api.sendPrivate(target.id, {
              round: roundNum,
              isDrawer: true,
              secretWord: chosen.word,
              promptId: chosen.id
            });
          } else {
            api.sendPrivate(target.id, {
              round: roundNum,
              isDrawer: false,
              options: options.slice()
            });
          }
        }
      }

      if (api.sfx && typeof api.sfx.start === 'function' && roundNum > 1) {
        api.sfx.start();
      }
    }

    function hostEnterReveal() {
      if (!isHost || state.phase === 'reveal') return;
      state.phase = 'reveal';
      state.phaseTime = REVEAL_DURATION;
      state.revealedWord = hostOnly.secretWord;
      state.revealedPromptId = hostOnly.promptId;
      hostOnly.roundEndEarlyTimer = -1;

      if (typeof api.broadcastPublic === 'function') {
        api.broadcastPublic({
          type: 'reveal',
          round: state.round,
          revealedWord: hostOnly.secretWord,
          revealedPromptId: hostOnly.promptId,
          correctList: state.correctList.slice(),
          drawerBonus: state.drawerBonus
        });
      }

      if (api.popup) {
        api.popup(180, 220, 'CEVAP: ' + hostOnly.secretWord, '#00FF9D');
      }
    }

    function applyPaintedCells(cells, fromLocal) {
      var changed = false;
      for (var i = 0; i < cells.length; i++) {
        var idx = cells[i][0];
        var col = cells[i][1];
        if (idx >= 0 && idx < CELL_COUNT && col >= 0 && col <= 4) {
          if (state.grid[idx] !== col) {
            state.grid[idx] = col;
            state.cellPop[idx] = 1.0;
            changed = true;
          }
        }
      }
      if (changed && fromLocal) {
        ui.strokeCounter++;
        if (ui.strokeCounter % 2 === 1 && api.sfx && typeof api.sfx.tap === 'function') {
          api.sfx.tap();
        }
      }
      return changed;
    }

    function hostProcessGuess(playerId, word) {
      if (!isHost || state.phase !== 'drawing') return;
      if (playerId === state.drawerId) return;
      if (hasGuessed(playerId)) return;
      var gs = hostOnly.guesserStates[playerId];
      if (!gs || gs.guessed || gs.cooldown > 0.02) return;
      if (gs.wrongWords[word]) return;
      if (hostOnly.options.indexOf(word) === -1) return;

      var isCorrect = (word === hostOnly.secretWord);
      if (isCorrect) {
        gs.guessed = true;
        var rank = state.correctList.length + 1;
        var pts = RANK_POINTS[rank - 1] || 8;
        state.correctList.push({ playerId: playerId, rank: rank, points: pts });

        if (typeof api.addScore === 'function') {
          api.addScore(playerId, pts);
        }

        var drawerBonusNow = false;
        if (!state.drawerBonus) {
          state.drawerBonus = true;
          drawerBonusNow = true;
          if (typeof api.addScore === 'function') {
            api.addScore(state.drawerId, DRAWER_BONUS);
          }
        }

        triggerGuessVisualFeedback(playerId, true, rank, pts, drawerBonusNow, word);

        if (typeof api.broadcastPublic === 'function') {
          api.broadcastPublic({
            type: 'guess_result',
            round: state.round,
            playerId: playerId,
            correct: true,
            rank: rank,
            points: pts,
            drawerBonusNow: drawerBonusNow
          });
        }

        // Check if ALL non-drawer players have guessed correctly
        var totalGuessers = Math.max(0, players.length - 1);
        if (totalGuessers > 0 && state.correctList.length >= totalGuessers) {
          hostOnly.roundEndEarlyTimer = 0.75;
        }
      } else {
        gs.wrongWords[word] = true;
        gs.cooldown = WRONG_COOLDOWN;
        triggerGuessVisualFeedback(playerId, false, 0, 0, false, word);

        if (typeof api.broadcastPublic === 'function') {
          api.broadcastPublic({
            type: 'guess_result',
            round: state.round,
            playerId: playerId,
            correct: false,
            word: word
          });
        }
      }
    }

    function triggerGuessVisualFeedback(playerId, correct, rank, pts, drawerBonusNow, word) {
      var pos = getPlayerCardCenter(playerId);
      if (correct) {
        if (api.burst) api.burst(pos.x, pos.y, '#00FF9D', 14);
        if (api.popup) api.popup(pos.x, pos.y - 18, rank + '. +' + pts + 'P', '#00FF9D');
        if (drawerBonusNow) {
          var dPos = getPlayerCardCenter(state.drawerId);
          if (api.burst) api.burst(dPos.x, dPos.y, '#FFE600', 14);
          if (api.popup) api.popup(dPos.x, dPos.y - 24, 'ÇİZER +' + DRAWER_BONUS + 'P', '#FFE600');
        }
        if (playerId === localId || state.drawerId === localId) {
          if (api.sfx) {
            if (rank === 1 && typeof api.sfx.combo === 'function') api.sfx.combo(3);
            else if (typeof api.sfx.good === 'function') api.sfx.good();
          }
          if (api.shake) api.shake(5);
        }
      } else {
        if (playerId === localId) {
          ui.wrongWords[word] = true;
          ui.localCooldown = WRONG_COOLDOWN;
          if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
          if (api.shake) api.shake(6);
          if (api.popup) api.popup(180, 332, 'YANLIŞ! BEKLE', '#FF3366');
        } else {
          if (api.popup) api.popup(pos.x, pos.y - 16, 'YANLIŞ!', '#FF3366');
        }
      }
    }

    function updateHostBotDrawer(dt) {
      var drawer = findPlayer(state.drawerId);
      if (!drawer || !drawer.isBot) return;
      if (hostOnly.botPlanPos >= hostOnly.botPlan.length) return;

      hostOnly.botDrawTimer -= dt;
      if (hostOnly.botDrawTimer <= 0) {
        var step = hostOnly.botPlan[hostOnly.botPlanPos];
        hostOnly.botPlanPos++;
        var cellPair = [[step.idx, step.color]];
        applyPaintedCells(cellPair, false);

        if (typeof api.broadcastPublic === 'function') {
          api.broadcastPublic({
            type: 'paint',
            round: state.round,
            cells: cellPair
          });
        }

        // Visual sparkle on guesser's canvas
        var gc = GUESSER_CANVAS;
        var r = Math.floor(step.idx / GRID_SIZE);
        var c = step.idx % GRID_SIZE;
        var px = gc.gridX + c * gc.cell + gc.cell * 0.5;
        var py = gc.gridY + r * gc.cell + gc.cell * 0.5;
        var pal = PALETTE[step.color];
        if (pal && api.burst && hostOnly.botPlanPos % 3 === 0) {
          api.burst(px, py, pal.hex, 4);
        }

        // Jitter slightly around difficulty's interval (0.14s - 0.28s)
        var diff = drawer.difficulty || 'normal';
        if (diff === 'hard') {
          hostOnly.botDrawTimer = 0.14 + rng() * 0.04;
        } else if (diff === 'easy') {
          hostOnly.botDrawTimer = 0.23 + rng() * 0.05;
        } else {
          hostOnly.botDrawTimer = 0.18 + rng() * 0.05;
        }
      }
    }

    function updateHostBotGuessers(dt) {
      var painted = countPaintedCells();
      var drawer = findPlayer(state.drawerId);
      var humanDrawing = drawer && !drawer.isBot;

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (pl.id === state.drawerId) continue;
        var gs = hostOnly.guesserStates[pl.id];
        if (!gs || gs.guessed) continue;

        if (gs.cooldown > 0) {
          gs.cooldown = Math.max(0, gs.cooldown - dt);
        }
        if (!pl.isBot) continue;
        if (gs.cooldown > 0) continue;

        gs.nextThink -= dt;
        if (gs.nextThink > 0) continue;

        var diff = pl.difficulty || 'normal';
        gs.nextThink = diff === 'hard' ? (0.45 + rng() * 0.35) : (0.65 + rng() * 0.45);

        // Require actual painted pixels before guessing
        var minPixels = diff === 'hard' ? 7 : (diff === 'normal' ? 10 : 12);
        if (painted < minPixels) continue;

        // Score all remaining candidate options using real IoU / pixel overlap
        var scored = [];
        for (var o = 0; o < hostOnly.options.length; o++) {
          var word = hostOnly.options[o];
          if (gs.wrongWords[word]) continue;
          var cObj = CONCEPT_BY_WORD[word];
          if (!cObj) continue;
          var matchScore = computeTemplateMatch(state.grid, cObj.grid);

          // If a human drew freely (style may differ slightly from template),
          // gently boost visual recognition once the human has drawn rich content
          if (humanDrawing && word === hostOnly.secretWord && painted >= 10) {
            var effortBoost = Math.min(0.38, (painted - 8) * 0.016 + Math.max(0, state.elapsedInRound - 5.5) * 0.022);
            matchScore += effortBoost;
          }

          scored.push({ word: word, score: matchScore });
        }
        if (scored.length === 0) continue;

        scored.sort(function (a, b) { return b.score - a.score; });
        var top = scored[0];
        var second = scored.length > 1 ? scored[1] : null;
        var margin = second ? (top.score - second.score) : top.score;

        // Threshold drops slightly near the end of the round
        var lateRelief = Math.max(0, (state.elapsedInRound - 11.0) * 0.028);
        var threshold = (diff === 'hard' ? 0.44 : (diff === 'normal' ? 0.52 : 0.58)) - lateRelief;

        if (top.score >= threshold && (margin >= 0.05 || state.elapsedInRound > 13.5)) {
          var pickWord = top.word;

          // Easy bot sometimes confuses with the closest similar-looking option
          if (diff === 'easy' && second && rng() < 0.32) {
            pickWord = second.word;
          } else if (diff === 'normal' && second && margin < 0.10 && rng() < 0.16) {
            pickWord = second.word;
          }

          hostProcessGuess(pl.id, pickWord);
        }
      }
    }

    // Drawer finger painting helpers
    function coordsToDrawerCell(x, y) {
      var dc = DRAWER_CANVAS;
      var col = Math.floor((x - dc.gridX) / dc.cell);
      var row = Math.floor((y - dc.gridY) / dc.cell);
      if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return -1;
      return row * GRID_SIZE + col;
    }

    function paintSegment(fromIdx, toIdx) {
      if (toIdx < 0 || toIdx >= CELL_COUNT) return;
      var cells = [];
      var colorVal = ui.selectedColor;
      if (colorVal < 0 || colorVal > 4) return;

      if (fromIdx < 0 || fromIdx === toIdx) {
        if (state.grid[toIdx] !== colorVal) {
          cells.push([toIdx, colorVal]);
        }
      } else {
        // Bresenham line between grid cells so fast swipes don't skip pixels
        var x0 = fromIdx % GRID_SIZE;
        var y0 = Math.floor(fromIdx / GRID_SIZE);
        var x1 = toIdx % GRID_SIZE;
        var y1 = Math.floor(toIdx / GRID_SIZE);
        var dx = Math.abs(x1 - x0);
        var dy = Math.abs(y1 - y0);
        var sx = x0 < x1 ? 1 : -1;
        var sy = y0 < y1 ? 1 : -1;
        var err = dx - dy;
        var guard = 0;
        while (guard < 24) {
          guard++;
          var idx = y0 * GRID_SIZE + x0;
          if (state.grid[idx] !== colorVal) {
            cells.push([idx, colorVal]);
          }
          if (x0 === x1 && y0 === y1) break;
          var e2 = 2 * err;
          if (e2 > -dy) { err -= dy; x0 += sx; }
          if (e2 < dx) { err += dx; y0 += sy; }
        }
      }

      if (cells.length === 0) return;

      applyPaintedCells(cells, true);

      // Tiny visual feedback on painted cell
      var dc = DRAWER_CANVAS;
      var lastCell = cells[cells.length - 1];
      var lr = Math.floor(lastCell[0] / GRID_SIZE);
      var lc = lastCell[0] % GRID_SIZE;
      var fx = dc.gridX + lc * dc.cell + dc.cell * 0.5;
      var fy = dc.gridY + lr * dc.cell + dc.cell * 0.5;
      if (api.burst && colorVal > 0 && PALETTE[colorVal]) {
        api.burst(fx, fy, PALETTE[colorVal].hex, 3);
      }

      if (isHost) {
        if (typeof api.broadcastPublic === 'function') {
          api.broadcastPublic({
            type: 'paint',
            round: state.round,
            cells: cells
          });
        }
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'paint',
          round: state.round,
          cells: cells
        });
      }
    }

    function clearCanvasAction() {
      var hasAny = countPaintedCells() > 0;
      if (!hasAny) return;
      state.grid = emptyGrid();
      for (var i = 0; i < CELL_COUNT; i++) state.cellPop[i] = 0;
      if (api.sfx && typeof api.sfx.bad === 'function') api.sfx.bad();
      if (api.shake) api.shake(3);
      if (isHost) {
        if (typeof api.broadcastPublic === 'function') {
          api.broadcastPublic({ type: 'clear', round: state.round });
        }
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({ type: 'clear', round: state.round });
      }
    }

    function submitLocalGuess(optIndex) {
      if (state.phase !== 'drawing') return;
      if (localSecret.isDrawer) return;
      if (hasGuessed(localId)) return;
      if (ui.localCooldown > 0.02) return;
      var word = localSecret.options[optIndex];
      if (!word || ui.wrongWords[word]) return;

      ui.pressedOptIdx = optIndex;
      ui.pressedOptTimer = 0.16;
      if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();

      if (isHost) {
        hostProcessGuess(localId, word);
      } else if (typeof api.sendAction === 'function') {
        api.sendAction({
          type: 'guess',
          round: state.round,
          word: word
        });
      }
    }

    // ==================== RENDERING ====================
    function renderBackground(ctx) {
      // Modern 32-bit Pixel Art Studio ("Atölye") backdrop
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle studio wall drafting grid
      ctx.fillStyle = '#121528';
      ctx.fillRect(6, 6, LOGICAL_W - 12, LOGICAL_H - 12);

      ctx.fillStyle = 'rgba(0, 240, 255, 0.04)';
      for (var gx = 20; gx < LOGICAL_W - 10; gx += 20) {
        ctx.fillRect(gx, 10, 1, LOGICAL_H - 20);
      }
      for (var gy = 20; gy < LOGICAL_H - 10; gy += 20) {
        ctx.fillRect(10, gy, LOGICAL_W - 20, 1);
      }

      // Studio corner accent bolts
      ctx.fillStyle = '#252B4F';
      ctx.fillRect(10, 8, 4, 4);
      ctx.fillRect(346, 8, 4, 4);
      ctx.fillRect(10, 626, 4, 4);
      ctx.fillRect(346, 626, 4, 4);
    }

    function renderTopBanner(ctx) {
      // Top status/phase banner strictly y: 10..68, x: 10..350
      var isReveal = state.phase === 'reveal';
      var borderCol = isReveal ? '#00FF9D' : (state.phaseTime <= 4 && state.phase === 'drawing' ? '#FF3366' : '#00F0FF');
      drawBox(ctx, 10, 10, 340, 58, '#1B1E38', borderCol, '#080912');

      // Left column: Round number & Drawer name
      drawText(ctx, 'ATÖLYE • TUR ' + state.round + '/' + TOTAL_ROUNDS, 22, 26, 10.5, '#00F0FF', 'left', '#0B0C18');

      var drawer = findPlayer(state.drawerId);
      var drawerLabel = 'ÇİZER: ' + (drawer ? String(drawer.name || 'Oyuncu').slice(0, 7) : '...');
      if (state.drawerId === localId) drawerLabel = 'ÇİZER: SEN!';
      drawText(ctx, drawerLabel, 22, 48, 12, state.drawerId === localId ? '#FFE600' : '#F4F6FF', 'left', '#0B0C18');

      // Center progress bar for current round
      var barX = 184;
      var barY = 44;
      var barW = 92;
      var barH = 10;
      ctx.fillStyle = '#0D0F20';
      ctx.fillRect(barX, barY, barW, barH);
      var maxDur = isReveal ? REVEAL_DURATION : DRAW_DURATION;
      var ratio = Math.max(0, Math.min(1, state.phaseTime / maxDur));
      ctx.fillStyle = isReveal ? '#00FF9D' : (state.phaseTime <= 4 ? '#FF3366' : '#FFE600');
      ctx.fillRect(barX + 2, barY + 2, Math.round((barW - 4) * ratio), barH - 4);

      drawText(ctx, isReveal ? 'TUR SONU' : 'ÇİZİM SÜRESİ', barX + barW / 2, 28, 9.5, isReveal ? '#00FF9D' : '#9FA8D6', 'center', '#0B0C18');

      // Right timer readout
      var secText = isReveal ? 'SONUÇ' : Math.max(0, Math.ceil(state.phaseTime)) + 's';
      var timerCol = isReveal ? '#00FF9D' : (state.phaseTime <= 4 ? '#FF3366' : '#FFE600');
      drawText(ctx, secText, 338, 39, isReveal ? 12 : 18, timerCol, 'right', '#0B0C18');
    }

    function renderMiniConceptPreview(ctx, promptId, x, y, size) {
      var cObj = CONCEPT_BY_ID[promptId];
      if (!cObj) return;
      var cell = size / GRID_SIZE;
      ctx.fillStyle = '#0B0C18';
      ctx.fillRect(x - 2, y - 2, size + 4, size + 4);
      ctx.strokeStyle = '#3E4782';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 2, y - 2, size + 4, size + 4);
      for (var r = 0; r < GRID_SIZE; r++) {
        for (var c = 0; c < GRID_SIZE; c++) {
          var v = cObj.grid[r * GRID_SIZE + c];
          if (v > 0 && PALETTE[v]) {
            ctx.fillStyle = PALETTE[v].hex;
            ctx.fillRect(Math.floor(x + c * cell), Math.floor(y + r * cell), Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
    }

    function renderPrivateStrip(ctx) {
      // Private Screen ("GİZLİ EKRAN") bar strictly y: 74..122, x: 10..350
      var isReveal = state.phase === 'reveal';
      var isLocalDrawer = localSecret.isDrawer && localSecret.round === state.round;
      var borderCol = isReveal ? '#00FF9D' : (isLocalDrawer ? '#FFE600' : '#B366FF');

      drawBox(ctx, 10, 74, 340, 48, '#161A33', borderCol, '#080912');

      if (isReveal) {
        drawText(ctx, 'DOĞRU CEVAP', 24, 88, 9.5, '#00F0FF', 'left', '#0B0C18');
        drawText(ctx, state.revealedWord || '---', 180, 100, 19, '#00FF9D', 'center', '#0B0C18');
        if (state.revealedPromptId) {
          renderMiniConceptPreview(ctx, state.revealedPromptId, 308, 82, 32);
        }
        return;
      }

      if (!state.started) {
        drawText(ctx, 'GİZLİ EKRAN • HAZIRLAN', 180, 98, 12, '#FFE600', 'center', '#0B0C18');
        return;
      }

      if (isLocalDrawer) {
        // Drawer ONLY sees their secret word + tiny reference icon!
        drawText(ctx, 'GİZLİ EKRAN', 22, 88, 9.5, '#00F0FF', 'left', '#0B0C18');
        drawText(ctx, 'KAVRAMI ÇİZ:', 22, 106, 10, '#9FA8D6', 'left', '#0B0C18');
        drawText(ctx, localSecret.secretWord || '...', 204, 98, 20, '#FFE600', 'center', '#0B0C18');

        // Small reference preview on right (tap to toggle faint canvas guide)
        if (localSecret.promptId) {
          renderMiniConceptPreview(ctx, localSecret.promptId, 308, 82, 32);
        }
      } else {
        // Guesser ONLY sees status (NEVER secretWord!)
        drawText(ctx, 'GİZLİ EKRAN • TAHMİNCİ', 22, 88, 9.5, '#B366FF', 'left', '#0B0C18');
        var myEntry = getCorrectEntry(localId);
        if (myEntry) {
          drawText(ctx, 'DOĞRU BİLDİN! (' + myEntry.rank + '. +' + myEntry.points + 'P)', 180, 106, 12, '#00FF9D', 'center', '#0B0C18');
        } else if (ui.localCooldown > 0.02) {
          drawText(ctx, 'YANLIŞ ŞIK! BEKLE ' + ui.localCooldown.toFixed(1) + 's', 180, 106, 12, '#FF3366', 'center', '#0B0C18');
        } else {
          drawText(ctx, 'ÇİZİMİ İZLE, 6 ŞIKTAN HIZLI BİL!', 180, 106, 11.5, '#F4F6FF', 'center', '#0B0C18');
        }
      }
    }

    function renderGridCanvas(ctx, geom, showGhost) {
      // Easel wooden/neon frame
      drawBox(ctx, geom.frameX, geom.frameY, geom.frameW, geom.frameH, '#0F1122', '#47528F', '#070812');

      // Decorative pixel easel pins at top corners
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(geom.frameX + 4, geom.frameY + 4, 4, 4);
      ctx.fillRect(geom.frameX + geom.frameW - 8, geom.frameY + 4, 4, 4);

      var cell = geom.cell;
      var gx = geom.gridX;
      var gy = geom.gridY;

      // Ghost reference guide (ONLY for local drawer when enabled)
      var ghostGrid = null;
      if (showGhost && localSecret.isDrawer && localSecret.promptId && CONCEPT_BY_ID[localSecret.promptId]) {
        ghostGrid = CONCEPT_BY_ID[localSecret.promptId].grid;
      }

      for (var r = 0; r < GRID_SIZE; r++) {
        for (var c = 0; c < GRID_SIZE; c++) {
          var idx = r * GRID_SIZE + c;
          var cx = gx + c * cell;
          var cy = gy + r * cell;

          // Checkerboard dark canvas tile
          ctx.fillStyle = ((r + c) % 2 === 0) ? '#15182E' : '#191D36';
          ctx.fillRect(cx, cy, cell, cell);

          // Faint ghost guide pixel for drawer only
          if (ghostGrid && ghostGrid[idx] > 0 && state.grid[idx] === 0) {
            var gPal = PALETTE[ghostGrid[idx]];
            if (gPal) {
              ctx.save();
              ctx.globalAlpha = 0.16;
              ctx.fillStyle = gPal.hex;
              ctx.fillRect(cx + 3, cy + 3, cell - 6, cell - 6);
              ctx.restore();
            }
          }

          // Painted pixel
          var val = state.grid[idx];
          if (val > 0 && PALETTE[val]) {
            var pal = PALETTE[val];
            var pop = state.cellPop[idx] || 0;
            var pad = pop > 0 ? Math.max(0, Math.round((1 - pop) * 1)) : 1;
            ctx.fillStyle = pal.dark;
            ctx.fillRect(cx + pad, cy + pad, cell - pad * 2, cell - pad * 2);
            ctx.fillStyle = pal.hex;
            ctx.fillRect(cx + pad + 1, cy + pad + 1, cell - pad * 2 - 2, cell - pad * 2 - 4);
            // Crisp top-left pixel highlight
            ctx.fillStyle = 'rgba(255,255,255,0.32)';
            ctx.fillRect(cx + pad + 2, cy + pad + 2, Math.max(3, Math.floor(cell * 0.35)), 3);
          }

          // Crisp subtle cell divider
          ctx.strokeStyle = 'rgba(11, 12, 24, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx + 0.5, cy + 0.5, cell - 1, cell - 1);
        }
      }
    }

    function renderDrawerView(ctx) {
      renderGridCanvas(ctx, DRAWER_CANVAS, ui.showGhostGuide);

      // Subtle guide toggle hint on left/right easel edges? Keep completely clean!
      // Render 4 neon color swatches + eraser + clear bar (y: 434..492)
      for (var i = 0; i < TOOL_BUTTONS.length; i++) {
        var btn = TOOL_BUTTONS[i];
        var isSelected = (btn.colorIdx >= 0 && ui.selectedColor === btn.colorIdx);
        var border = isSelected ? '#FFFFFF' : btn.border;
        var yOff = isSelected ? -3 : 0;

        drawBox(ctx, btn.x, btn.y + yOff, btn.w, btn.h, '#161A33', border, '#070812');

        if (btn.colorIdx >= 1 && btn.colorIdx <= 4) {
          // Neon color swatch square
          ctx.fillStyle = PALETTE[btn.colorIdx].dark;
          ctx.fillRect(btn.x + 11, btn.y + yOff + 8, 29, 24);
          ctx.fillStyle = PALETTE[btn.colorIdx].hex;
          ctx.fillRect(btn.x + 13, btn.y + yOff + 10, 25, 19);
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.fillRect(btn.x + 15, btn.y + yOff + 12, 8, 3);
          drawText(ctx, btn.label, btn.x + btn.w / 2, btn.y + yOff + 44, 9, isSelected ? '#FFFFFF' : '#C8D3F5', 'center', '#0B0C18');
        } else if (btn.id === 'erase') {
          // Pixel eraser icon
          ctx.fillStyle = '#FF99CC';
          ctx.fillRect(btn.x + 14, btn.y + yOff + 11, 14, 18);
          ctx.fillStyle = '#E0E6FF';
          ctx.fillRect(btn.x + 26, btn.y + yOff + 11, 11, 18);
          drawText(ctx, 'SİLGİ', btn.x + btn.w / 2, btn.y + yOff + 44, 9, isSelected ? '#FFFFFF' : '#DFBFFF', 'center', '#0B0C18');
        } else {
          // Clear all icon
          drawText(ctx, 'X', btn.x + btn.w / 2, btn.y + yOff + 21, 18, '#FF3366', 'center', '#0B0C18');
          drawText(ctx, 'TEMİZ', btn.x + btn.w / 2, btn.y + yOff + 44, 9, '#FF85A3', 'center', '#0B0C18');
        }
      }

      // Tiny helpful guide status line at y: 502 (between tools y:492 and cards y:514)
      var guessedCnt = state.correctList.length;
      var maxG = Math.max(1, players.length - 1);
      var hintTxt = 'PARMAKLA BOYA • BİLEN: ' + guessedCnt + '/' + maxG + (state.drawerBonus ? ' (+20P!)' : '');
      drawText(ctx, hintTxt, 180, 503, 9.5, state.drawerBonus ? '#00FF9D' : '#9FA8D6', 'center', '#0B0C18');
    }

    function renderGuesserSidePanels(ctx) {
      // Left side panel (x: 10..70, y: 130..338): Drawer portrait & animated brush
      drawBox(ctx, 10, 130, 60, 208, '#161A33', '#2E3666', '#080912');
      drawText(ctx, 'ÇİZER', 40, 148, 9.5, '#FFE600', 'center', '#0B0C18');

      var drawer = findPlayer(state.drawerId);
      if (drawer && typeof api.drawAvatar === 'function') {
        api.drawAvatar(ctx, drawer.avatarId, 20, 166, 40);
      }
      var dName = drawer ? String(drawer.name || 'Oyuncu').slice(0, 6) : '...';
      drawText(ctx, dName, 40, 222, 9.5, '#F4F6FF', 'center', '#0B0C18');

      // Animated neon pixel brush bobbing
      var bob = Math.round(Math.sin(state.animTime * 7) * 4);
      ctx.fillStyle = '#00F0FF';
      ctx.fillRect(36, 248 + bob, 8, 22);
      ctx.fillStyle = '#FFE600';
      ctx.fillRect(34, 270 + bob, 12, 6);
      ctx.fillStyle = '#FF3366';
      ctx.fillRect(37, 276 + bob, 6, 8);

      drawText(ctx, 'CANLI', 40, 314, 9, '#00FF9D', 'center', '#0B0C18');

      // Right side panel (x: 290..350, y: 130..338): Live rank bounties
      drawBox(ctx, 290, 130, 60, 208, '#161A33', '#2E3666', '#080912');
      drawText(ctx, 'ÖDÜL', 320, 148, 9.5, '#00F0FF', 'center', '#0B0C18');

      for (var r = 0; r < 3; r++) {
        var ry = 172 + r * 44;
        var claimed = state.correctList[r];
        var boxCol = claimed ? '#14332A' : '#1E2342';
        var bdrCol = claimed ? '#00FF9D' : '#3E4782';
        drawBox(ctx, 296, ry, 48, 36, boxCol, bdrCol, null);
        drawText(ctx, (r + 1) + '. +' + RANK_POINTS[r], 320, ry + 18, 9.5, claimed ? '#00FF9D' : '#FFE600', 'center', '#0B0C18');
      }

      drawText(ctx, 'ÇİZ +20', 320, 316, 9, state.drawerBonus ? '#00FF9D' : '#8B95C9', 'center', '#0B0C18');
    }

    function renderGuesserView(ctx) {
      renderGuesserSidePanels(ctx);
      renderGridCanvas(ctx, GUESSER_CANVAS, false);

      // 6 large word option buttons (y: 348..502)
      var opts = localSecret.options || [];
      var alreadyCorrect = hasGuessed(localId);
      var onCooldown = ui.localCooldown > 0.02;
      var isReveal = state.phase === 'reveal';

      for (var i = 0; i < 6; i++) {
        var rect = OPTION_BUTTONS[i];
        var word = opts[i] || '---';
        var isWrong = Boolean(ui.wrongWords[word]);
        var isRevealedCorrect = isReveal && word === state.revealedWord;
        var isPressed = (ui.pressedOptIdx === i && ui.pressedOptTimer > 0);

        var fill = '#1E2345';
        var border = '#00F0FF';
        var txtCol = '#F4F6FF';

        if (isRevealedCorrect) {
          fill = '#123B2D';
          border = '#00FF9D';
          txtCol = '#00FF9D';
        } else if (isWrong) {
          fill = '#2A1422';
          border = '#7A2842';
          txtCol = '#8A566B';
        } else if (alreadyCorrect) {
          fill = '#171C36';
          border = '#353E6E';
          txtCol = '#7E88B8';
        } else if (onCooldown) {
          fill = '#181A2E';
          border = '#4A3658';
          txtCol = '#877CA6';
        }

        var yOff = isPressed ? 2 : 0;
        drawBox(ctx, rect.x, rect.y + yOff, rect.w, rect.h, fill, border, '#070812');

        // Small option number badge on left
        drawText(ctx, String(i + 1), rect.x + 16, rect.y + yOff + rect.h / 2, 10, isWrong ? '#7A2842' : '#FFE600', 'center', '#0B0C18');

        // Option word
        drawText(ctx, word, rect.x + rect.w / 2 + 6, rect.y + yOff + rect.h / 2, 14, txtCol, 'center', '#0B0C18');

        if (isWrong) {
          drawText(ctx, 'X', rect.x + rect.w - 16, rect.y + yOff + rect.h / 2, 12, '#FF3366', 'center', '#0B0C18');
        } else if (isRevealedCorrect) {
          drawText(ctx, 'OK', rect.x + rect.w - 18, rect.y + yOff + rect.h / 2, 10, '#00FF9D', 'center', '#0B0C18');
        }
      }
    }

    function renderPlayerCards(ctx) {
      // Strictly y: 514..626, 4 cards of w:82, h:112, x: 10 + i*86
      for (var i = 0; i < 4; i++) {
        var cx = 10 + i * 86;
        var cy = 514;
        var cw = 82;
        var ch = 112;
        var p = players[i];

        if (!p) {
          drawBox(ctx, cx, cy, cw, ch, '#121426', '#24294A', '#070812');
          drawText(ctx, 'BOŞ', cx + cw / 2, cy + ch / 2, 11, '#454D78', 'center', '#0B0C18');
          continue;
        }

        var isDrawer = (p.id === state.drawerId);
        var cEntry = getCorrectEntry(p.id);
        var borderCol = isDrawer ? '#FFE600' : (cEntry ? '#00FF9D' : (p.isLocal ? '#00F0FF' : '#3E4782'));
        var fillCol = isDrawer ? '#23203B' : (cEntry ? '#142E2B' : '#1B1E38');

        drawBox(ctx, cx, cy, cw, ch, fillCol, borderCol, '#080912');

        // Top role/rank status (>= 12px from top border 514 -> y: 528)
        var tagTxt = 'TAHMİN';
        var tagCol = '#9FA8D6';
        if (isDrawer) {
          tagTxt = state.drawerBonus ? 'ÇİZ +20' : 'ÇİZER';
          tagCol = state.drawerBonus ? '#00FF9D' : '#FFE600';
        } else if (cEntry) {
          tagTxt = cEntry.rank + '. +' + cEntry.points;
          tagCol = '#00FF9D';
        }
        drawText(ctx, tagTxt, cx + cw / 2, cy + 14, 9.5, tagCol, 'center', '#0B0C18');

        // Avatar (always p.avatarId!)
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, cx + 23, cy + 25, 36);
        }

        // Player name truncated to 7 chars
        var safeName = String(p.name || 'Oyuncu').slice(0, 7);
        drawText(ctx, safeName, cx + cw / 2, cy + 76, 10.5, p.isLocal ? '#FFE600' : '#F4F6FF', 'center', '#0B0C18');

        // Live score (>= 12px from bottom border 626 -> y: 610)
        drawText(ctx, String(Math.round(p.score || 0)) + ' P', cx + cw / 2, cy + 96, 13, p.color || '#00F0FF', 'center', '#0B0C18');
      }
    }

    function render(ctx) {
      renderBackground(ctx);
      renderTopBanner(ctx);
      renderPrivateStrip(ctx);

      var showDrawerUi = state.started
        ? (localSecret.isDrawer && localSecret.round === state.round)
        : (state.drawerId === localId);

      if (showDrawerUi && state.phase !== 'reveal') {
        renderDrawerView(ctx);
      } else {
        renderGuesserView(ctx);
      }

      renderPlayerCards(ctx);
    }

    // ==================== LIFECYCLE & INPUT ====================
    function start() {
      state.started = true;
      state.ended = false;
      if (isHost) {
        hostOnly.drawerOrder = buildDrawerOrder();
        hostOnly.usedPromptIds = {};
        hostStartRound(1);
      }
    }

    function update(dt, timeLeft) {
      if (!state.started || state.ended) return;
      state.animTime += dt;

      // Decay cell pop animations
      for (var i = 0; i < CELL_COUNT; i++) {
        if (state.cellPop[i] > 0) {
          state.cellPop[i] = Math.max(0, state.cellPop[i] - dt * 5.0);
        }
      }

      if (ui.localCooldown > 0) {
        ui.localCooldown = Math.max(0, ui.localCooldown - dt);
      }
      if (ui.pressedOptTimer > 0) {
        ui.pressedOptTimer = Math.max(0, ui.pressedOptTimer - dt);
      }

      // Countdown timers
      if (state.phase === 'drawing') {
        state.phaseTime = Math.max(0, state.phaseTime - dt);
        state.elapsedInRound += dt;

        // Subtle urgent tick on final 3 seconds
        var ceilSec = Math.ceil(state.phaseTime);
        if (ceilSec <= 3 && ceilSec > 0 && ceilSec < state.lastTickSec) {
          state.lastTickSec = ceilSec;
          if (api.sfx && typeof api.sfx.tick === 'function') api.sfx.tick();
        }

        if (isHost) {
          updateHostBotDrawer(dt);
          updateHostBotGuessers(dt);

          if (hostOnly.roundEndEarlyTimer > 0) {
            hostOnly.roundEndEarlyTimer -= dt;
            if (hostOnly.roundEndEarlyTimer <= 0) {
              hostEnterReveal();
              return;
            }
          }

          if (state.phaseTime <= 0) {
            hostEnterReveal();
          }
        }
      } else if (state.phase === 'reveal') {
        state.phaseTime = Math.max(0, state.phaseTime - dt);
        if (isHost && state.phaseTime <= 0) {
          if (state.round < TOTAL_ROUNDS && (typeof timeLeft !== 'number' || timeLeft > 1.2)) {
            hostStartRound(state.round + 1);
          } else {
            state.ended = true;
            if (typeof api.finish === 'function') api.finish();
          }
        }
      }
    }

    function onPointerDown(x, y, playerId) {
      if (!state.started || state.ended) return;
      if (playerId && playerId !== localId) return;
      if (state.phase !== 'drawing') return;

      var isLocalDrawer = localSecret.isDrawer && localSecret.round === state.round;
      if (isLocalDrawer) {
        // Check mini reference preview tap to toggle subtle ghost guide
        if (x >= 302 && x <= 346 && y >= 76 && y <= 120) {
          ui.showGhostGuide = !ui.showGhostGuide;
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
          if (api.popup) api.popup(270, 128, ui.showGhostGuide ? 'REHBER AÇIK' : 'REHBER KAPALI', '#00F0FF');
          return;
        }

        // Check palette/eraser/clear toolbar buttons
        for (var t = 0; t < TOOL_BUTTONS.length; t++) {
          if (pointInRect(x, y, TOOL_BUTTONS[t])) {
            var btn = TOOL_BUTTONS[t];
            if (btn.id === 'clear') {
              clearCanvasAction();
            } else {
              ui.selectedColor = btn.colorIdx;
              if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
            }
            return;
          }
        }

        // Check 8x8 drawing canvas
        var cellIdx = coordsToDrawerCell(x, y);
        if (cellIdx >= 0) {
          ui.isPainting = true;
          ui.lastPaintCell = cellIdx;
          paintSegment(-1, cellIdx);
        }
      } else {
        // Guesser: check 6 option buttons
        for (var i = 0; i < OPTION_BUTTONS.length; i++) {
          if (pointInRect(x, y, OPTION_BUTTONS[i])) {
            submitLocalGuess(i);
            return;
          }
        }
      }
    }

    function onPointerMove(x, y, playerId) {
      if (!state.started || state.ended) return;
      if (playerId && playerId !== localId) return;
      if (state.phase !== 'drawing' || !ui.isPainting) return;
      if (!(localSecret.isDrawer && localSecret.round === state.round)) return;

      var cellIdx = coordsToDrawerCell(x, y);
      if (cellIdx >= 0 && cellIdx !== ui.lastPaintCell) {
        paintSegment(ui.lastPaintCell, cellIdx);
        ui.lastPaintCell = cellIdx;
      }
    }

    function onPointerUp(x, y, playerId) {
      void x;
      void y;
      if (playerId && playerId !== localId) return;
      ui.isPainting = false;
      ui.lastPaintCell = -1;
    }

    function onKeyDown(key) {
      if (!state.started || state.ended || state.phase !== 'drawing') return;
      var isLocalDrawer = localSecret.isDrawer && localSecret.round === state.round;
      if (isLocalDrawer) {
        if (key === '1') ui.selectedColor = 1;
        else if (key === '2') ui.selectedColor = 2;
        else if (key === '3') ui.selectedColor = 3;
        else if (key === '4') ui.selectedColor = 4;
        else if (key === '5' || key === 'e' || key === 'E') ui.selectedColor = 0;
        else if (key === 'c' || key === 'C') clearCanvasAction();
      } else {
        var num = parseInt(key, 10);
        if (num >= 1 && num <= 6) {
          submitLocalGuess(num - 1);
        }
      }
    }

    function onRemoteAction(playerId, action) {
      if (!isHost || !action || typeof action !== 'object') return;
      if (action.round !== state.round || state.phase !== 'drawing') return;

      if (action.type === 'paint' && playerId === state.drawerId && Array.isArray(action.cells)) {
        var sanitized = [];
        for (var i = 0; i < action.cells.length && i < 32; i++) {
          var pair = action.cells[i];
          if (Array.isArray(pair) && pair.length === 2) {
            var idx = Number(pair[0]) | 0;
            var col = Number(pair[1]) | 0;
            if (idx >= 0 && idx < CELL_COUNT && col >= 0 && col <= 4) {
              sanitized.push([idx, col]);
            }
          }
        }
        if (sanitized.length > 0 && applyPaintedCells(sanitized, false)) {
          if (typeof api.broadcastPublic === 'function') {
            api.broadcastPublic({
              type: 'paint',
              round: state.round,
              cells: sanitized
            });
          }
        }
      } else if (action.type === 'clear' && playerId === state.drawerId) {
        state.grid = emptyGrid();
        for (var k = 0; k < CELL_COUNT; k++) state.cellPop[k] = 0;
        if (typeof api.broadcastPublic === 'function') {
          api.broadcastPublic({ type: 'clear', round: state.round });
        }
      } else if (action.type === 'guess' && typeof action.word === 'string') {
        hostProcessGuess(playerId, action.word);
      }
    }

    function onPrivateData(payload) {
      if (!payload || typeof payload !== 'object') return;
      localSecret = {
        round: Number(payload.round) || state.round,
        isDrawer: Boolean(payload.isDrawer),
        secretWord: payload.isDrawer && typeof payload.secretWord === 'string' ? payload.secretWord : '',
        promptId: payload.isDrawer && typeof payload.promptId === 'string' ? payload.promptId : '',
        options: !payload.isDrawer && Array.isArray(payload.options) ? payload.options.slice(0, 6) : []
      };
      if (localSecret.round === state.round) {
        resetLocalRoundUi();
      }
    }

    function onPublicData(payload) {
      if (!payload || typeof payload !== 'object') return;
      if (payload.type === 'round_start') {
        state.round = Number(payload.round) || 1;
        if (typeof api.setTurnInfo === 'function') api.setTurnInfo(state.round, TOTAL_ROUNDS);
        state.phase = 'drawing';
        state.phaseTime = Number(payload.phaseTime) || DRAW_DURATION;
        state.elapsedInRound = 0;
        state.drawerId = payload.drawerId || localId;
        state.grid = emptyGrid();
        for (var i = 0; i < CELL_COUNT; i++) state.cellPop[i] = 0;
        state.correctList = [];
        state.drawerBonus = false;
        state.revealedWord = '';
        state.revealedPromptId = '';
        state.lastTickSec = 4;
        resetLocalRoundUi();
        if (api.sfx && typeof api.sfx.start === 'function' && state.round > 1) {
          api.sfx.start();
        }
      } else if (payload.type === 'paint' && payload.round === state.round && Array.isArray(payload.cells)) {
        applyPaintedCells(payload.cells, false);
      } else if (payload.type === 'clear' && payload.round === state.round) {
        state.grid = emptyGrid();
        for (var k = 0; k < CELL_COUNT; k++) state.cellPop[k] = 0;
      } else if (payload.type === 'guess_result' && payload.round === state.round) {
        if (payload.correct) {
          if (!hasGuessed(payload.playerId)) {
            state.correctList.push({
              playerId: payload.playerId,
              rank: payload.rank,
              points: payload.points
            });
          }
          if (payload.drawerBonusNow) state.drawerBonus = true;
          triggerGuessVisualFeedback(payload.playerId, true, payload.rank, payload.points, Boolean(payload.drawerBonusNow), '');
        } else {
          triggerGuessVisualFeedback(payload.playerId, false, 0, 0, false, payload.word || '');
        }
      } else if (payload.type === 'reveal' && payload.round === state.round) {
        state.phase = 'reveal';
        state.phaseTime = REVEAL_DURATION;
        state.revealedWord = payload.revealedWord || '';
        state.revealedPromptId = payload.revealedPromptId || '';
        if (Array.isArray(payload.correctList)) state.correctList = payload.correctList.slice();
        state.drawerBonus = Boolean(payload.drawerBonus);
        if (api.popup && state.revealedWord) {
          api.popup(180, 220, 'CEVAP: ' + state.revealedWord, '#00FF9D');
        }
      }
    }

    function destroy() {
      state.ended = true;
      ui.isPainting = false;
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
      id: 'piksel-karikatur',
      number: '24',
      title: 'Piksel Karikatür',
      genre: 'Parti',
      category: 'Parti',
      duration: 60,
      turnBased: true,
      totalRounds: 4,
      accent: '#00F0FF',
      ruleText: '8x8 tuvalde gizli kavramı çiz, diğerleri 6 şıktan en hızlı bilsin!',
      create: createGame
    });
  }
})();
