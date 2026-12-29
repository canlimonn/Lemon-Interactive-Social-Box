/* Lemon Interactive - Social Box | 03: Neon Hafıza */
(function () {
  'use strict';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;
  var STORAGE_KEY = 'lemonbox_profile_v1';

  // 4 dev arcade pad tanımı (2x2, 154x176 px, x: [18..342], y: [108..476])
  var PAD_W = 154;
  var PAD_H = 176;
  var PAD_GAP_X = 16;
  var PAD_GAP_Y = 16;
  var PAD_START_X = 18;
  var PAD_START_Y = 108;

  var PADS = [
    {
      id: 0,
      label: 'ÜÇGEN',
      keyHint: '1',
      x: PAD_START_X,
      y: PAD_START_Y,
      w: PAD_W,
      h: PAD_H,
      color: '#FFE600',
      bright: '#FFF9B0',
      dark: '#3D3508',
      mid: '#7A6B0C',
      rim: '#B89F00',
      freq: 329.63,
      icon: [
        '....X....',
        '...XXX...',
        '...XXX...',
        '..XXXXX..',
        '..XXXXX..',
        '.XXXXXXX.',
        '.XXXXXXX.',
        'XXXXXXXXX',
        'XXXXXXXXX'
      ]
    },
    {
      id: 1,
      label: 'ELMAS',
      keyHint: '2',
      x: PAD_START_X + PAD_W + PAD_GAP_X,
      y: PAD_START_Y,
      w: PAD_W,
      h: PAD_H,
      color: '#00F0FF',
      bright: '#C4FBFF',
      dark: '#06333D',
      mid: '#0D6A7D',
      rim: '#00B6C2',
      freq: 440.0,
      icon: [
        '....X....',
        '...XXX...',
        '..XXXXX..',
        '.XXXXXXX.',
        'XXXXXXXXX',
        '.XXXXXXX.',
        '..XXXXX..',
        '...XXX...',
        '....X....'
      ]
    },
    {
      id: 2,
      label: 'DAİRE',
      keyHint: '3',
      x: PAD_START_X,
      y: PAD_START_Y + PAD_H + PAD_GAP_Y,
      w: PAD_W,
      h: PAD_H,
      color: '#FF3366',
      bright: '#FFC2D1',
      dark: '#3F0A1B',
      mid: '#87173B',
      rim: '#C91D4D',
      freq: 554.37,
      icon: [
        '..XXXXX..',
        '.XXXXXXX.',
        'XXXXXXXXX',
        'XXXXXXXXX',
        'XXXXXXXXX',
        'XXXXXXXXX',
        'XXXXXXXXX',
        '.XXXXXXX.',
        '..XXXXX..'
      ]
    },
    {
      id: 3,
      label: 'YILDIZ',
      keyHint: '4',
      x: PAD_START_X + PAD_W + PAD_GAP_X,
      y: PAD_START_Y + PAD_H + PAD_GAP_Y,
      w: PAD_W,
      h: PAD_H,
      color: '#00FF9D',
      bright: '#CCFFEB',
      dark: '#063625',
      mid: '#0E7551',
      rim: '#00B871',
      freq: 659.25,
      icon: [
        '....X....',
        '...XXX...',
        '...XXX...',
        'XXXXXXXXX',
        '.XXXXXXX.',
        '..XXXXX..',
        '.XXX.XXX.',
        '.XX...XX.',
        'X.......X'
      ]
    }
  ];

  // Her pad için benzersiz chiptune nota sentezleyici
  var noteAudioCtx = null;

  function isAudioMuted() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        return Boolean(parsed && parsed.muted);
      }
    } catch (_) {
      // depolama okuma hatalarını yoksay
    }
    return false;
  }

  function playPadNote(padIndex, durationSec, isSoft) {
    if (isAudioMuted()) return;
    var pad = PADS[padIndex];
    if (!pad) return;
    try {
      if (!noteAudioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        noteAudioCtx = new AC();
      }
      if (noteAudioCtx.state === 'suspended') {
        noteAudioCtx.resume().catch(function () {});
      }
      var now = noteAudioCtx.currentTime;
      var dur = Math.max(0.08, Math.min(0.45, durationSec || 0.2));
      var vol = isSoft ? 0.048 : 0.075;

      var osc = noteAudioCtx.createOscillator();
      var oscSub = noteAudioCtx.createOscillator();
      var gain = noteAudioCtx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(pad.freq, now);
      oscSub.type = 'triangle';
      oscSub.frequency.setValueAtTime(pad.freq * 0.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(gain);
      oscSub.connect(gain);
      gain.connect(noteAudioCtx.destination);

      osc.start(now);
      oscSub.start(now);
      osc.stop(now + dur + 0.02);
      oscSub.stop(now + dur + 0.02);
    } catch (_) {
      // ses çalma hatasını yoksay
    }
  }

  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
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
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 14) + 'px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawPixelIcon(ctx, matrix, cx, cy, pixelSize, color, outlineColor, highlightColor) {
    var rows = matrix.length;
    var cols = matrix[0].length;
    var totalW = cols * pixelSize;
    var totalH = rows * pixelSize;
    var ox = Math.round(cx - totalW / 2);
    var oy = Math.round(cy - totalH / 2);
    var r, c, px, py;

    if (outlineColor) {
      ctx.fillStyle = outlineColor;
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          if (matrix[r][c] === 'X') {
            px = ox + c * pixelSize;
            py = oy + r * pixelSize;
            ctx.fillRect(px - 2, py - 2, pixelSize + 4, pixelSize + 4);
          }
        }
      }
    }

    ctx.fillStyle = color;
    for (r = 0; r < rows; r++) {
      for (c = 0; c < cols; c++) {
        if (matrix[r][c] === 'X') {
          ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, pixelSize);
        }
      }
    }

    if (highlightColor) {
      ctx.fillStyle = highlightColor;
      for (r = 0; r < Math.min(3, rows); r++) {
        for (c = 0; c < cols; c++) {
          if (matrix[r][c] === 'X') {
            ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, Math.max(2, Math.floor(pixelSize * 0.45)));
          }
        }
      }
    }
  }

  function getBotAccuracy(difficulty) {
    if (difficulty === 'hard') return 0.90;
    if (difficulty === 'easy') return 0.60;
    return 0.76;
  }

  function getBotStepDelay(difficulty, rng) {
    if (difficulty === 'hard') return 0.28 + rng() * 0.18;
    if (difficulty === 'easy') return 0.56 + rng() * 0.32;
    return 0.40 + rng() * 0.24;
  }

  function truncateName(name, maxLen) {
    var s = String(name || 'Oyuncu');
    return s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function createGame(api) {
    var players = api.players || [];
    var localId = api.localPlayerId;
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    // Oyun durumları: 'intro' | 'showing' | 'input' | 'mistake' | 'success'
    var phase = 'intro';
    var phaseTimer = 0.45;
    var elapsedTime = 0;

    var round = 1;
    var sequence = [];
    var showIdx = 0;
    var showSub = 'gap'; // 'on' | 'gap'
    var showTimer = 0;
    var isReplay = false;
    var retryUsed = false;

    var inputIdx = 0;
    var combo = 0;
    var bestLength = 0;
    var bannerText = 'HAZIRLAN...';
    var bannerBg = '#1C1336';
    var bannerBorder = '#B366FF';
    var bannerColor = '#E7CFFF';

    // Pad animasyon durumları
    var padLit = [0, 0, 0, 0];
    var padPress = [0, 0, 0, 0];
    var padError = [0, 0, 0, 0];
    var screenFlash = 0;
    var screenFlashColor = '#FF3366';

    // Oyuncu bazlı mini durumlar (skorlar api üzerinden yönetilir)
    var pState = {};
    var i;
    for (i = 0; i < players.length; i++) {
      var p = players[i];
      pState[p.id] = {
        id: p.id,
        isBot: Boolean(p.isBot),
        isLocal: p.id === localId,
        difficulty: p.difficulty || 'normal',
        solved: 0,
        status: 'WAIT', // 'WAIT' | 'WATCH' | 'THINK' | 'OK' | 'MISS'
        progress: 0,
        targetLen: 3,
        botActive: false,
        botStep: 0,
        botTimer: 0,
        botRetried: false,
        pulse: 0
      };
    }

    function setBanner(text, bg, border, color) {
      bannerText = text;
      bannerBg = bg;
      bannerBorder = border;
      bannerColor = color;
    }

    function pickNextPad(prev) {
      var candidate = Math.floor(rng() * 4);
      // Aynı pad'in arka arkaya 3 kez gelme ihtimalini azalt
      if (candidate === prev && rng() < 0.65) {
        candidate = (candidate + 1 + Math.floor(rng() * 3)) % 4;
      }
      return candidate;
    }

    function buildRoundSequence(extend) {
      var targetLen = Math.min(12, 2 + round);
      if (extend && sequence.length > 0 && sequence.length < targetLen) {
        while (sequence.length < targetLen) {
          var last = sequence[sequence.length - 1];
          sequence.push(pickNextPad(last));
        }
      } else {
        sequence = [];
        var prev = -1;
        for (var k = 0; k < targetLen; k++) {
          var nxt = pickNextPad(prev);
          sequence.push(nxt);
          prev = nxt;
        }
      }
      if (targetLen > bestLength && round > 1) {
        // Sadece çözülenler bestLength günceller
      }
    }

    function getStepDurations() {
      var baseOn = Math.max(0.28, 0.46 - (round - 1) * 0.025);
      var baseGap = Math.max(0.11, 0.19 - (round - 1) * 0.012);
      if (isReplay) {
        return { on: baseOn * 0.72, gap: baseGap * 0.68 };
      }
      return { on: baseOn, gap: baseGap };
    }

    function setAllStatuses(status) {
      for (var k = 0; k < players.length; k++) {
        var st = pState[players[k].id];
        if (!st) continue;
        if (status === 'WATCH' || status === 'WAIT') {
          st.status = status;
          st.progress = 0;
          st.targetLen = sequence.length;
          st.botActive = false;
        }
      }
    }

    function beginShowing(replayMode) {
      isReplay = Boolean(replayMode);
      phase = 'showing';
      showIdx = 0;
      showSub = 'gap';
      showTimer = isReplay ? 0.16 : 0.24;
      inputIdx = 0;
      setBanner(
        isReplay ? 'TEKRAR İZLE!' : 'İZLE!',
        isReplay ? '#381022' : '#261347',
        isReplay ? '#FF3366' : '#B366FF',
        isReplay ? '#FF9BB5' : '#E2BDFF'
      );
      for (var k = 0; k < players.length; k++) {
        var st = pState[players[k].id];
        if (!st) continue;
        if (st.isLocal) {
          st.status = 'WATCH';
          st.progress = 0;
          st.targetLen = sequence.length;
        } else if (st.isBot && !isReplay) {
          st.status = 'WATCH';
          st.progress = 0;
          st.targetLen = sequence.length;
        }
      }
    }

    function beginInputPhase() {
      phase = 'input';
      inputIdx = 0;
      setBanner('SENDE!', '#0A2E25', '#00FF9D', '#B6FFE2');

      var localSt = pState[localId];
      if (localSt) {
        localSt.status = 'THINK';
        localSt.progress = 0;
        localSt.targetLen = sequence.length;
      }

      // Her yeni tur gösterimi bittiğinde botlar kendi bellek oranıyla simülasyon yapar
      if (!isReplay) {
        for (var k = 0; k < players.length; k++) {
          var st = pState[players[k].id];
          if (!st || !st.isBot) continue;
          st.status = 'THINK';
          st.botActive = true;
          st.botStep = 0;
          st.progress = 0;
          st.targetLen = sequence.length;
          st.botRetried = false;
          st.botTimer = getBotStepDelay(st.difficulty, rng);
        }
      }
    }

    function updateBots(dt) {
      for (var k = 0; k < players.length; k++) {
        var st = pState[players[k].id];
        if (!st || !st.isBot || !st.botActive) continue;

        st.botTimer -= dt;
        if (st.botTimer > 0) continue;

        var acc = getBotAccuracy(st.difficulty);
        var targetLen = st.targetLen || sequence.length;
        var ok = rng() < acc;

        if (ok) {
          st.botStep += 1;
          st.progress = st.botStep;
          st.status = 'THINK';
          st.pulse = 0.7;

          if (api.isHost) {
            api.addScore(st.id, 5);
          }

          if (st.botStep >= targetLen) {
            var levelBonus = 20 + round * 5;
            st.solved += 1;
            st.status = 'OK';
            st.botActive = false;
            st.pulse = 1.0;
            if (api.isHost) {
              api.addScore(st.id, levelBonus);
            }
          } else {
            st.botTimer = getBotStepDelay(st.difficulty, rng);
          }
        } else {
          st.status = 'MISS';
          st.pulse = 1.0;
          if (api.isHost) {
            api.addScore(st.id, -5);
          }

          if (!st.botRetried) {
            st.botRetried = true;
            st.botStep = 0;
            st.progress = 0;
            st.botTimer = 0.85 + rng() * 0.35;
          } else {
            // İkinci hatada bot kilitlenmez, o turu kapatır
            st.botActive = false;
          }
        }
      }
    }

    function triggerPadVisual(padIndex, intensity, isError) {
      var pad = PADS[padIndex];
      if (!pad) return;
      padLit[padIndex] = Math.max(padLit[padIndex], intensity || 1.0);
      padPress[padIndex] = 1.0;
      if (isError) {
        padError[padIndex] = 1.0;
      }
    }

    function getPadAt(x, y) {
      for (var k = 0; k < PADS.length; k++) {
        var pd = PADS[k];
        if (x >= pd.x && x <= pd.x + pd.w && y >= pd.y && y <= pd.y + pd.h) {
          return k;
        }
      }
      return -1;
    }

    function handleLocalPadTap(padIndex) {
      if (phase !== 'input') return;
      var pad = PADS[padIndex];
      if (!pad) return;

      var cx = pad.x + pad.w / 2;
      var cy = pad.y + pad.h / 2;
      var expected = sequence[inputIdx];
      var localSt = pState[localId];

      if (padIndex === expected) {
        triggerPadVisual(padIndex, 1.0, false);
        playPadNote(padIndex, 0.19, false);
        api.burst(cx, cy, pad.color, 9);
        api.addScore(localId, 5);
        api.popup(cx, cy - 28, '+5', pad.color);

        inputIdx += 1;
        if (localSt) {
          localSt.progress = inputIdx;
          localSt.status = 'THINK';
          localSt.pulse = 0.85;
        }

        if (!api.isHost && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'STEP_OK',
            pad: padIndex,
            round: round,
            progress: inputIdx,
            targetLen: sequence.length,
            delta: 5
          });
        }

        if (inputIdx >= sequence.length) {
          var bonus = 20 + round * 5;
          combo += 1;
          if (sequence.length > bestLength) bestLength = sequence.length;
          api.addScore(localId, bonus);
          api.sfx.combo(combo);
          api.burst(LOGICAL_W / 2, 290, '#FFE600', 22);
          api.popup(LOGICAL_W / 2, 250, 'HARİKA! +' + bonus, '#FFE600');
          api.shake(5);

          screenFlash = 0.45;
          screenFlashColor = '#FFE600';

          if (localSt) {
            localSt.solved += 1;
            localSt.status = 'OK';
            localSt.progress = sequence.length;
            localSt.pulse = 1.0;
          }

          if (!api.isHost && typeof api.sendAction === 'function') {
            api.sendAction({
              type: 'ROUND_CLEAR',
              round: round,
              solved: localSt ? localSt.solved : 1,
              delta: bonus
            });
          }

          phase = 'success';
          phaseTimer = 0.82;
          setBanner('HARİKA!', '#362D00', '#FFE600', '#FFF6A3');
        }
      } else {
        // Hatalı dokunuş: -5 ceza, kırmızı flaş, kısa uyarı ve 1 kez hızlı tekrar
        triggerPadVisual(padIndex, 0.9, true);
        api.sfx.bad();
        api.addScore(localId, -5);
        api.popup(cx, cy - 28, '-5', '#FF3366');
        api.burst(cx, cy, '#FF3366', 14);
        api.shake(9);

        combo = 0;
        screenFlash = 0.72;
        screenFlashColor = '#FF3366';

        if (localSt) {
          localSt.status = 'MISS';
          localSt.progress = 0;
          localSt.pulse = 1.0;
        }

        if (!api.isHost && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'STEP_MISS',
            round: round,
            delta: -5
          });
        }

        phase = 'mistake';
        phaseTimer = 0.58;
        if (!retryUsed) {
          setBanner('HATA! TEKRAR!', '#420B1F', '#FF3366', '#FFC0D0');
        } else {
          setBanner('YENİ DİZİ!', '#420B1F', '#FF3366', '#FFC0D0');
        }
      }
    }

    function drawBackground(ctx) {
      ctx.fillStyle = '#121324';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // İnce 32-bit piksel ızgara
      ctx.fillStyle = 'rgba(179, 102, 255, 0.055)';
      var gx, gy;
      for (gx = 0; gx < LOGICAL_W; gx += 20) {
        ctx.fillRect(gx, 0, 1, LOGICAL_H);
      }
      for (gy = 0; gy < LOGICAL_H; gy += 20) {
        ctx.fillRect(0, gy, LOGICAL_W, 1);
      }

      // Üst/orta mor neon şerit ambiyansı
      var pulse = 0.07 + 0.03 * Math.sin(elapsedTime * 3.5);
      ctx.fillStyle = 'rgba(179, 102, 255, ' + pulse.toFixed(3) + ')';
      ctx.fillRect(10, 96, 340, 2);
      ctx.fillRect(10, 492, 340, 2);

      // Köşe piksel süsleri
      ctx.fillStyle = '#B366FF';
      ctx.fillRect(10, 95, 6, 4);
      ctx.fillRect(344, 95, 6, 4);
      ctx.fillRect(10, 491, 6, 4);
      ctx.fillRect(344, 491, 6, 4);
    }

    function drawTopPanel(ctx) {
      // Tur & dizi uzunluğu rozeti (y=10..38)
      drawBox(ctx, 12, 10, 214, 28, '#1B1E38', '#B366FF', '#090A14');
      drawText(ctx, 'TUR ' + round + ' • ' + sequence.length + ' ADIM', 119, 25, 13, '#F4F6FF', 'center', '#090A14');

      // Sağda kombo / en iyi rozeti
      var rightLabel = combo >= 2 ? ('SERİ x' + combo) : ('REKOR: ' + (bestLength > 0 ? bestLength : '-'));
      var rightBorder = combo >= 2 ? '#FFE600' : '#00F0FF';
      var rightColor = combo >= 2 ? '#FFE600' : '#A9F8FF';
      drawBox(ctx, 234, 10, 114, 28, '#1B1E38', rightBorder, '#090A14');
      drawText(ctx, rightLabel, 291, 25, 12, rightColor, 'center', '#090A14');

      // Net durum bandı (y=43..71)
      drawBox(ctx, 12, 43, 336, 28, bannerBg, bannerBorder, '#090A14');
      var textSize = bannerText.length > 12 ? 13 : 15;
      drawText(ctx, bannerText, 180, 58, textSize, bannerColor, 'center', '#090A14');

      // İlerleme noktaları (y=75..89)
      var count = Math.max(1, sequence.length);
      var maxWidth = 316;
      var dotSize = count > 8 ? 10 : 12;
      var dotGap = count > 8 ? 7 : 10;
      if (count * dotSize + (count - 1) * dotGap > maxWidth) {
        dotGap = Math.max(3, Math.floor((maxWidth - count * dotSize) / Math.max(1, count - 1)));
      }
      var totalDotsW = count * dotSize + (count - 1) * dotGap;
      var startX = Math.round((LOGICAL_W - totalDotsW) / 2);
      var dy = Math.round(82 - dotSize / 2);

      for (var d = 0; d < count; d++) {
        var dx = startX + d * (dotSize + dotGap);
        var isCurrentShow = phase === 'showing' && showSub === 'on' && d === showIdx;
        var isShownDone = phase === 'showing' && (d < showIdx || (d === showIdx && showSub === 'on'));
        var isInputDone = (phase === 'input' || phase === 'mistake') && d < inputIdx;
        var isSuccessAll = phase === 'success';

        if (isSuccessAll) {
          ctx.fillStyle = '#090A14';
          ctx.fillRect(dx - 2, dy - 2, dotSize + 4, dotSize + 4);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(dx, dy, dotSize, dotSize);
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(dx + 2, dy + 2, 3, 3);
        } else if (isCurrentShow) {
          var sPad = PADS[sequence[d]] || PADS[0];
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(dx - 2, dy - 2, dotSize + 4, dotSize + 4);
          ctx.fillStyle = sPad.color;
          ctx.fillRect(dx, dy, dotSize, dotSize);
        } else if (isInputDone || isShownDone) {
          var donePad = PADS[sequence[d]] || PADS[0];
          ctx.fillStyle = '#090A14';
          ctx.fillRect(dx - 1, dy - 1, dotSize + 2, dotSize + 2);
          ctx.fillStyle = donePad.color;
          ctx.fillRect(dx, dy, dotSize, dotSize);
        } else {
          ctx.fillStyle = '#090A14';
          ctx.fillRect(dx - 1, dy - 1, dotSize + 2, dotSize + 2);
          ctx.fillStyle = '#2B3159';
          ctx.fillRect(dx, dy, dotSize, dotSize);
          ctx.fillStyle = '#181B33';
          ctx.fillRect(dx + 2, dy + 2, dotSize - 4, dotSize - 4);
        }
      }
    }

    function drawPads(ctx) {
      for (var k = 0; k < PADS.length; k++) {
        var pd = PADS[k];
        var lit = padLit[k];
        var press = padPress[k];
        var err = padError[k];
        var pressOffset = Math.round(press * 5);

        var bx = pd.x;
        var by = pd.y;
        var bw = pd.w;
        var bh = pd.h;

        // Dış parlama çerçevesi (pad yandığında)
        if (lit > 0.05) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.65, lit * 0.65);
          ctx.fillStyle = err > 0.1 ? '#FF3366' : pd.color;
          ctx.fillRect(bx - 5, by - 5, bw + 10, bh + 10);
          ctx.restore();
        }

        // Alt 3D arcade tabanı
        ctx.fillStyle = '#080912';
        ctx.fillRect(bx, by + 6, bw, bh);
        ctx.fillStyle = err > 0.2 ? '#7A112C' : pd.dark;
        ctx.fillRect(bx, by + 4, bw, bh - 2);

        // Gövde yüzeyi (basılma kaymasıyla)
        var fy = by + pressOffset;
        var fh = bh - 6;
        var borderCol = err > 0.2 ? '#FF3366' : (lit > 0.12 ? '#FFFFFF' : pd.color);
        var bodyCol = err > 0.2 ? '#5E1025' : (lit > 0.12 ? pd.mid : pd.dark);

        ctx.fillStyle = borderCol;
        ctx.fillRect(bx, fy, bw, fh);
        ctx.fillStyle = bodyCol;
        ctx.fillRect(bx + 4, fy + 4, bw - 8, fh - 8);

        // Yanma yoğunluğu dolgusu
        if (lit > 0.04) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.96, lit * 0.96);
          ctx.fillStyle = err > 0.2 ? '#FF3366' : pd.color;
          ctx.fillRect(bx + 4, fy + 4, bw - 8, fh - 8);
          ctx.fillStyle = err > 0.2 ? '#FFC2D1' : pd.bright;
          ctx.fillRect(bx + 12, fy + 10, bw - 24, 10);
          ctx.restore();
        } else {
          // Sönükken üst parlak bevel + iç çerçeve
          ctx.fillStyle = pd.rim;
          ctx.globalAlpha = 0.28;
          ctx.fillRect(bx + 4, fy + 4, bw - 8, 6);
          ctx.globalAlpha = 1;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          ctx.fillRect(bx + 10, fy + 10, bw - 20, fh - 20);
        }

        // Köşe piksel perçinleri
        var rivetCol = lit > 0.2 ? '#FFFFFF' : pd.color;
        ctx.fillStyle = rivetCol;
        ctx.globalAlpha = lit > 0.2 ? 0.85 : 0.45;
        ctx.fillRect(bx + 9, fy + 9, 4, 4);
        ctx.fillRect(bx + bw - 13, fy + 9, 4, 4);
        ctx.fillRect(bx + 9, fy + fh - 13, 4, 4);
        ctx.fillRect(bx + bw - 13, fy + fh - 13, 4, 4);
        ctx.globalAlpha = 1;

        // Dev piksel ikon
        var iconCx = bx + bw / 2;
        var iconCy = fy + fh / 2 - 6;
        var iconCol = err > 0.2 ? '#FFFFFF' : (lit > 0.15 ? '#FFFFFF' : pd.color);
        var iconOutline = lit > 0.25 ? '#0B0C18' : '#0A0B14';
        var iconHi = lit > 0.25 ? pd.bright : null;
        drawPixelIcon(ctx, pd.icon, iconCx, iconCy, 9, iconCol, iconOutline, iconHi);

        // Alt küçük etiket
        var labelCol = lit > 0.35 ? '#0B0C18' : (phase === 'input' ? '#F4F6FF' : pd.bright);
        drawText(ctx, pd.label, iconCx, fy + fh - 19, 11, labelCol, 'center', lit > 0.35 ? null : '#090A14');

        // Hatalı dokunuşta kısa çarpı flaşı
        if (err > 0.25) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, err);
          drawText(ctx, '✕', iconCx, iconCy, 56, '#FFFFFF', 'center', '#5E061B');
          ctx.restore();
        }
      }
    }

    function getStatusBadge(st) {
      if (!st) return { label: 'HAZIR', color: '#B5BEE0', bg: '#25294A' };
      if (st.status === 'OK') return { label: 'TAMAM!', color: '#00FF9D', bg: '#0A3327' };
      if (st.status === 'MISS') return { label: 'HATA!', color: '#FF3366', bg: '#3B0D1F' };
      if (st.status === 'WATCH') return { label: 'İZLİYOR', color: '#D8ADFF', bg: '#2B154D' };
      if (st.status === 'THINK') return { label: 'DÜŞÜNÜYOR', color: '#00F0FF', bg: '#0A2E3D' };
      return { label: 'HAZIR', color: '#B5BEE0', bg: '#25294A' };
    }

    function drawPlayerCards(ctx) {
      var cardW = 164;
      var cardH = 58;
      var gapX = 8;
      var gapY = 8;
      var baseX = 12;
      var baseY = 502;

      for (var slot = 0; slot < 4; slot++) {
        var col = slot % 2;
        var row = Math.floor(slot / 2);
        var cx = baseX + col * (cardW + gapX);
        var cy = baseY + row * (cardH + gapY);
        var p = players[slot];

        if (!p) {
          drawBox(ctx, cx, cy, cardW, cardH, '#16182C', '#2B3054', '#090A14');
          drawText(ctx, 'BOŞ KOLTUK', cx + cardW / 2, cy + cardH / 2, 10, '#626B94', 'center', '#090A14');
          continue;
        }

        var st = pState[p.id];
        var isLocal = p.id === localId;
        var pulseVal = st ? st.pulse : 0;
        var borderCol = isLocal ? '#FFE600' : (p.color || '#00F0FF');
        if (pulseVal > 0.35 && st.status === 'OK') borderCol = '#00FF9D';
        if (pulseVal > 0.35 && st.status === 'MISS') borderCol = '#FF3366';

        drawBox(ctx, cx, cy, cardW, cardH, isLocal ? '#231D42' : '#1B1E38', borderCol, '#090A14');

        // Avatar çerçevesi
        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(cx + 8, cy + 12, 34, 34);
        ctx.fillStyle = borderCol;
        ctx.fillRect(cx + 8, cy + 12, 34, 2);
        ctx.fillRect(cx + 8, cy + 44, 34, 2);
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, p.avatarId, cx + 9, cy + 13, 32);
        }

        // İsim + skor satırı
        var nm = truncateName(p.name, 7);
        drawText(ctx, nm, cx + 48, cy + 20, 11, isLocal ? '#FFE600' : '#F4F6FF', 'left', '#090A14');
        drawText(ctx, String(p.score), cx + cardW - 9, cy + 20, 13, p.score < 0 ? '#FF6B8A' : '#FFFFFF', 'right', '#090A14');

        // Alt mini durum rozeti + çözülen dizi sayısı
        var badge = getStatusBadge(st);
        ctx.fillStyle = badge.bg;
        ctx.fillRect(cx + 48, cy + 32, 74, 17);
        ctx.fillStyle = badge.color;
        ctx.fillRect(cx + 48, cy + 32, 74, 1);
        ctx.fillRect(cx + 48, cy + 48, 74, 1);
        drawText(ctx, badge.label, cx + 85, cy + 41, 9, badge.color, 'center', null);

        var solvedCount = st ? st.solved : 0;
        drawText(ctx, 'D' + solvedCount, cx + cardW - 9, cy + 41, 10, '#FFE600', 'right', '#090A14');
      }
    }

    function drawFlashOverlay(ctx) {
      if (screenFlash <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = Math.min(0.28, screenFlash * 0.28);
      ctx.fillStyle = screenFlashColor;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.restore();
    }

    // Dizi oluşturmayı ilk açılışta yap
    buildRoundSequence(false);

    return {
      start: function () {
        round = 1;
        combo = 0;
        bestLength = 0;
        retryUsed = false;
        buildRoundSequence(false);
        setAllStatuses('WAIT');
        phase = 'intro';
        phaseTimer = 0.35;
        setBanner('HAZIRLAN...', '#261347', '#B366FF', '#E2BDFF');
      },

      update: function (dt) {
        elapsedTime += dt;

        // Pad animasyon sönümlenmesi
        for (var k = 0; k < 4; k++) {
          if (padLit[k] > 0) padLit[k] = Math.max(0, padLit[k] - dt * 2.8);
          if (padPress[k] > 0) padPress[k] = Math.max(0, padPress[k] - dt * 6.5);
          if (padError[k] > 0) padError[k] = Math.max(0, padError[k] - dt * 2.6);
        }
        if (screenFlash > 0) {
          screenFlash = Math.max(0, screenFlash - dt * 2.1);
        }

        // Oyuncu kart nabzı
        for (var m = 0; m < players.length; m++) {
          var st = pState[players[m].id];
          if (st && st.pulse > 0) {
            st.pulse = Math.max(0, st.pulse - dt * 2.2);
          }
        }

        // Botlar her zaman aktif ve canlı
        if (phase === 'input' || phase === 'mistake' || phase === 'success') {
          updateBots(dt);
        }

        // Ana tur akışı
        if (phase === 'intro') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            beginShowing(false);
          }
        } else if (phase === 'showing') {
          showTimer -= dt;
          if (showTimer <= 0) {
            var durs = getStepDurations();
            if (showSub === 'gap') {
              if (showIdx >= sequence.length) {
                beginInputPhase();
              } else {
                var targetPad = sequence[showIdx];
                showSub = 'on';
                showTimer = durs.on;
                triggerPadVisual(targetPad, 1.0, false);
                playPadNote(targetPad, durs.on * 0.88, true);
              }
            } else {
              showSub = 'gap';
              showIdx += 1;
              showTimer = durs.gap;
            }
          }
        } else if (phase === 'mistake') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            if (!retryUsed) {
              // Aynı dizi 1 kez hızlı tekrar gösterilir
              retryUsed = true;
              beginShowing(true);
            } else {
              // Oyuncu asla kilitlenmez: taze diziyle devam et
              retryUsed = false;
              buildRoundSequence(false);
              beginShowing(false);
            }
          }
        } else if (phase === 'success') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            round += 1;
            retryUsed = false;
            buildRoundSequence(true);
            beginShowing(false);
          }
        }
      },

      render: function (ctx) {
        drawBackground(ctx);
        drawTopPanel(ctx);
        drawPads(ctx);
        drawPlayerCards(ctx);
        drawFlashOverlay(ctx);
      },

      onPointerDown: function (x, y, playerId) {
        if (playerId !== localId) return;
        if (phase !== 'input') return;
        var padIdx = getPadAt(x, y);
        if (padIdx === -1) return;
        handleLocalPadTap(padIdx);
      },

      onKeyDown: function (key) {
        if (phase !== 'input') return;
        var map = {
          '1': 0,
          '2': 1,
          '3': 2,
          '4': 3,
          'ArrowUp': 0,
          'ArrowRight': 1,
          'ArrowLeft': 2,
          'ArrowDown': 3
        };
        if (Object.prototype.hasOwnProperty.call(map, key)) {
          handleLocalPadTap(map[key]);
        }
      },

      onRemoteAction: function (playerId, action) {
        if (!api.isHost || !action || typeof action !== 'object') return;
        var st = pState[playerId];
        if (!st || st.isBot) return;

        if (action.type === 'STEP_OK') {
          api.addScore(playerId, 5);
          st.status = 'THINK';
          st.progress = Math.max(0, Number(action.progress) || 0);
          st.targetLen = Math.max(3, Number(action.targetLen) || sequence.length);
          st.pulse = 0.7;
        } else if (action.type === 'ROUND_CLEAR') {
          var safeBonus = Math.max(15, Math.min(80, Number(action.delta) || (20 + round * 5)));
          api.addScore(playerId, safeBonus);
          st.solved += 1;
          st.status = 'OK';
          st.pulse = 1.0;
        } else if (action.type === 'STEP_MISS') {
          api.addScore(playerId, -5);
          st.status = 'MISS';
          st.progress = 0;
          st.pulse = 1.0;
        }
      },

      destroy: function () {
        // Temizlenecek kalıcı zamanlayıcı yok
      }
    };
  }

  if (window.LemonBox && typeof window.LemonBox.registerGame === 'function') {
    window.LemonBox.registerGame({
      id: 'neon-hafiza',
      number: '03',
      title: 'Neon Hafıza',
      genre: 'Hafıza',
      duration: 50,
      accent: '#B366FF',
      ruleText: 'Işık sırasını aklında tut ve tekrarla!',
      create: createGame
    });
  }
})();
