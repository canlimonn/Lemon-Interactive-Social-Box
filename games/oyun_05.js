/* Lemon Interactive - Social Box | Oyun 05: Kasa Şifresi */
(function () {
  'use strict';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;
  var ROUND_PAUSE = 1.4;
  var PROXIMITY_LIMIT = 10;
  var PROXIMITY_POINTS = 4;
  var CRACK_POINTS = 35;

  var HEAT_META = {
    none: { label: 'BEKLE', short: 'BEKLE', color: '#5F6A9E', segs: 0, bg: '#1B1E38' },
    ice: { label: 'BUZ GİBİ', short: 'BUZ', color: '#00F0FF', segs: 2, bg: '#0E2436' },
    cold: { label: 'SOĞUK', short: 'SOĞUK', color: '#4DA6FF', segs: 4, bg: '#122240' },
    warm: { label: 'ILIK', short: 'ILIK', color: '#FFE600', segs: 6, bg: '#2C2714' },
    hot: { label: 'SICAK!', short: 'SICAK', color: '#FF8C00', segs: 8, bg: '#331E12' },
    blazing: { label: 'ALAZ!', short: 'ALAZ', color: '#FF3366', segs: 9, bg: '#381224' },
    open: { label: 'AÇILDI!', short: 'AÇTI!', color: '#00FF9D', segs: 10, bg: '#0F3024' }
  };

  // Layout rects in 360x640 logical space
  var QUICK_BTNS = [
    { id: 'minus', label: '-1', x: 18, y: 152, w: 58, h: 44, fill: '#23284A', border: '#5564A8', textCol: '#FFFFFF' },
    { id: 'mid', label: 'ORTA', x: 84, y: 152, w: 192, h: 44, fill: '#252B52', border: '#FFE600', textCol: '#FFE600' },
    { id: 'plus', label: '+1', x: 284, y: 152, w: 58, h: 44, fill: '#23284A', border: '#5564A8', textCol: '#FFFFFF' }
  ];

  var KEYPAD_LAYOUT = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['del', '0', 'ok']
  ];

  var KEY_W = 102;
  var KEY_H = 68;
  var KEY_GAP_X = 9;
  var KEY_GAP_Y = 7;
  var KEY_START_X = 18;
  var KEY_START_Y = 204;

  var KEY_RECTS = [];
  (function buildKeyRects() {
    for (var r = 0; r < KEYPAD_LAYOUT.length; r++) {
      for (var c = 0; c < KEYPAD_LAYOUT[r].length; c++) {
        KEY_RECTS.push({
          id: KEYPAD_LAYOUT[r][c],
          x: KEY_START_X + c * (KEY_W + KEY_GAP_X),
          y: KEY_START_Y + r * (KEY_H + KEY_GAP_Y),
          w: KEY_W,
          h: KEY_H
        });
      }
    }
  })();

  function createLocalRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(Math.round(x + 2), Math.round(y + 4), Math.round(w), Math.round(h));
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(Math.round(x + 3), Math.round(y + 3), Math.round(w - 6), Math.round(h - 6));
    ctx.restore();
  }

  function drawText(ctx, text, x, y, size, color, align, outlineColor) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outlineColor);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 14) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      ctx.fillText(String(text), x + 2, y + 2);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function clamp(v, minV, maxV) {
    return Math.max(minV, Math.min(maxV, v));
  }

  function pad2(n) {
    var num = Math.max(0, Math.min(99, Math.round(n)));
    return num < 10 ? '0' + num : String(num);
  }

  function getHeatTier(diff) {
    if (diff === 0) return 'open';
    if (diff <= 5) return 'blazing';
    if (diff <= 10) return 'hot';
    if (diff <= 24) return 'warm';
    if (diff <= 42) return 'cold';
    return 'ice';
  }

  function getHistoryBadgeText(val, dir, tier) {
    var numStr = pad2(val);
    if (tier === 'open') return numStr + '★';
    if (tier === 'blazing') return numStr + '🔥';
    if (dir > 0) return numStr + '▲';
    if (dir < 0) return numStr + '▼';
    return numStr;
  }

  function hitRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function drawPadlockIcon(ctx, x, y, isOpen, accentColor) {
    ctx.save();
    // Shackle
    ctx.fillStyle = '#0B0C18';
    if (isOpen) {
      ctx.fillRect(x + 2, y - 5, 12, 8);
      ctx.fillStyle = '#00FF9D';
      ctx.fillRect(x + 3, y - 4, 3, 7);
      ctx.fillRect(x + 3, y - 4, 9, 3);
    } else {
      ctx.fillRect(x + 3, y - 2, 12, 8);
      ctx.fillStyle = '#C8D3F5';
      ctx.fillRect(x + 4, y - 1, 3, 7);
      ctx.fillRect(x + 11, y - 1, 3, 7);
      ctx.fillRect(x + 4, y - 1, 10, 3);
    }
    // Body
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(x, y + 5, 18, 13);
    ctx.fillStyle = isOpen ? '#00FF9D' : accentColor;
    ctx.fillRect(x + 2, y + 7, 14, 9);
    // Keyhole
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(x + 8, y + 9, 2, 4);
    ctx.restore();
  }

  function createGame(api) {
    var players = api.players || [];
    var localPlayerId = api.localPlayerId;
    var isHost = Boolean(api.isHost);

    // Separate deterministic RNGs so host bot actions never desync guest vault targets
    var targetRng = createLocalRng(((api.seed || 12345) ^ 0x13579BDF) >>> 0);
    var botRng = createLocalRng(((api.seed || 12345) ^ 0x5A5A5A5A) >>> 0);

    var vaultNumber = 0;
    var targetCode = 42;
    var prevTarget = -1;
    var elapsed = 0;
    var roundState = 'active'; // 'active' | 'celebrate'
    var celebrateTimer = 0;
    var winnerId = null;
    var winnerName = '';
    var winnerIsLocal = false;

    // Local input state
    var inputStr = '';
    var autoFilled = false;
    var localHistory = []; // latest 3: { value, dir, tier }
    var localHintTop = 'ŞİFREYİ GİR';
    var localHintSub = '00-99 ARASI TAHMİN';
    var localHintTier = 'none';
    var localDiffNorm = 0;
    var vaultPulse = 0;
    var errorFlash = 0;
    var pressedBtnId = null;
    var pressedTimer = 0;
    var confettiTimer = 0;

    // Per-player tracking
    var pState = {};

    function initPlayerStates() {
      pState = {};
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        pState[p.id] = {
          id: p.id,
          low: 0,
          high: 99,
          lastGuess: null,
          lastDir: 0,
          lastDiff: 99,
          tier: 'none',
          proxClaimed: false,
          flash: 0,
          botTimer: 0
        };
      }
    }

    function pickBotDelay(difficulty) {
      var r = botRng();
      if (difficulty === 'easy') {
        return 4.5 + r * 2.0;
      }
      if (difficulty === 'hard') {
        return 2.6 + r * 1.4;
      }
      return 3.2 + r * 1.6;
    }

    function scheduleInitialBots() {
      for (var i = 0; i < players.length; i++) {
        var p = players[i];
        var st = pState[p.id];
        if (!st || !p.isBot) continue;
        // Stagger start slightly so all bots never fire at the same instant
        st.botTimer = pickBotDelay(p.difficulty) * (0.65 + botRng() * 0.45);
      }
    }

    function chooseBotGuess(p, st) {
      var low = clamp(st.low, 0, 99);
      var high = clamp(st.high, low, 99);
      if (low === high) return low;

      var span = high - low;
      var guess;

      if (p.difficulty === 'easy') {
        // Wide random guess, occasionally wanders slightly past narrowed bounds
        var wLow = Math.max(0, low - 6);
        var wHigh = Math.min(99, high + 6);
        guess = Math.floor(wLow + botRng() * (wHigh - wLow + 1));
      } else if (p.difficulty === 'hard') {
        // Smart binary search with slight human jitter
        var mid = Math.floor((low + high) / 2);
        var maxJit = Math.max(1, Math.floor(span * 0.1));
        var jit = Math.floor((botRng() * 2 - 1) * maxJit);
        guess = clamp(mid + jit, low, high);
      } else {
        // Normal: biased toward the middle half of [low, high]
        var midN = (low + high) / 2;
        var spread = Math.max(1, span * 0.36);
        guess = Math.round(midN + (botRng() * 2 - 1) * spread);
        guess = clamp(guess, low, high);
      }

      // Avoid repeating the exact same last guess if interval has > 1 option
      if (st.lastGuess !== null && guess === st.lastGuess && span >= 1) {
        guess = guess < high ? guess + 1 : guess - 1;
      }
      return clamp(guess, 0, 99);
    }

    function findPlayer(playerId) {
      for (var i = 0; i < players.length; i++) {
        if (players[i].id === playerId) return players[i];
      }
      return null;
    }

    function startNewVault() {
      vaultNumber += 1;
      var next = Math.floor(targetRng() * 100);
      if (next === prevTarget) {
        next = (next + 17 + Math.floor(targetRng() * 60)) % 100;
      }
      targetCode = next;
      prevTarget = next;
      roundState = 'active';
      celebrateTimer = 0;
      winnerId = null;
      winnerName = '';
      winnerIsLocal = false;

      inputStr = '';
      autoFilled = false;
      localHistory = [];
      localHintTop = 'ŞİFREYİ GİR';
      localHintSub = '00-99 ARASI TAHMİN';
      localHintTier = 'none';
      localDiffNorm = 0;
      vaultPulse = 0.6;
      errorFlash = 0;

      for (var i = 0; i < players.length; i++) {
        var st = pState[players[i].id];
        if (!st) continue;
        st.low = 0;
        st.high = 99;
        st.lastGuess = null;
        st.lastDir = 0;
        st.lastDiff = 99;
        st.tier = 'none';
        st.proxClaimed = false;
        st.flash = 0;
      }
      scheduleInitialBots();
    }

    function getLocalMidpoint() {
      var st = pState[localPlayerId];
      if (!st) return 50;
      return Math.floor((st.low + st.high) / 2);
    }

    function spawnVaultConfetti() {
      var colors = ['#00FF9D', '#FFE600', '#00F0FF', '#FF3366', '#B366FF'];
      for (var i = 0; i < 4; i++) {
        api.burst(55 + i * 82, 74 + (i % 2) * 18, colors[i % colors.length], 10);
      }
    }

    function applyGuess(playerId, rawVal, fromRemote) {
      if (roundState !== 'active') return;
      var p = findPlayer(playerId);
      var st = pState[playerId];
      if (!p || !st) return;

      var val = clamp(Math.round(Number(rawVal)), 0, 99);
      if (isNaN(val)) return;

      var diff = Math.abs(targetCode - val);
      var dir = 0;
      if (val < targetCode) dir = 1;
      else if (val > targetCode) dir = -1;

      var tier = getHeatTier(diff);

      st.lastGuess = val;
      st.lastDir = dir;
      st.lastDiff = diff;
      st.tier = tier;
      st.flash = 1.0;

      if (dir > 0 && val + 1 > st.low) {
        st.low = clamp(val + 1, 0, 99);
      } else if (dir < 0 && val - 1 < st.high) {
        st.high = clamp(val - 1, 0, 99);
      }

      var isLocal = playerId === localPlayerId;

      // Guest relays every valid guess (including exact vault crack) to host
      if (isLocal && !isHost && !fromRemote && typeof api.sendAction === 'function') {
        api.sendAction({ type: 'guess', value: val, vaultNumber: vaultNumber });
      }

      if (diff === 0) {
        // Vault opened!
        roundState = 'celebrate';
        celebrateTimer = ROUND_PAUSE;
        winnerId = playerId;
        winnerName = p.name;
        winnerIsLocal = isLocal;
        confettiTimer = 0.28;

        if (isHost) {
          api.addScore(playerId, CRACK_POINTS);
        }

        if (isLocal) {
          localHintTop = '🎯 AÇILDI!';
          localHintSub = 'SEN +' + CRACK_POINTS + ' PUAN!';
          localHintTier = 'open';
          localDiffNorm = 1;
          localHistory.unshift({ value: val, dir: 0, tier: 'open' });
          if (localHistory.length > 3) localHistory.length = 3;
          inputStr = pad2(val);
          autoFilled = true;
          api.sfx.win();
          api.popup(180, 286, '+' + CRACK_POINTS + ' AÇILDI!', '#00FF9D');
        } else {
          localHintTop = '🎯 AÇILDI!';
          localHintSub = p.name.slice(0, 8) + ' BULDU (' + pad2(targetCode) + ')';
          localHintTier = 'open';
          localDiffNorm = 1;
          api.sfx.bad();
          api.popup(180, 286, p.name.slice(0, 7) + ' +' + CRACK_POINTS, p.color || '#FFE600');
        }

        vaultPulse = 1.0;
        api.shake(10);
        spawnVaultConfetti();
        return;
      }

      // Proximity bonus (+4 once per vault per player when diff <= 10)
      var awardedProx = false;
      if (diff <= PROXIMITY_LIMIT && !st.proxClaimed) {
        st.proxClaimed = true;
        awardedProx = true;
        if (isHost) {
          api.addScore(playerId, PROXIMITY_POINTS);
        }
      }

      if (isLocal) {
        localHintTier = tier;
        localDiffNorm = clamp(1 - diff / 99, 0.08, 0.96);
        localHistory.unshift({ value: val, dir: dir, tier: tier });
        if (localHistory.length > 3) localHistory.length = 3;

        if (dir > 0) {
          localHintTop = '▲ DAHA YÜKSEK';
        } else {
          localHintTop = '▼ DAHA DÜŞÜK';
        }

        if (tier === 'blazing') {
          localHintSub = '🔥 ÇOK SICAK! (FARK≤5)';
          api.sfx.combo(4);
          api.burst(235, 72, '#FF3366', 12);
          api.shake(4);
        } else if (tier === 'hot') {
          localHintSub = '♨ SICAK! (FARK≤10)';
          api.sfx.combo(2);
          api.burst(235, 72, '#FF8C00', 8);
        } else if (tier === 'warm') {
          localHintSub = 'ILIK • ARALIK ' + pad2(st.low) + '-' + pad2(st.high);
          api.sfx.good();
        } else if (tier === 'cold') {
          localHintSub = '❄ SOĞUK • ' + pad2(st.low) + '-' + pad2(st.high);
          api.sfx.tap();
        } else {
          localHintSub = 'BUZ GİBİ • ' + pad2(st.low) + '-' + pad2(st.high);
          api.sfx.tap();
        }

        if (awardedProx) {
          api.popup(180, 134, '+' + PROXIMITY_POINTS + ' YAKIN!', '#FFE600');
        }
        vaultPulse = 0.7;
        inputStr = '';
        autoFilled = false;
      }
    }

    function submitLocalInput() {
      if (roundState !== 'active') return;
      if (!inputStr.length) {
        errorFlash = 0.35;
        api.sfx.bad();
        api.popup(72, 68, 'SAYI GİR!', '#FF3366');
        return;
      }
      var num = parseInt(inputStr, 10);
      if (isNaN(num)) {
        errorFlash = 0.35;
        return;
      }
      applyGuess(localPlayerId, clamp(num, 0, 99), false);
    }

    function pressDigit(digitStr) {
      if (roundState !== 'active') return;
      if (autoFilled || inputStr.length >= 2) {
        inputStr = digitStr;
        autoFilled = false;
      } else {
        inputStr += digitStr;
      }
      api.sfx.tap();
    }

    function pressBackspace() {
      if (roundState !== 'active') return;
      if (inputStr.length > 0) {
        inputStr = inputStr.slice(0, -1);
      }
      autoFilled = false;
      api.sfx.tap();
    }

    function pressQuickAction(id) {
      if (roundState !== 'active') return;
      pressedBtnId = id;
      pressedTimer = 0.12;
      if (id === 'mid') {
        inputStr = pad2(getLocalMidpoint());
        autoFilled = true;
        api.sfx.tap();
        api.burst(180, 174, '#FFE600', 6);
        return;
      }
      var cur;
      if (inputStr.length > 0) {
        cur = parseInt(inputStr, 10);
      } else {
        cur = getLocalMidpoint();
      }
      if (isNaN(cur)) cur = 50;
      if (id === 'minus') {
        inputStr = pad2(clamp(cur - 1, 0, 99));
      } else if (id === 'plus') {
        inputStr = pad2(clamp(cur + 1, 0, 99));
      }
      autoFilled = true;
      api.sfx.tap();
    }

    function pressKeyId(id) {
      pressedBtnId = id;
      pressedTimer = 0.12;
      if (id === 'del') {
        pressBackspace();
      } else if (id === 'ok') {
        submitLocalInput();
      } else {
        pressDigit(id);
      }
    }

    // Initialize states and first vault
    initPlayerStates();
    startNewVault();

    // Render helpers
    function renderBackground(ctx) {
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle vault wall steel panels
      ctx.strokeStyle = 'rgba(72, 86, 148, 0.18)';
      ctx.lineWidth = 2;
      for (var y = 0; y < LOGICAL_H; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(LOGICAL_W, y);
        ctx.stroke();
      }
      for (var x = 0; x < LOGICAL_W; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, LOGICAL_H);
        ctx.stroke();
      }

      // Soft ambient tint reacting to local heat tier
      var meta = HEAT_META[localHintTier] || HEAT_META.none;
      if (localHintTier !== 'none') {
        var glowAlpha = localHintTier === 'open' ? 0.18 : localHintTier === 'blazing' ? 0.14 : 0.08;
        ctx.save();
        ctx.globalAlpha = glowAlpha + Math.sin(elapsed * 6) * 0.03;
        ctx.fillStyle = meta.color;
        ctx.fillRect(0, 0, LOGICAL_W, 160);
        ctx.restore();
      }
    }

    function renderVaultScreen(ctx) {
      var meta = HEAT_META[localHintTier] || HEAT_META.none;
      var borderColor = errorFlash > 0 ? '#FF3366' : (localHintTier === 'none' ? '#FF3366' : meta.color);
      var localSt = pState[localPlayerId] || { low: 0, high: 99 };

      // Outer brushed steel bezel
      drawBox(ctx, 12, 8, 336, 136, '#171A30', borderColor, '#070812');

      // Corner rivets
      ctx.fillStyle = '#536094';
      ctx.fillRect(18, 14, 4, 4);
      ctx.fillRect(338, 14, 4, 4);
      ctx.fillRect(18, 134, 4, 4);
      ctx.fillRect(338, 134, 4, 4);

      // Header bar: KASA #N | padlock icon | range badge
      ctx.fillStyle = '#0D1022';
      ctx.fillRect(22, 16, 316, 20);
      drawText(ctx, 'KASA #' + vaultNumber, 62, 26, 12, '#FFE600', 'center', '#090A14');

      drawPadlockIcon(ctx, 171, 18, roundState === 'celebrate', borderColor);

      // Status LED blink
      var ledOn = Math.floor(elapsed * 4) % 2 === 0;
      ctx.fillStyle = roundState === 'celebrate' ? '#00FF9D' : (ledOn ? '#FF3366' : '#5E1B2F');
      ctx.fillRect(198, 23, 6, 6);

      var rangeLabel = pad2(localSt.low) + '-' + pad2(localSt.high);
      drawText(ctx, 'ARALIK ' + rangeLabel, 290, 26, 11, '#00F0FF', 'center', '#090A14');

      // Two large digit slots
      var d0 = inputStr.length >= 1 ? inputStr[0] : '';
      var d1 = inputStr.length >= 2 ? inputStr[1] : '';
      var activeSlot = roundState === 'celebrate' ? -1 : inputStr.length;
      var cursorOn = Math.floor(elapsed * 3.5) % 2 === 0;

      for (var s = 0; s < 2; s++) {
        var sx = 24 + s * 48;
        var sy = 42;
        var sw = 44;
        var sh = 60;
        var ch = s === 0 ? d0 : d1;
        var isCur = activeSlot === s;
        var sBorder = roundState === 'celebrate' ? '#00FF9D' : (errorFlash > 0 ? '#FF3366' : (isCur ? '#FFE600' : '#4C5B9E'));
        var sFill = roundState === 'celebrate' ? '#0D2E22' : '#0B0E1D';

        drawBox(ctx, sx, sy, sw, sh, sFill, sBorder, '#060710');

        // Subtle scanlines inside digit box
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        for (var ly = sy + 6; ly < sy + sh - 4; ly += 6) {
          ctx.fillRect(sx + 4, ly, sw - 8, 2);
        }

        if (ch) {
          var digCol = roundState === 'celebrate' ? '#00FF9D' : (autoFilled ? '#FFE600' : '#00F0FF');
          drawText(ctx, ch, sx + sw / 2, sy + sh / 2 + 2, 34, digCol, 'center', '#060710');
        } else if (isCur && cursorOn) {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(sx + 12, sy + sh - 16, sw - 24, 4);
        } else {
          drawText(ctx, '_', sx + sw / 2, sy + sh / 2 + 2, 26, '#394375', 'center', null);
        }
      }

      // Hint band box (right side)
      var hx = 124;
      var hy = 42;
      var hw = 212;
      var hh = 60;
      drawBox(ctx, hx, hy, hw, hh, meta.bg, meta.color, '#060710');

      // Subtle CRT scanline sheen
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (var sl = hy + 6; sl < hy + hh - 4; sl += 5) {
        ctx.fillRect(hx + 3, sl, hw - 6, 1);
      }

      var pulseLift = vaultPulse > 0.1 ? Math.sin(vaultPulse * Math.PI) * 1.5 : 0;
      drawText(ctx, localHintTop, hx + hw / 2, hy + 20 - pulseLift, 14, meta.color, 'center', '#080912');
      drawText(ctx, localHintSub, hx + hw / 2, hy + 40, 10, '#F0F4FF', 'center', '#080912');

      // Mini heat progress bar along bottom edge of hint band
      var barX = hx + 8;
      var barY = hy + 50;
      var barW = hw - 16;
      ctx.fillStyle = '#0A0D1A';
      ctx.fillRect(barX, barY, barW, 5);
      if (localDiffNorm > 0) {
        ctx.fillStyle = meta.color;
        ctx.fillRect(barX, barY, Math.round(barW * localDiffNorm), 5);
      }

      // Mini history badges row (y=110..136)
      drawText(ctx, 'GEÇMİŞ:', 50, 123, 10, '#8C97C9', 'center', null);

      for (var h = 0; h < 3; h++) {
        var bx = 84 + h * 85;
        var by = 110;
        var bw = 80;
        var bh = 25;
        var entry = localHistory[h];
        if (entry) {
          var hMeta = HEAT_META[entry.tier] || HEAT_META.cold;
          drawBox(ctx, bx, by, bw, bh, hMeta.bg, hMeta.color, null);
          var badgeTxt = getHistoryBadgeText(entry.value, entry.dir, entry.tier);
          drawText(ctx, badgeTxt, bx + bw / 2, by + bh / 2 + 1, 11, '#FFFFFF', 'center', '#080912');
        } else {
          ctx.fillStyle = '#101326';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = '#2B335C';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
          drawText(ctx, '--', bx + bw / 2, by + bh / 2 + 1, 11, '#444F80', 'center', null);
        }
      }
    }

    function renderQuickStrip(ctx) {
      var mid = getLocalMidpoint();
      for (var i = 0; i < QUICK_BTNS.length; i++) {
        var b = QUICK_BTNS[i];
        var isPressed = pressedBtnId === b.id && pressedTimer > 0;
        var oy = isPressed ? 2 : 0;
        var fill = isPressed ? '#374178' : b.fill;
        var label = b.id === 'mid' ? ('ORTA: ' + pad2(mid) + ' (±)') : b.label;
        drawBox(ctx, b.x, b.y + oy, b.w, b.h, fill, b.border, isPressed ? null : '#070812');
        drawText(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + oy + 1, b.id === 'mid' ? 13 : 16, b.textCol, 'center', '#070812');
      }
    }

    function renderKeypad(ctx) {
      var readyToSubmit = inputStr.length > 0 && roundState === 'active';
      for (var i = 0; i < KEY_RECTS.length; i++) {
        var k = KEY_RECTS[i];
        var isPressed = pressedBtnId === k.id && pressedTimer > 0;
        var oy = isPressed ? 3 : 0;

        var fill = '#1E2342';
        var border = '#4C5B9E';
        var textCol = '#FFFFFF';
        var label = k.id;
        var fontSize = 26;

        if (k.id === 'del') {
          fill = isPressed ? '#8A1C3C' : '#3E162B';
          border = '#FF3366';
          textCol = '#FFD6E0';
          label = 'SİL';
          fontSize = 18;
        } else if (k.id === 'ok') {
          var glow = readyToSubmit && Math.floor(elapsed * 5) % 2 === 0;
          fill = isPressed ? '#00B870' : (glow ? '#0FA66C' : '#0E4D39');
          border = '#00FF9D';
          textCol = '#FFFFFF';
          label = 'GİR';
          fontSize = 20;
        } else if (isPressed) {
          fill = '#353F73';
          border = '#00F0FF';
          textCol = '#00F0FF';
        }

        drawBox(ctx, k.x, k.y + oy, k.w, k.h, fill, border, isPressed ? null : '#070812');

        // Crisp bevel highlight inside digit keys
        if (k.id !== 'ok' && k.id !== 'del') {
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(k.x + 6, k.y + oy + 6, k.w - 12, 8);
        }

        drawText(ctx, label, k.x + k.w / 2, k.y + k.h / 2 + oy + 1, fontSize, textCol, 'center', '#070812');
      }

      // Overlay subtle lock banner during celebration without covering keypad entirely
      if (roundState === 'celebrate') {
        var banCol = winnerIsLocal ? '#00FF9D' : '#FFE600';
        drawBox(ctx, 32, 310, 296, 86, 'rgba(13, 16, 34, 0.96)', banCol, '#05060D');
        drawText(ctx, 'KASA #' + vaultNumber + ' AÇILDI!', 180, 336, 17, banCol, 'center', '#05060D');
        drawText(ctx, 'ŞİFRE: ' + pad2(targetCode) + ' • ' + winnerName.slice(0, 8), 180, 360, 14, '#FFFFFF', 'center', '#05060D');
        drawText(ctx, 'YENİ KASA GELİYOR...', 180, 381, 10, '#00F0FF', 'center', null);
      }
    }

    function renderHeatRadar(ctx) {
      drawBox(ctx, 12, 508, 336, 120, '#14172B', '#3E4782', '#070812');

      // Header strip
      drawText(ctx, 'CANLI ISI RADARI', 76, 520, 9, '#00F0FF', 'center', null);
      drawText(ctx, 'BUZ → ILIK → SICAK → ALAZ', 256, 520, 8, '#95A0D1', 'center', null);

      ctx.fillStyle = '#262E54';
      ctx.fillRect(18, 526, 324, 1);

      var rowStartY = 530;
      var rowH = 22;
      var rowGap = 2;

      for (var i = 0; i < Math.min(4, players.length); i++) {
        var p = players[i];
        var st = pState[p.id];
        if (!st) continue;
        var meta = HEAT_META[st.tier] || HEAT_META.none;
        var ry = rowStartY + i * (rowH + rowGap);

        // Row bg highlight
        if (st.flash > 0.05) {
          ctx.save();
          ctx.globalAlpha = 0.25 * st.flash;
          ctx.fillStyle = meta.color;
          ctx.fillRect(18, ry, 324, rowH);
          ctx.restore();
        } else if (p.id === localPlayerId) {
          ctx.fillStyle = 'rgba(255, 230, 0, 0.08)';
          ctx.fillRect(18, ry, 324, rowH);
        }

        // Player color pip
        ctx.fillStyle = p.color || '#FFE600';
        ctx.fillRect(18, ry + 3, 3, rowH - 6);

        // Avatar
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, 24, ry + 2, 18);
        }

        // Player name
        var nm = p.name.slice(0, 6);
        var nameCol = p.id === localPlayerId ? '#FFE600' : '#E8ECFF';
        drawText(ctx, nm, 46, ry + rowH / 2 + 1, 10, nameCol, 'left', null);

        // Last guess badge
        var guessTxt = '--';
        if (st.lastGuess !== null) {
          var arrow = st.tier === 'open' ? '★' : (st.lastDir > 0 ? '▲' : '▼');
          guessTxt = pad2(st.lastGuess) + arrow;
        }
        ctx.fillStyle = '#0B0E1D';
        ctx.fillRect(104, ry + 3, 40, 16);
        drawText(ctx, guessTxt, 124, ry + rowH / 2 + 1, 10, st.lastGuess !== null ? meta.color : '#4F5A8A', 'center', null);

        // Segmented pixel heat bar (10 blocks)
        var barX = 150;
        var barY = ry + 6;
        var segW = 11;
        var segGap = 2;
        var segH = 10;
        for (var sg = 0; sg < 10; sg++) {
          var sx = barX + sg * (segW + segGap);
          var filled = sg < meta.segs;
          if (filled) {
            var pulseAlpha = st.tier === 'blazing' || st.tier === 'open' ? (0.78 + Math.sin(elapsed * 12 + sg) * 0.22) : 1;
            ctx.save();
            ctx.globalAlpha = pulseAlpha;
            ctx.fillStyle = meta.color;
            ctx.fillRect(sx, barY, segW, segH);
            ctx.restore();
          } else {
            ctx.fillStyle = '#1E2442';
            ctx.fillRect(sx, barY, segW, segH);
          }
        }

        // Status label
        drawText(ctx, meta.short, 312, ry + rowH / 2 + 1, 9, meta.color, 'center', null);
      }
    }

    return {
      start: function () {
        elapsed = 0;
        scheduleInitialBots();
      },

      update: function (dt) {
        elapsed += dt;

        if (vaultPulse > 0) vaultPulse = Math.max(0, vaultPulse - dt * 2.2);
        if (errorFlash > 0) errorFlash = Math.max(0, errorFlash - dt * 2.5);
        if (pressedTimer > 0) {
          pressedTimer = Math.max(0, pressedTimer - dt);
          if (pressedTimer === 0) pressedBtnId = null;
        }

        // Fade row flashes
        for (var i = 0; i < players.length; i++) {
          var st = pState[players[i].id];
          if (st && st.flash > 0) {
            st.flash = Math.max(0, st.flash - dt * 1.4);
          }
        }

        // Celebration countdown between vaults
        if (roundState === 'celebrate') {
          celebrateTimer -= dt;
          confettiTimer -= dt;
          if (confettiTimer <= 0 && celebrateTimer > 0.3) {
            confettiTimer = 0.38;
            api.burst(90 + Math.floor(botRng() * 180), 68 + Math.floor(botRng() * 44), winnerIsLocal ? '#00FF9D' : '#FFE600', 8);
          }
          if (celebrateTimer <= 0) {
            startNewVault();
          }
          return;
        }

        // Host runs AI bots
        if (isHost) {
          for (var b = 0; b < players.length; b++) {
            var bp = players[b];
            if (!bp.isBot) continue;
            var bst = pState[bp.id];
            if (!bst) continue;
            bst.botTimer -= dt;
            if (bst.botTimer <= 0) {
              var guess = chooseBotGuess(bp, bst);
              applyGuess(bp.id, guess, false);
              if (roundState !== 'active') break;
              bst.botTimer = pickBotDelay(bp.difficulty);
            }
          }
        }
      },

      render: function (ctx) {
        renderBackground(ctx);
        renderVaultScreen(ctx);
        renderQuickStrip(ctx);
        renderKeypad(ctx);
        renderHeatRadar(ctx);
      },

      onPointerDown: function (x, y) {
        if (roundState !== 'active') return;

        for (var q = 0; q < QUICK_BTNS.length; q++) {
          if (hitRect(x, y, QUICK_BTNS[q])) {
            pressQuickAction(QUICK_BTNS[q].id);
            return;
          }
        }

        for (var k = 0; k < KEY_RECTS.length; k++) {
          if (hitRect(x, y, KEY_RECTS[k])) {
            pressKeyId(KEY_RECTS[k].id);
            return;
          }
        }
      },

      onKeyDown: function (key) {
        if (roundState !== 'active') return;
        if (/^[0-9]$/.test(key)) {
          pressKeyId(key);
        } else if (key === 'Backspace' || key === 'Delete') {
          pressKeyId('del');
        } else if (key === 'Enter') {
          pressKeyId('ok');
        } else if (key === 'ArrowUp' || key === '+') {
          pressQuickAction('plus');
        } else if (key === 'ArrowDown' || key === '-') {
          pressQuickAction('minus');
        }
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !action || typeof action !== 'object') return;
        if (action.type === 'guess' && typeof action.value === 'number') {
          if (typeof action.vaultNumber === 'number' && action.vaultNumber !== vaultNumber) {
            return;
          }
          applyGuess(playerId, action.value, true);
        }
      },

      destroy: function () {
        pressedBtnId = null;
      }
    };
  }

  window.LemonBox.registerGame({
    id: 'kasa-sifresi',
    number: '05',
    title: 'Kasa Şifresi',
    genre: 'Tahmin',
    duration: 50,
    accent: '#FF3366',
    ruleText: 'İpuçlarıyla 0-99 arası şifreyi ilk bul!',
    create: createGame
  });
})();
