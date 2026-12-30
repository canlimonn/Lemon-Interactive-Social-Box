/* Lemon Interactive - Social Box: 04 Kare Kapmaca (games/oyun_04.js) */
(function () {
  'use strict';

  const LOGICAL_W = 360;
  const LOGICAL_H = 640;
  const TOTAL_ROUNDS = 6;
  const PICK_DURATION = 10.0;
  const REVEAL_DURATION = 2.5;
  const EARLY_LOCK_WAIT = 0.4;
  const FINAL_HOLD = 0.35;

  const COLS = 4;
  const ROWS = 4;
  const CELL_W = 76;
  const CELL_H = 86;
  const GAP_X = 8;
  const GAP_Y = 12;
  const GRID_X = 16; // 16 + 4*76 + 3*8 = 344
  const GRID_Y = 94; // 94 + 4*86 + 3*12 = 474

  const DIFF_TAG = {
    easy: 'KOL',
    normal: 'NRM',
    hard: 'ZOR'
  };

  const TILE_STYLES = {
    v5: {
      label: '5',
      value: 5,
      fill: '#1B203D',
      inner: '#232A4F',
      border: '#5E6FA8',
      text: '#C7D2FE',
      badge: '#818CF8',
      kind: 'num'
    },
    v10: {
      label: '10',
      value: 10,
      fill: '#132A2E',
      inner: '#193B3F',
      border: '#00FF9D',
      text: '#B5FFE0',
      badge: '#00FF9D',
      kind: 'num'
    },
    v15: {
      label: '15',
      value: 15,
      fill: '#13283F',
      inner: '#193657',
      border: '#00F0FF',
      text: '#CCF9FF',
      badge: '#00F0FF',
      kind: 'num'
    },
    v20: {
      label: '20',
      value: 20,
      fill: '#261844',
      inner: '#34225C',
      border: '#B366FF',
      text: '#F0D9FF',
      badge: '#C084FC',
      kind: 'num'
    },
    shield: {
      label: '+15',
      value: 30,
      baseValue: 15,
      fill: '#102C3E',
      inner: '#15405A',
      border: '#00F0FF',
      text: '#FFFFFF',
      badge: '#00FF9D',
      kind: 'shield'
    },
    gold: {
      label: '30',
      value: 30,
      fill: '#382B09',
      inner: '#4D3B0B',
      border: '#FFE600',
      text: '#FFF9A6',
      badge: '#FFE600',
      kind: 'gold'
    },
    trap: {
      label: '-10',
      value: -10,
      fill: '#1B243D',
      inner: '#243152',
      border: '#38BDF8',
      text: '#FF6B8A',
      badge: '#FF3366',
      kind: 'trap'
    }
  };

  // Fallback-safe pixel drawing helpers backed by LemonBox
  function drawBox(ctx, x, y, w, h, fill, border, shadow) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelBox === 'function') {
      window.LemonBox.drawPixelBox(ctx, x, y, w, h, fill, border, shadow);
      return;
    }
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 3, rw, rh);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + 3, ry + 3, rw - 6, rh - 6);
  }

  function drawText(ctx, text, x, y, size, color, align, outline) {
    if (window.LemonBox && typeof window.LemonBox.drawPixelText === 'function') {
      window.LemonBox.drawPixelText(ctx, text, x, y, size, color, align, outline);
      return;
    }
    ctx.save();
    ctx.font = '900 ' + Math.round(size || 14) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    if (outline) {
      ctx.fillStyle = outline;
      ctx.fillText(String(text), x + 1, y + 1);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(String(text), x, y);
    ctx.restore();
  }

  function drawRectBorder(ctx, x, y, w, h, color, thickness) {
    const t = thickness || 2;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, t);
    ctx.fillRect(x, y + h - t, w, t);
    ctx.fillRect(x, y, t, h);
    ctx.fillRect(x + w - t, y, t, h);
  }

  // Integer pixel art icons (crisp 32-bit style, zero emoji blur)
  function drawGoldenLemonIcon(ctx, cx, cy, pulse) {
    const p = 2;
    const x0 = Math.round(cx - 10);
    const y0 = Math.round(cy - 10);
    const art = [
      '......GG..',
      '.....GGD..',
      '...KKYYKK.',
      '..KYHYYYSK',
      '.KYHYYYYYK',
      '.KYYKYYKYK',
      '.KYYYYYYYK',
      '..KYYSSSSK',
      '...KKKKKK.',
      '..........'
    ];
    const pal = {
      K: '#0B0C18',
      Y: '#FFE600',
      H: '#FFF9B0',
      S: '#D49E00',
      G: '#00FF9D',
      D: '#00A364'
    };
    for (let r = 0; r < art.length; r++) {
      const row = art[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x0 + c * p, y0 + r * p, p, p);
      }
    }
    // Twinkling pixel star at top-left
    const sx = x0 - 4;
    const sy = y0 - 1;
    ctx.fillStyle = pulse > 0.5 ? '#FFFFFF' : '#FFE600';
    ctx.fillRect(sx + 2, sy, 2, 6);
    ctx.fillRect(sx, sy + 2, 6, 2);
  }

  function drawShieldIcon(ctx, cx, cy, pulse) {
    const p = 2;
    const x0 = Math.round(cx - 9);
    const y0 = Math.round(cy - 9);
    const art = [
      '.KKKKKKK.',
      'KCCCCCCCK',
      'KCHHCCCCK',
      'KCHWCCGGK',
      'KCCCCCGGK',
      'KCCGGGGGK',
      '.KCGGGGK.',
      '..KGGGK..',
      '...KKK...'
    ];
    const pal = {
      K: '#0B0C18',
      C: '#00F0FF',
      H: '#9EFAFF',
      W: pulse > 0.5 ? '#FFFFFF' : '#00F0FF',
      G: '#00FF9D'
    };
    for (let r = 0; r < art.length; r++) {
      const row = art[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x0 + c * p, y0 + r * p, p, p);
      }
    }
  }

  function drawTrapIceIcon(ctx, cx, cy) {
    const p = 2;
    const x0 = Math.round(cx - 9);
    const y0 = Math.round(cy - 9);
    const art = [
      '....K....',
      '...KBK...',
      '..KBBWK..',
      '.KBBWBBK.',
      'KRBBBBBRK',
      'KBRBBBRBK',
      '.KBBBBBK.',
      '..KBBBK..',
      '...KKK...'
    ];
    const pal = {
      K: '#0B0C18',
      B: '#38BDF8',
      W: '#E0F2FE',
      R: '#FF3366'
    };
    for (let r = 0; r < art.length; r++) {
      const row = art[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.') continue;
        ctx.fillStyle = pal[ch];
        ctx.fillRect(x0 + c * p, y0 + r * p, p, p);
      }
    }
  }

  function drawDiamondIcon(ctx, cx, cy, color, highlight) {
    const rx = Math.round(cx);
    const ry = Math.round(cy);
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(rx - 2, ry - 8, 4, 16);
    ctx.fillRect(rx - 4, ry - 6, 8, 12);
    ctx.fillRect(rx - 6, ry - 4, 12, 8);
    ctx.fillRect(rx - 8, ry - 2, 16, 4);
    ctx.fillStyle = color;
    ctx.fillRect(rx - 2, ry - 6, 4, 12);
    ctx.fillRect(rx - 4, ry - 4, 8, 8);
    ctx.fillRect(rx - 6, ry - 2, 12, 4);
    ctx.fillStyle = highlight;
    ctx.fillRect(rx - 2, ry - 4, 4, 2);
    ctx.fillRect(rx - 4, ry - 2, 2, 2);
  }

  function drawGemPip(ctx, cx, cy, color, size) {
    const s = size || 8;
    const rx = Math.round(cx - s / 2);
    const ry = Math.round(cy - s / 2);
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(rx - 2, ry - 2, s + 4, s + 4);
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(rx, ry, Math.max(2, s - 4), 2);
  }

  function drawPixelX(ctx, cx, cy, halfSpan) {
    const step = 4;
    const maxI = Math.floor(halfSpan / step);
    // Dark outline pass
    ctx.fillStyle = '#0B0C18';
    for (let i = -maxI; i <= maxI; i++) {
      ctx.fillRect(Math.round(cx + i * step - 4), Math.round(cy + i * step - 4), 8, 8);
      ctx.fillRect(Math.round(cx + i * step - 4), Math.round(cy - i * step - 4), 8, 8);
    }
    // Bright coral pixel X
    ctx.fillStyle = '#FF3366';
    for (let i = -maxI; i <= maxI; i++) {
      ctx.fillRect(Math.round(cx + i * step - 2), Math.round(cy + i * step - 2), 4, 4);
      ctx.fillRect(Math.round(cx + i * step - 2), Math.round(cy - i * step - 2), 4, 4);
    }
    // Hot center sparkle
    ctx.fillStyle = '#FFE600';
    ctx.fillRect(Math.round(cx - 2), Math.round(cy - 2), 4, 4);
  }

  function drawPixelLock(ctx, x, y, color) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(rx + 1, ry - 1, 8, 6);
    ctx.fillRect(rx - 1, ry + 3, 12, 9);
    ctx.fillStyle = color;
    ctx.fillRect(rx + 2, ry, 6, 4);
    ctx.fillStyle = '#14172D';
    ctx.fillRect(rx + 4, ry + 2, 2, 2);
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry + 4, 10, 7);
    ctx.fillStyle = '#0B0C18';
    ctx.fillRect(rx + 4, ry + 6, 2, 3);
  }

  function getCellRect(idx) {
    const col = idx % COLS;
    const row = Math.floor(idx / COLS);
    return {
      x: GRID_X + col * (CELL_W + GAP_X),
      y: GRID_Y + row * (CELL_H + GAP_Y),
      w: CELL_W,
      h: CELL_H,
      cx: GRID_X + col * (CELL_W + GAP_X) + CELL_W / 2,
      cy: GRID_Y + row * (CELL_H + GAP_Y) + CELL_H / 2
    };
  }

  function hitTestGrid(px, py) {
    for (let i = 0; i < COLS * ROWS; i++) {
      const r = getCellRect(i);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        return i;
      }
    }
    return -1;
  }

  window.LemonBox.registerGame({
    id: 'kare-kapmaca',
    number: '04',
    title: 'Kare Kapmaca',
    genre: 'Strateji',
    duration: 45,
    turnBased: true,
    totalRounds: 6,
    accent: '#00FF9D',
    ruleText: 'Çakışmadan en yüksek puanlı kareyi seç!',

    create: function (api) {
      const rng = typeof api.rng === 'function' ? api.rng : Math.random;
      const players = Array.isArray(api.players) ? api.players : [];
      const localId = api.localPlayerId;

      // Ambient drifting neon pixel stars (deterministic)
      const bgStars = [];
      for (let i = 0; i < 24; i++) {
        bgStars.push({
          x: Math.floor(rng() * LOGICAL_W),
          y: Math.floor(rng() * LOGICAL_H),
          size: rng() > 0.7 ? 3 : 2,
          speed: 8 + rng() * 14,
          color: i % 3 === 0 ? '#00FF9D' : i % 3 === 1 ? '#00F0FF' : '#B366FF'
        });
      }

      // Game State
      let elapsed = 0;
      let started = false;
      let finished = false;
      let round = 0; // 1..TOTAL_ROUNDS
      let phase = 'pick'; // 'pick' | 'reveal' | 'done'
      let phaseTimer = PICK_DURATION;
      let earlyLockTimer = -1;
      let urgentTicked = false;
      let board = [];
      let picks = {}; // playerId -> cellIndex
      let botTimers = {}; // playerId -> remaining delay before choosing
      let cellOutcomes = []; // per cell: { owners: [playerObj], type: 'none'|'solo'|'clash'|'trap' }
      let playerRoundResult = {}; // playerId -> { text, color, delta, kind }
      let summaryText = 'KARE SEÇ! GİZLİ OYLAMA';
      let summaryColor = '#00FF9D';
      let bannerText = 'KARE SEÇ!';
      let bannerColor = '#00FF9D';
      let lastClashHeat = 0;
      let revealFlash = 0;

      function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
        }
        return arr;
      }

      function buildRoundDeck(roundNum) {
        const isFinale = roundNum >= TOTAL_ROUNDS - 1;
        const deck = [];
        if (isFinale) {
          // 2 gold, 2 shield, 2x20, 3x15, 3x10, 2x5, 2 trap = 16
          deck.push('gold', 'gold', 'shield', 'shield');
          deck.push('v20', 'v20');
          deck.push('v15', 'v15', 'v15');
          deck.push('v10', 'v10', 'v10');
          deck.push('v5', 'v5');
          deck.push('trap', 'trap');
        } else {
          // 1 gold, 1 shield, 2x20, 3x15, 4x10, 3x5, 2 trap = 16
          deck.push('gold', 'shield');
          deck.push('v20', 'v20');
          deck.push('v15', 'v15', 'v15');
          deck.push('v10', 'v10', 'v10', 'v10');
          deck.push('v5', 'v5', 'v5');
          deck.push('trap', 'trap');
        }
        return shuffle(deck).map(function (key, idx) {
          const st = TILE_STYLES[key];
          return {
            idx: idx,
            key: key,
            label: st.label,
            value: st.value,
            kind: st.kind,
            fill: st.fill,
            inner: st.inner,
            border: st.border,
            text: st.text,
            badge: st.badge
          };
        });
      }

      function chooseBotTile(bot) {
        const diff = bot.difficulty || 'normal';
        const positives = [];
        const safeHigh = [];
        const safeMid = [];
        const traps = [];

        for (let i = 0; i < board.length; i++) {
          const t = board[i];
          if (t.kind === 'trap') {
            traps.push(i);
          } else {
            positives.push(i);
            if (t.value >= 20) safeHigh.push(i);
            else if (t.value >= 10) safeMid.push(i);
          }
        }

        if (diff === 'easy') {
          // Rarely stumbles into a trap; otherwise picks randomly among mid/high
          if (traps.length > 0 && rng() < 0.08) {
            return traps[Math.floor(rng() * traps.length)];
          }
          const pool = positives.filter(function (idx) { return board[idx].value >= 10; });
          const usePool = pool.length > 0 ? pool : positives;
          return usePool[Math.floor(rng() * usePool.length)];
        }

        if (diff === 'normal') {
          // Never picks traps; balances high prizes and safe mid tiles
          const roll = rng();
          if (roll < 0.45 && safeHigh.length > 0) {
            return safeHigh[Math.floor(rng() * safeHigh.length)];
          }
          if (roll < 0.85 && safeMid.length > 0) {
            return safeMid[Math.floor(rng() * safeMid.length)];
          }
          return positives[Math.floor(rng() * positives.length)];
        }

        // 'hard': predicts clash probability across opponents and maximizes expected value
        const numOthers = Math.max(1, players.length - 1);
        const countByValue = {};
        for (let i = 0; i < positives.length; i++) {
          const v = board[positives[i]].value;
          countByValue[v] = (countByValue[v] || 0) + 1;
        }

        let maxVal = 0;
        for (let i = 0; i < positives.length; i++) {
          if (board[positives[i]].value > maxVal) maxVal = board[positives[i]].value;
        }

        const totalTop = countByValue[maxVal] || 1;
        const heatFactor = Math.min(1.45, 1 + lastClashHeat * 0.14);

        const scored = positives.map(function (idx) {
          const t = board[idx];
          // Estimate probability a single opponent picks this specific cell
          let baseAppeal = 0;
          if (t.value >= maxVal) {
            baseAppeal = (0.58 * heatFactor) / totalTop;
          } else if (t.value >= 20) {
            baseAppeal = 0.28 / (countByValue[20] || 1);
          } else if (t.value >= 15) {
            baseAppeal = 0.12 / (countByValue[15] || 1);
          } else if (t.value >= 10) {
            baseAppeal = 0.04 / (countByValue[10] || 1);
          } else {
            baseAppeal = 0.015 / (countByValue[5] || 1);
          }
          const pOne = Math.max(0.01, Math.min(0.88, baseAppeal));
          const pSolo = Math.pow(1 - pOne, numOthers);
          const ev = t.value * pSolo + (rng() - 0.5) * 1.4;
          return { idx: idx, ev: ev };
        });

        scored.sort(function (a, b) { return b.ev - a.ev; });
        // Pick best EV 70% of the time, 2nd best EV 30% for smart unpredictability
        if (scored.length >= 2 && rng() < 0.30) {
          return scored[1].idx;
        }
        return scored[0].idx;
      }

      function allPlayersPicked() {
        if (players.length === 0) return false;
        for (let i = 0; i < players.length; i++) {
          if (typeof picks[players[i].id] !== 'number') return false;
        }
        return true;
      }

      function startNextRound() {
        if (round >= TOTAL_ROUNDS) {
          phase = 'done';
          phaseTimer = FINAL_HOLD;
          return;
        }
        if (typeof api.setTurnInfo === 'function') api.setTurnInfo(round + 1, TOTAL_ROUNDS);
        round += 1;
        phase = 'pick';
        phaseTimer = PICK_DURATION;
        earlyLockTimer = -1;
        urgentTicked = false;
        revealFlash = 0;
        picks = {};
        botTimers = {};
        playerRoundResult = {};
        board = buildRoundDeck(round);
        cellOutcomes = board.map(function () {
          return { owners: [], type: 'none' };
        });

        // Stagger bot lock-in timings
        for (let i = 0; i < players.length; i++) {
          const p = players[i];
          if (!p.isBot) continue;
          if (p.difficulty === 'easy') {
            botTimers[p.id] = 1.15 + rng() * 2.1;
          } else if (p.difficulty === 'normal') {
            botTimers[p.id] = 0.85 + rng() * 1.95;
          } else {
            botTimers[p.id] = 0.75 + rng() * 1.75;
          }
        }

        bannerText = 'KARE SEÇ!';
        bannerColor = '#00FF9D';
        summaryText = 'GİZLİ SEÇİM • KARE DOKUN!';
        summaryColor = '#00F0FF';

        if (round > 1 && api.sfx && typeof api.sfx.tick === 'function') {
          api.sfx.tick();
        }
      }

      function setPlayerPick(playerId, cellIdx, isLocalTap) {
        if (phase !== 'pick') return false;
        if (cellIdx < 0 || cellIdx >= board.length) return false;
        const player = players.find(function (p) { return p.id === playerId; });
        if (!player) return false;

        const changed = picks[playerId] !== cellIdx;
        picks[playerId] = cellIdx;

        if (isLocalTap && changed) {
          const r = getCellRect(cellIdx);
          if (api.sfx && typeof api.sfx.tap === 'function') api.sfx.tap();
          if (api.burst) api.burst(r.cx, r.cy, player.color || '#FFE600', 6);
          const tile = board[cellIdx];
          if (tile.kind === 'gold') {
            summaryText = 'SEÇİMİN: +30 ALTIN (DEĞİŞTİR)';
            summaryColor = '#FFE600';
          } else if (tile.kind === 'shield') {
            summaryText = 'SEÇİMİN: +15 x2 KALKAN';
            summaryColor = '#00F0FF';
          } else if (tile.kind === 'trap') {
            summaryText = 'DİKKAT! BUZ TUZAĞI (-10)';
            summaryColor = '#FF3366';
          } else {
            summaryText = 'SEÇİMİN: +' + tile.value + ' PUAN';
            summaryColor = tile.badge;
          }
          bannerText = 'KİLİTLİ!';
          bannerColor = '#FFE600';
        }

        if (allPlayersPicked() && earlyLockTimer < 0) {
          earlyLockTimer = EARLY_LOCK_WAIT;
        }
        return true;
      }

      function resolveRound() {
        phase = 'reveal';
        phaseTimer = REVEAL_DURATION;
        earlyLockTimer = -1;
        revealFlash = 1.0;

        // Group owners by cell
        const buckets = board.map(function () { return []; });
        for (let i = 0; i < players.length; i++) {
          const p = players[i];
          const cIdx = picks[p.id];
          if (typeof cIdx === 'number' && cIdx >= 0 && cIdx < buckets.length) {
            buckets[cIdx].push(p);
          } else {
            playerRoundResult[p.id] = { text: 'BOŞ', color: '#8A94BF', delta: 0, kind: 'none' };
          }
        }

        let clashCount = 0;
        let trapCount = 0;
        let localOutcome = null;

        for (let i = 0; i < board.length; i++) {
          const owners = buckets[i];
          const tile = board[i];
          const rect = getCellRect(i);

          if (owners.length === 0) {
            cellOutcomes[i] = { owners: [], type: 'none' };
            continue;
          }

          if (owners.length >= 2) {
            clashCount += 1;
            cellOutcomes[i] = { owners: owners, type: 'clash' };
            let localClashed = false;
            for (let k = 0; k < owners.length; k++) {
              const p = owners[k];
              playerRoundResult[p.id] = { text: 'X 0P', color: '#FF3366', delta: 0, kind: 'clash' };
              if (p.id === localId) {
                localClashed = true;
                localOutcome = { kind: 'clash', delta: 0 };
              }
            }
            if (api.burst) {
              api.burst(rect.cx, rect.cy, '#FF3366', localClashed ? 18 : 12);
              if (localClashed) api.burst(rect.cx, rect.cy, '#FFE600', 8);
            }
            if (api.popup) {
              api.popup(rect.cx, rect.cy - 18, 'ÇAKIŞMA!', '#FF3366');
            }
            continue;
          }

          // Solo owner
          const winner = owners[0];
          const delta = tile.value;
          api.addScore(winner.id, delta);

          if (tile.kind === 'trap') {
            trapCount += 1;
            cellOutcomes[i] = { owners: owners, type: 'trap' };
            playerRoundResult[winner.id] = { text: '-10', color: '#FF3366', delta: delta, kind: 'trap' };
            if (api.burst) api.burst(rect.cx, rect.cy, '#38BDF8', 12);
            if (api.popup) api.popup(rect.cx, rect.cy - 18, '-10', '#FF3366');
            if (winner.id === localId) {
              localOutcome = { kind: 'trap', delta: delta };
            }
          } else {
            cellOutcomes[i] = { owners: owners, type: 'solo' };
            playerRoundResult[winner.id] = { text: '+' + delta, color: '#00FF9D', delta: delta, kind: 'solo' };
            const isBig = tile.kind === 'gold' || tile.kind === 'shield';
            const popColor = tile.kind === 'gold' ? '#FFE600' : tile.kind === 'shield' ? '#00F0FF' : '#00FF9D';
            const popLabel = tile.kind === 'shield' ? 'x2! +' + delta : '+' + delta;
            if (api.burst) {
              api.burst(rect.cx, rect.cy, popColor, isBig ? 18 : 10);
            }
            if (api.popup) {
              api.popup(rect.cx, rect.cy - 18, popLabel, popColor);
            }
            if (winner.id === localId) {
              localOutcome = { kind: isBig ? 'big' : 'solo', delta: delta };
            }
          }
        }

        lastClashHeat = Math.min(3, clashCount);

        // Feedback SFX & Screen shake
        if (clashCount > 0 && api.shake) {
          const heavy = localOutcome && localOutcome.kind === 'clash';
          api.shake(heavy ? 9 : 4);
        } else if (localOutcome && localOutcome.kind === 'trap' && api.shake) {
          api.shake(7);
        }

        if (api.sfx) {
          if (localOutcome && localOutcome.kind === 'big' && typeof api.sfx.combo === 'function') {
            api.sfx.combo(3);
          } else if (localOutcome && localOutcome.kind === 'solo' && typeof api.sfx.good === 'function') {
            api.sfx.good();
          } else if (localOutcome && (localOutcome.kind === 'clash' || localOutcome.kind === 'trap') && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          } else if (!localOutcome && typeof api.sfx.bad === 'function') {
            api.sfx.bad();
          }
        }

        // Top banner & bottom summary
        if (localOutcome && localOutcome.kind === 'big') {
          bannerText = 'KAPTIN!';
          bannerColor = '#FFE600';
          summaryText = 'SÜPER HAMLE! +' + localOutcome.delta + ' PUAN' + (clashCount > 0 ? ' • ' + clashCount + ' ÇAKIŞMA' : '');
          summaryColor = '#FFE600';
        } else if (localOutcome && localOutcome.kind === 'solo') {
          bannerText = 'KAPTIN!';
          bannerColor = '#00FF9D';
          summaryText = 'KAPTIN +' + localOutcome.delta + '!' + (clashCount > 0 ? ' • ' + clashCount + ' ÇAKIŞMA' : '');
          summaryColor = '#00FF9D';
        } else if (localOutcome && localOutcome.kind === 'clash') {
          bannerText = 'ÇAKIŞMA!';
          bannerColor = '#FF3366';
          summaryText = 'ÇAKIŞMA! KİMSEYE PUAN YOK!';
          summaryColor = '#FF3366';
        } else if (localOutcome && localOutcome.kind === 'trap') {
          bannerText = 'TUZAK!';
          bannerColor = '#FF3366';
          summaryText = 'BUZ TUZAĞI! -10 PUAN';
          summaryColor = '#FF3366';
        } else {
          bannerText = clashCount > 0 ? 'ÇAKIŞMA!' : 'SÜRE DOLDU';
          bannerColor = '#FF3366';
          summaryText = 'SEÇİM YOK • ' + (clashCount > 0 ? clashCount + ' ÇAKIŞMA' : trapCount > 0 ? trapCount + ' TUZAK' : '0 PUAN');
          summaryColor = '#FF6B8A';
        }
      }

      // Rendering helpers
      function drawBackground(ctx) {
        ctx.fillStyle = '#121324';
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Crisp subtle pixel grid
        ctx.fillStyle = '#191C36';
        for (let x = 20; x < LOGICAL_W; x += 24) {
          ctx.fillRect(x, 0, 1, LOGICAL_H);
        }
        for (let y = 20; y < LOGICAL_H; y += 24) {
          ctx.fillRect(0, y, LOGICAL_W, 1);
        }

        // Drifting neon pixel specks
        for (let i = 0; i < bgStars.length; i++) {
          const s = bgStars[i];
          const py = (s.y + elapsed * s.speed) % LOGICAL_H;
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = s.color;
          ctx.fillRect(Math.round(s.x), Math.round(py), s.size, s.size);
        }
        ctx.globalAlpha = 1;
      }

      function drawHeader(ctx) {
        const boxFill = '#191D38';
        const borderCol = bannerColor || '#00FF9D';
        drawBox(ctx, 12, 10, 336, 66, boxFill, borderCol, '#090A14');

        // Top row: Round counter | timer | status
        drawText(ctx, 'TUR ' + Math.max(1, round) + '/' + TOTAL_ROUNDS, 24, 29, 13, '#FFE600', 'left', '#090A14');

        const secs = Math.max(0, phaseTimer);
        const timerText = phase === 'done' ? 'SON' : secs.toFixed(1) + 's';
        const timerCol = phase === 'pick' && secs <= 1.2 ? '#FF3366' : '#F4F6FF';
        drawText(ctx, timerText, 162, 29, 13, timerCol, 'center', '#090A14');

        drawText(ctx, bannerText, 336, 29, 12, borderCol, 'right', '#090A14');

        // Segmented pixel progress bar
        const maxDur = phase === 'reveal' ? REVEAL_DURATION : PICK_DURATION;
        const pct = phase === 'done' ? 0 : Math.max(0, Math.min(1, phaseTimer / maxDur));
        const barX = 22;
        const barY = 48;
        const barW = 316;
        const barH = 16;

        ctx.fillStyle = '#0D0E1B';
        ctx.fillRect(barX, barY, barW, barH);
        drawRectBorder(ctx, barX, barY, barW, barH, '#364072', 2);

        const fillW = Math.round((barW - 6) * pct);
        if (fillW > 0) {
          let barCol = '#00FF9D';
          if (phase === 'reveal') barCol = bannerColor;
          else if (pct < 0.30) barCol = '#FF3366';
          else if (pct < 0.58) barCol = '#FFE600';
          ctx.fillStyle = barCol;
          ctx.fillRect(barX + 3, barY + 3, fillW, barH - 6);
          // crisp top bevel inside bar
          ctx.fillStyle = 'rgba(255,255,255,0.32)';
          ctx.fillRect(barX + 3, barY + 3, fillW, 3);
        }

        // Pixel ticks across bar
        ctx.fillStyle = '#121324';
        for (let k = 1; k < 8; k++) {
          ctx.fillRect(barX + Math.round((barW * k) / 8), barY + 2, 2, barH - 4);
        }
      }

      function drawTile(ctx, tile, idx) {
        const r = getCellRect(idx);
        const pulse = (Math.sin(elapsed * 7 + idx * 0.9) + 1) * 0.5;
        const isLocalPick = picks[localId] === idx;
        const outcome = cellOutcomes[idx] || { owners: [], type: 'none' };

        let ox = r.x;
        let oy = r.y;
        let alpha = 1;

        if (phase === 'pick' && isLocalPick) {
          oy -= 2;
        }
        if (phase === 'reveal' && outcome.type === 'none') {
          alpha = 0.42;
        }

        ctx.save();
        ctx.globalAlpha = alpha;

        // Border color choice
        let borderCol = tile.border;
        let fillCol = tile.fill;
        let shadowCol = '#090A14';

        if (phase === 'pick' && isLocalPick) {
          borderCol = pulse > 0.45 ? '#FFFFFF' : '#FFE600';
        } else if (phase === 'reveal') {
          if (outcome.type === 'clash') {
            borderCol = '#FF3366';
            fillCol = '#351226';
          } else if (outcome.type === 'trap') {
            borderCol = '#FF3366';
            fillCol = '#251D3D';
          } else if (outcome.type === 'solo') {
            borderCol = tile.kind === 'gold' ? '#FFE600' : tile.kind === 'shield' ? '#00F0FF' : '#00FF9D';
            fillCol = tile.inner;
          }
        }

        // Draw crisp pixel tile box
        ctx.fillStyle = shadowCol;
        ctx.fillRect(ox + 2, oy + 3, r.w, r.h);
        ctx.fillStyle = borderCol;
        ctx.fillRect(ox, oy, r.w, r.h);
        ctx.fillStyle = fillCol;
        ctx.fillRect(ox + 3, oy + 3, r.w - 6, r.h - 6);

        // Top inner bevel
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(ox + 3, oy + 3, r.w - 6, 3);

        // Special shimmering outline on gold & shield tiles
        if (phase === 'pick' && (tile.kind === 'gold' || tile.kind === 'shield')) {
          ctx.fillStyle = tile.kind === 'gold'
            ? (pulse > 0.5 ? '#FFF9A6' : '#FFE600')
            : (pulse > 0.5 ? '#00FF9D' : '#00F0FF');
          ctx.fillRect(ox + 5, oy + 5, 6, 2);
          ctx.fillRect(ox + 5, oy + 5, 2, 6);
          ctx.fillRect(ox + r.w - 11, oy + r.h - 7, 6, 2);
          ctx.fillRect(ox + r.w - 7, oy + r.h - 11, 2, 6);
        }

        // Trap hazard diagonal corner ticks
        if (tile.kind === 'trap') {
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(ox + 4, oy + 4, 8, 3);
          ctx.fillRect(ox + 4, oy + 4, 3, 8);
          ctx.fillRect(ox + r.w - 12, oy + r.h - 7, 8, 3);
          ctx.fillRect(ox + r.w - 7, oy + r.h - 12, 3, 8);
        }

        // Tile content by phase
        if (phase === 'reveal' && outcome.type === 'clash') {
          // Clash badge top
          drawText(ctx, '0P', r.cx, oy + 14, 11, '#FFE600', 'center', '#0B0C18');
          // Giant crisp pixel X
          drawPixelX(ctx, r.cx, oy + 39, 18);
          // Mini avatars of clashing players at bottom
          const count = outcome.owners.length;
          const avSize = count >= 4 ? 16 : 18;
          const gap = 2;
          const totalW = count * avSize + (count - 1) * gap;
          const startX = Math.round(r.cx - totalW / 2);
          for (let k = 0; k < count; k++) {
            const owner = outcome.owners[k];
            const ax = startX + k * (avSize + gap);
            const ay = oy + r.h - avSize - 5;
            ctx.fillStyle = owner.color || '#FF3366';
            ctx.fillRect(ax - 1, ay - 1, avSize + 2, avSize + 2);
            ctx.fillStyle = '#0D0E1B';
            ctx.fillRect(ax, ay, avSize, avSize);
            if (api.drawAvatar) {
              api.drawAvatar(ctx, owner.avatarId, ax, ay, avSize);
            }
          }
        } else if (phase === 'reveal' && (outcome.type === 'solo' || outcome.type === 'trap')) {
          const owner = outcome.owners[0];
          const bounce = outcome.type === 'solo' ? Math.round(Math.sin(elapsed * 14) * 2) : 0;
          const badgeTxt = outcome.type === 'trap' ? '-10' : '+' + tile.value;
          const badgeCol = outcome.type === 'trap' ? '#FF3366' : tile.kind === 'gold' ? '#FFE600' : '#00FF9D';

          // Owner name ribbon
          ctx.fillStyle = owner.color || '#FFE600';
          ctx.fillRect(ox + 6, oy + 6, r.w - 12, 14);
          drawText(ctx, String(owner.name || '').slice(0, 6).toUpperCase(), r.cx, oy + 13, 9, '#0B0C18', 'center', null);

          // Owner 12x12 pixel avatar zoomed cleanly
          const avSize = 36;
          const ax = Math.round(r.cx - avSize / 2);
          const ay = Math.round(oy + 24 + bounce);
          ctx.fillStyle = '#0B0C18';
          ctx.fillRect(ax - 2, ay - 2, avSize + 4, avSize + 4);
          ctx.fillStyle = owner.color || '#00FF9D';
          ctx.fillRect(ax - 1, ay - 1, avSize + 2, avSize + 2);
          ctx.fillStyle = '#14172D';
          ctx.fillRect(ax, ay, avSize, avSize);
          if (api.drawAvatar) {
            api.drawAvatar(ctx, owner.avatarId, ax + 1, ay + 1, avSize - 2);
          }

          // Score label at bottom
          drawText(ctx, badgeTxt, r.cx, oy + 72, 15, badgeCol, 'center', '#0B0C18');
        } else {
          // Normal pick view (or unselected dimmed tile during reveal)
          if (tile.kind === 'gold') {
            drawGoldenLemonIcon(ctx, r.cx, oy + 28, pulse);
            drawText(ctx, '30', r.cx, oy + 58, 22, '#FFE600', 'center', '#0B0C18');
            drawText(ctx, 'ALTIN', r.cx, oy + 74, 9, '#FFF9A6', 'center', '#0B0C18');
          } else if (tile.kind === 'shield') {
            drawShieldIcon(ctx, r.cx, oy + 26, pulse);
            // x2 mini tag in top right corner
            ctx.fillStyle = '#00FF9D';
            ctx.fillRect(ox + r.w - 24, oy + 5, 19, 13);
            drawText(ctx, 'x2', ox + r.w - 14, oy + 12, 9, '#0B0C18', 'center', null);
            drawText(ctx, '+15', r.cx, oy + 56, 20, '#FFFFFF', 'center', '#0B0C18');
            drawText(ctx, 'KALKAN', r.cx, oy + 73, 9, '#00F0FF', 'center', '#0B0C18');
          } else if (tile.kind === 'trap') {
            drawTrapIceIcon(ctx, r.cx, oy + 28);
            drawText(ctx, '-10', r.cx, oy + 58, 20, '#FF6B8A', 'center', '#0B0C18');
            drawText(ctx, 'BUZ', r.cx, oy + 74, 9, '#38BDF8', 'center', '#0B0C18');
          } else {
            if (tile.value === 20) {
              drawDiamondIcon(ctx, r.cx, oy + 26, '#B366FF', '#F3E8FF');
            } else if (tile.value === 15) {
              drawDiamondIcon(ctx, r.cx, oy + 26, '#00F0FF', '#E0FFFF');
            } else if (tile.value === 10) {
              drawGemPip(ctx, r.cx, oy + 26, '#00FF9D', 12);
            } else {
              drawGemPip(ctx, r.cx, oy + 26, '#818CF8', 8);
            }
            drawText(ctx, String(tile.value), r.cx, oy + 58, 24, tile.text, 'center', '#0B0C18');
            drawText(ctx, 'PUAN', r.cx, oy + 74, 8, tile.badge, 'center', null);
          }

          // Local player's neon corner selection bracket & SEN badge
          if (phase === 'pick' && isLocalPick) {
            const bracketCol = pulse > 0.5 ? '#FFFFFF' : '#FFE600';
            ctx.fillStyle = bracketCol;
            ctx.fillRect(ox - 2, oy - 2, 14, 4);
            ctx.fillRect(ox - 2, oy - 2, 4, 14);
            ctx.fillRect(ox + r.w - 12, oy - 2, 14, 4);
            ctx.fillRect(ox + r.w - 2, oy - 2, 4, 14);
            ctx.fillRect(ox - 2, oy + r.h - 2, 14, 4);
            ctx.fillRect(ox - 2, oy + r.h - 12, 4, 14);
            ctx.fillRect(ox + r.w - 12, oy + r.h - 2, 14, 4);
            ctx.fillRect(ox + r.w - 2, oy + r.h - 12, 4, 14);

            // Top-left SEN pill
            ctx.fillStyle = '#FFE600';
            ctx.fillRect(ox + 5, oy + 5, 25, 12);
            drawText(ctx, 'SEN', ox + 17, oy + 11, 8, '#0B0C18', 'center', null);
          }
        }

        // Reveal brief white flash
        if (phase === 'reveal' && revealFlash > 0.05 && outcome.type !== 'none') {
          ctx.fillStyle = 'rgba(255,255,255,' + (revealFlash * 0.45).toFixed(2) + ')';
          ctx.fillRect(ox + 3, oy + 3, r.w - 6, r.h - 6);
        }

        ctx.restore();
      }

      function drawGrid(ctx) {
        // Outer grid frame strictly inside x:[10..350], y:[86..482]
        drawBox(ctx, 11, 86, 338, 396, '#15172E', '#2D3566', null);
        // Subtle neon corner pixels on frame
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(11, 86, 10, 3);
        ctx.fillRect(11, 86, 3, 10);
        ctx.fillRect(339, 86, 10, 3);
        ctx.fillRect(346, 86, 3, 10);
        ctx.fillRect(11, 479, 10, 3);
        ctx.fillRect(11, 472, 3, 10);
        ctx.fillRect(339, 479, 10, 3);
        ctx.fillRect(346, 472, 3, 10);

        for (let i = 0; i < board.length; i++) {
          drawTile(ctx, board[i], i);
        }
      }

      function drawBottomPanel(ctx) {
        // Summary strip (y: 494..534)
        drawBox(ctx, 12, 494, 336, 40, '#181B36', summaryColor || '#3E4782', '#090A14');
        drawText(ctx, summaryText, LOGICAL_W / 2, 514, 11, summaryColor || '#FFFFFF', 'center', '#090A14');

        // 4 player tactical status cards (y: 542..624, max shadow y=628 <= 630)
        const cardW = 79;
        const cardH = 82;
        const cardGap = 6;
        const startX = 13; // 13 + 4*79 + 3*6 = 347

        for (let i = 0; i < 4; i++) {
          const cx = startX + i * (cardW + cardGap);
          const cy = 542;
          const p = players[i];

          if (!p) {
            drawBox(ctx, cx, cy, cardW, cardH, '#14162A', '#282F59', null);
            drawText(ctx, 'BOŞ', cx + cardW / 2, cy + cardH / 2, 10, '#4E588A', 'center', null);
            continue;
          }

          const hasPicked = typeof picks[p.id] === 'number';
          const isLocal = p.id === localId;
          const res = playerRoundResult[p.id];

          let border = p.color || '#3E4782';
          if (phase === 'pick' && hasPicked) {
            border = '#00FF9D';
          } else if (phase === 'reveal' && res) {
            border = res.color;
          } else if (!isLocal) {
            border = '#343D70';
          }

          drawBox(ctx, cx, cy, cardW, cardH, '#181B36', border, '#090A14');

          // Top role bar
          const topBarColor = p.color || '#00F0FF';
          ctx.fillStyle = topBarColor;
          ctx.fillRect(cx + 3, cy + 3, cardW - 6, 12);
          const roleLabel = isLocal ? 'SEN' : p.isBot ? (DIFF_TAG[p.difficulty] || 'NRM') : 'OYU';
          drawText(ctx, roleLabel, cx + cardW / 2, cy + 9, 8, '#0B0C18', 'center', null);

          // Pixel avatar
          const avSize = 28;
          const ax = Math.round(cx + (cardW - avSize) / 2);
          const ay = cy + 18;
          ctx.fillStyle = '#0D0E1B';
          ctx.fillRect(ax - 1, ay - 1, avSize + 2, avSize + 2);
          if (api.drawAvatar) {
            api.drawAvatar(ctx, p.avatarId, ax, ay, avSize);
          }

          // Short player name
          drawText(ctx, String(p.name || '').slice(0, 6), cx + cardW / 2, cy + 54, 9, '#F4F6FF', 'center', '#090A14');

          // Bottom status chip
          const pillX = cx + 6;
          const pillY = cy + 62;
          const pillW = cardW - 12;
          const pillH = 15;

          if (phase === 'pick') {
            if (hasPicked) {
              ctx.fillStyle = '#0F3829';
              ctx.fillRect(pillX, pillY, pillW, pillH);
              drawRectBorder(ctx, pillX, pillY, pillW, pillH, '#00FF9D', 1);
              drawPixelLock(ctx, pillX + 6, pillY + 2, '#FFE600');
              drawText(ctx, 'KİLİT', pillX + 41, pillY + 8, 8, '#00FF9D', 'center', null);
            } else {
              const dots = '.'.repeat(1 + (Math.floor(elapsed * 3 + i) % 3));
              ctx.fillStyle = '#212649';
              ctx.fillRect(pillX, pillY, pillW, pillH);
              drawText(ctx, 'SEÇ' + dots, cx + cardW / 2, pillY + 8, 8, '#9AA6D6', 'center', null);
            }
          } else {
            const chipText = res ? res.text : '0P';
            const chipColor = res ? res.color : '#8A94BF';
            ctx.fillStyle = '#0D0E1B';
            ctx.fillRect(pillX, pillY, pillW, pillH);
            drawRectBorder(ctx, pillX, pillY, pillW, pillH, chipColor, 1);
            drawText(ctx, chipText, cx + cardW / 2, pillY + 8, 9, chipColor, 'center', null);
          }
        }
      }

      // Initialize round 1 immediately so countdown preview shows a crisp board!
      startNextRound();

      return {
        start: function () {
          started = true;
          elapsed = 0;
          if (typeof api.setTurnInfo === 'function') api.setTurnInfo(round, TOTAL_ROUNDS);
        },

        update: function (dt) {
          if (!started || finished) return;
          elapsed += dt;

          if (revealFlash > 0) {
            revealFlash = Math.max(0, revealFlash - dt * 4.5);
          }

          if (phase === 'pick') {
            phaseTimer -= dt;

            // Update bot decisions (deterministic RNG seed keeps host & guest aligned)
            for (let i = 0; i < players.length; i++) {
              const p = players[i];
              if (!p.isBot) continue;
              if (typeof picks[p.id] === 'number') continue;
              botTimers[p.id] = (botTimers[p.id] || 1) - dt;
              if (botTimers[p.id] <= 0) {
                const chosen = chooseBotTile(p);
                setPlayerPick(p.id, chosen, false);
              }
            }

            // Last-second tick cue
            if (!urgentTicked && phaseTimer <= 1.1 && phaseTimer > 0) {
              urgentTicked = true;
              if (api.sfx && typeof api.sfx.tick === 'function') api.sfx.tick();
            }

            // If everyone locked in, pause briefly then reveal
            if (earlyLockTimer >= 0) {
              earlyLockTimer -= dt;
              if (earlyLockTimer <= 0) {
                resolveRound();
                return;
              }
            }

            if (phaseTimer <= 0) {
              phaseTimer = 0;
              resolveRound();
            }
            return;
          }

          if (phase === 'reveal') {
            phaseTimer -= dt;
            if (phaseTimer <= 0) {
              phaseTimer = 0;
              if (round >= TOTAL_ROUNDS) {
                phase = 'done';
                phaseTimer = FINAL_HOLD;
              } else {
                startNextRound();
              }
            }
            return;
          }

          if (phase === 'done') {
            phaseTimer -= dt;
            if (phaseTimer <= 0) {
              finished = true;
              if (api.finish) api.finish();
            }
          }
        },

        onPointerDown: function (x, y, playerId) {
          if (!started || finished || phase !== 'pick') return;
          const idx = hitTestGrid(x, y);
          if (idx < 0) return;
          const pid = playerId || localId;
          const accepted = setPlayerPick(pid, idx, pid === localId);
          if (accepted && !api.isHost && typeof api.sendAction === 'function') {
            api.sendAction({ type: 'SELECT', cell: idx, round: round });
          }
        },

        onRemoteAction: function (playerId, action) {
          if (!api.isHost || !started || finished || phase !== 'pick') return;
          if (!action || typeof action !== 'object') return;
          if (action.type === 'SELECT' && action.round === round) {
            const idx = Number(action.cell);
            if (Number.isInteger(idx) && idx >= 0 && idx < board.length) {
              setPlayerPick(playerId, idx, false);
            }
          }
        },

        render: function (ctx) {
          drawBackground(ctx);
          drawHeader(ctx);
          drawGrid(ctx);
          drawBottomPanel(ctx);
        },

        destroy: function () {
          finished = true;
          started = false;
        }
      };
    }
  });
})();
