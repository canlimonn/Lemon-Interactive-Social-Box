/* Lemon Interactive - Social Box | Oyun 02: Piksel Kilit */
(function () {
  'use strict';

  const W = 360;
  const H = 640;

  // Layout bounds (all strictly within x: [10..350], y: [8..630])
  const HUD_BOX = { x: 12, y: 12, w: 336, h: 66 };
  const CHAMBER = { x: 12, y: 92, w: 336, h: 290 };
  const RAIL = { x: 26, y: 134, w: 308, h: 42 };
  const BTN = { x: 16, y: 396, w: 328, h: 122 };
  const STRIP_Y = 530;
  const STRIP_H = 96;
  const CARD_W = 79;
  const CARD_GAP = 6;
  const CARD_START_X = 13;

  const BONUS_START_FLOOR = 10;
  const LOCKOUT_SEC = 0.35;
  const BLOCK_H = 17;
  const MAX_VISIBLE_BLOCKS = 8;

  const BOT_CONFIG = {
    easy: {
      hitRate: 0.55,
      perfShare: 0.20,
      speedMul: 0.78,
      minPasses: 0,
      maxPasses: 2,
      missMin: 0.04,
      missMax: 0.14
    },
    normal: {
      hitRate: 0.72,
      perfShare: 0.34,
      speedMul: 0.96,
      minPasses: 0,
      maxPasses: 1,
      missMin: 0.03,
      missMax: 0.11
    },
    hard: {
      hitRate: 0.86,
      perfShare: 0.52,
      speedMul: 1.12,
      minPasses: 0,
      maxPasses: 1,
      missMin: 0.025,
      missMax: 0.09
    }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function levelSpeed(blocks) {
    return Math.min(2.15, 0.84 + blocks * 0.064);
  }

  function zoneHalfWidths(blocks) {
    const goodW = Math.max(0.16, 0.38 - blocks * 0.011);
    const perfW = Math.max(0.048, 0.11 - blocks * 0.0032);
    return {
      goodHalf: goodW * 0.5,
      perfHalf: perfW * 0.5,
      goodW: goodW,
      perfW: perfW
    };
  }

  function fallbackDrawPixelBox(ctx, x, y, w, h, fill, border, shadow) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rw = Math.round(w);
    const rh = Math.round(h);
    const bw = 3;
    ctx.save();
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillRect(rx + 2, ry + 4, rw, rh);
    }
    ctx.fillStyle = border || '#3E4782';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.fillStyle = fill || '#1B1E38';
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, rh - bw * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(rx + bw, ry + bw, rw - bw * 2, 2);
    ctx.restore();
  }

  function fallbackDrawPixelText(ctx, text, x, y, size, color, align, outlineColor) {
    const px = Math.round(size || 16);
    ctx.save();
    ctx.font = '900 ' + px + 'px "SFMono-Regular", ui-monospace, Menlo, Monaco, Consolas, monospace';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    const str = String(text);
    if (outlineColor) {
      const off = Math.max(2, Math.round(px * 0.12));
      ctx.fillStyle = outlineColor;
      ctx.fillText(str, x - off, y);
      ctx.fillText(str, x + off, y);
      ctx.fillText(str, x, y - off);
      ctx.fillText(str, x, y + off);
      ctx.fillText(str, x + off, y + off);
    }
    ctx.fillStyle = color || '#FFFFFF';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function getHelpers(api) {
    const lb = window.LemonBox || {};
    return {
      box: typeof api.drawPixelBox === 'function'
        ? api.drawPixelBox
        : (typeof lb.drawPixelBox === 'function' ? lb.drawPixelBox : fallbackDrawPixelBox),
      text: typeof api.drawPixelText === 'function'
        ? api.drawPixelText
        : (typeof lb.drawPixelText === 'function' ? lb.drawPixelText : fallbackDrawPixelText),
      avatar: typeof api.drawAvatar === 'function'
        ? api.drawAvatar
        : (typeof lb.drawAvatar === 'function' ? lb.drawAvatar : null)
    };
  }

  function safeRng(api) {
    if (typeof api.rng === 'function') return api.rng;
    let s = (Number(api.seed) || 12345) >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  window.LemonBox.registerGame({
    id: 'piksel-kilit',
    number: '02',
    title: 'Piksel Kilit',
    genre: 'Zamanlama',
    duration: 45,
    accent: '#00F0FF',
    ruleText: 'Çizgi yeşil hedefteyken ekrana dokun!',

    create: function (api) {
      const ui = getHelpers(api);
      const rng = safeRng(api);
      const players = Array.isArray(api.players) ? api.players : [];

      let started = false;
      let elapsed = 0;
      let destroyed = false;

      // Ambient pixel stars for depth
      const stars = [];
      for (let i = 0; i < 24; i++) {
        stars.push({
          x: Math.floor(rng() * W),
          y: Math.floor(rng() * H),
          size: rng() > 0.72 ? 3 : 2,
          phase: rng() * Math.PI * 2,
          color: i % 3 === 0 ? '#00F0FF' : i % 3 === 1 ? '#FFE600' : '#B366FF'
        });
      }

      // Per-player simulation states
      const pStates = {};
      players.forEach(function (p, idx) {
        const diff = p.difficulty && BOT_CONFIG[p.difficulty] ? p.difficulty : 'normal';
        const st = {
          player: p,
          index: idx,
          blocks: 0,
          combo: 0,
          maxCombo: 0,
          hits: 0,
          perfects: 0,
          attempts: 0,
          lockout: 0,
          pos: 0.08 + rng() * 0.14,
          dir: idx % 2 === 0 ? 1 : -1,
          trail: [],
          lastResult: '', // 'perfect' | 'good' | 'miss'
          lastDelta: 0,
          lastResultTimer: 0,
          flashColor: '',
          flashTimer: 0,
          btnPressTimer: 0,
          // Local visual tower stack
          stack: [],
          dropAnim: 0,
          dropFromOffset: 0,
          squashTimer: 0,
          cameraBlocks: 0,
          // Bot internal invisible rail plan
          diff: diff,
          botCooldown: 0.45 + rng() * 0.55,
          botArmed: false,
          botPassesLeft: 0,
          botTargetPos: 0.5,
          botPrevPos: 0.1,
          botPrevDir: 1
        };
        if (p.isBot) {
          planBotStrike(st);
        }
        pStates[p.id] = st;
      });

      function planBotStrike(st) {
        const cfg = BOT_CONFIG[st.diff] || BOT_CONFIG.normal;
        const z = zoneHalfWidths(st.blocks);
        const r = rng();
        const side = rng() < 0.5 ? -1 : 1;
        let target = 0.5;

        if (r < cfg.hitRate) {
          if (rng() < cfg.perfShare) {
            target = 0.5 + side * rng() * z.perfHalf * 0.85;
          } else {
            const inner = z.perfHalf + 0.004;
            const outer = Math.max(inner + 0.006, z.goodHalf * 0.92);
            target = 0.5 + side * (inner + rng() * (outer - inner));
          }
        } else {
          const missOffset = z.goodHalf + cfg.missMin + rng() * (cfg.missMax - cfg.missMin);
          target = clamp(0.5 + side * missOffset, 0.05, 0.95);
        }

        st.botTargetPos = clamp(target, 0.04, 0.96);
        const span = Math.max(0, cfg.maxPasses - cfg.minPasses);
        st.botPassesLeft = cfg.minPasses + (span > 0 ? Math.floor(rng() * (span + 1)) : 0);
        st.botArmed = true;
      }

      function getLocalState() {
        if (api.localPlayerId && pStates[api.localPlayerId]) {
          return pStates[api.localPlayerId];
        }
        for (let i = 0; i < players.length; i++) {
          if (players[i].isLocal && pStates[players[i].id]) {
            return pStates[players[i].id];
          }
        }
        return players.length ? pStates[players[0].id] : null;
      }

      function evaluatePosition(pos, blocks) {
        const z = zoneHalfWidths(blocks);
        const dist = Math.abs(pos - 0.5);
        if (dist <= z.perfHalf) return 'perfect';
        if (dist <= z.goodHalf) return 'good';
        return 'miss';
      }

      function computeOutcome(kind, st) {
        const isBonusFloor = st.blocks >= BONUS_START_FLOOR;
        if (kind === 'perfect') {
          const nextCombo = st.combo + 1;
          const comboBonus = Math.min(25, (nextCombo - 1) * 5);
          const bonusPts = isBonusFloor ? 10 : 0;
          return {
            kind: 'perfect',
            delta: 25 + comboBonus + bonusPts,
            comboBonus: comboBonus,
            bonusPts: bonusPts,
            nextCombo: nextCombo,
            isBonusFloor: isBonusFloor
          };
        }
        if (kind === 'good') {
          const nextCombo = st.combo + 1;
          const bonusPts = isBonusFloor ? 5 : 0;
          return {
            kind: 'good',
            delta: 12 + bonusPts,
            comboBonus: 0,
            bonusPts: bonusPts,
            nextCombo: nextCombo,
            isBonusFloor: isBonusFloor
          };
        }
        return {
          kind: 'miss',
          delta: -5,
          comboBonus: 0,
          bonusPts: 0,
          nextCombo: 0,
          isBonusFloor: false
        };
      }

      function applyOutcome(st, outcome, isLocalFeedback, shouldAddScore) {
        st.attempts += 1;
        st.lastResult = outcome.kind;
        st.lastDelta = outcome.delta;
        st.lastResultTimer = 1.05;

        if (outcome.kind === 'perfect' || outcome.kind === 'good') {
          st.blocks += 1;
          st.hits += 1;
          if (outcome.kind === 'perfect') st.perfects += 1;
          st.combo = outcome.nextCombo;
          if (st.combo > st.maxCombo) st.maxCombo = st.combo;

          st.stack.push({
            floor: st.blocks,
            kind: outcome.kind,
            bonus: outcome.isBonusFloor
          });
          if (st.stack.length > 18) {
            st.stack.shift();
          }
          st.dropAnim = 1.0;
          st.dropFromOffset = 34;
          st.squashTimer = 0.16;
          st.flashColor = outcome.kind === 'perfect' ? '#FFE600' : '#00FF9D';
          st.flashTimer = 0.24;

          if (shouldAddScore && typeof api.addScore === 'function') {
            api.addScore(st.player.id, outcome.delta);
          }

          if (isLocalFeedback) {
            const centerX = RAIL.x + RAIL.w * 0.5;
            const centerY = RAIL.y + RAIL.h * 0.5;
            if (outcome.kind === 'perfect') {
              if (api.sfx && api.sfx.combo) api.sfx.combo(st.combo);
              if (api.burst) api.burst(centerX, centerY, '#FFE600', 18);
              if (api.burst) api.burst(centerX, 270, outcome.isBonusFloor ? '#FF3366' : '#00F0FF', 10);
              if (api.popup) {
                const label = outcome.bonusPts > 0
                  ? 'KUSURSUZ! +' + outcome.delta
                  : 'KUSURSUZ +' + outcome.delta;
                api.popup(centerX, RAIL.y - 12, label, '#FFE600');
              }
              if (api.shake) api.shake(4.5);
            } else {
              if (api.sfx && api.sfx.good) api.sfx.good();
              if (api.burst) api.burst(centerX, centerY, '#00FF9D', 11);
              if (api.popup) api.popup(centerX, RAIL.y - 12, 'İYİ +' + outcome.delta, '#00FF9D');
              if (api.shake) api.shake(2);
            }
          } else {
            // Subtle spark ping on the player's mini-tower card
            const cx = CARD_START_X + st.index * (CARD_W + CARD_GAP) + CARD_W * 0.5;
            if (api.burst && outcome.kind === 'perfect') {
              api.burst(cx, STRIP_Y + 26, '#FFE600', 5);
            }
          }
        } else {
          st.combo = 0;
          st.lockout = LOCKOUT_SEC;
          st.flashColor = '#FF3366';
          st.flashTimer = 0.28;

          if (shouldAddScore && typeof api.addScore === 'function') {
            api.addScore(st.player.id, outcome.delta);
          }

          if (isLocalFeedback) {
            const centerX = RAIL.x + RAIL.w * 0.5;
            const centerY = RAIL.y + RAIL.h * 0.5;
            if (api.sfx && api.sfx.bad) api.sfx.bad();
            if (api.burst) api.burst(centerX, centerY, '#FF3366', 12);
            if (api.popup) api.popup(centerX, RAIL.y - 12, 'KAÇTI! -5', '#FF3366');
            if (api.shake) api.shake(8);
          }
        }
      }

      function attemptLocalLock(playerId) {
        if (!started || destroyed) return;
        const localSt = getLocalState();
        if (!localSt) return;
        if (playerId && playerId !== localSt.player.id) return;
        if (localSt.lockout > 0) return;

        localSt.btnPressTimer = 0.14;
        const kind = evaluatePosition(localSt.pos, localSt.blocks);
        const outcome = computeOutcome(kind, localSt);

        // Apply immediately for zero-latency mobile feel
        applyOutcome(localSt, outcome, true, true);

        // Non-host guests notify host so authoritative score stays synced
        if (!api.isHost && typeof api.sendAction === 'function') {
          api.sendAction({
            type: 'LOCK',
            kind: outcome.kind,
            delta: outcome.delta,
            blocks: localSt.blocks,
            hits: localSt.hits,
            attempts: localSt.attempts,
            combo: localSt.combo
          });
        }
      }

      function stepBot(st, dt) {
        if (!api.isHost) return;
        if (st.lockout > 0) return;

        if (st.botCooldown > 0) {
          st.botCooldown -= dt;
          return;
        }

        const cfg = BOT_CONFIG[st.diff] || BOT_CONFIG.normal;
        const spd = levelSpeed(st.blocks) * cfg.speedMul;

        st.botPrevPos = st.pos;
        st.botPrevDir = st.dir;

        st.pos += st.dir * spd * dt;
        if (st.pos >= 1) {
          st.pos = 1 - (st.pos - 1);
          st.dir = -1;
        } else if (st.pos <= 0) {
          st.pos = -st.pos;
          st.dir = 1;
        }

        if (!st.botArmed) {
          planBotStrike(st);
        }

        // Detect crossing botTargetPos in current direction
        const crossed =
          (st.botPrevDir === st.dir &&
            ((st.dir > 0 && st.botPrevPos <= st.botTargetPos && st.pos >= st.botTargetPos) ||
              (st.dir < 0 && st.botPrevPos >= st.botTargetPos && st.pos <= st.botTargetPos)));

        if (crossed) {
          if (st.botPassesLeft > 0) {
            st.botPassesLeft -= 1;
            return;
          }
          const kind = evaluatePosition(st.botTargetPos, st.blocks);
          const outcome = computeOutcome(kind, st);
          applyOutcome(st, outcome, false, true);
          st.botArmed = false;
          // Short natural recovery between bot locks
          const basePause = st.diff === 'easy' ? 0.56 : st.diff === 'normal' ? 0.34 : 0.18;
          st.botCooldown = basePause + rng() * (st.diff === 'easy' ? 0.45 : 0.25);
        }
      }

      function updatePlayerTimers(st, dt) {
        if (st.lockout > 0) st.lockout = Math.max(0, st.lockout - dt);
        if (st.lastResultTimer > 0) st.lastResultTimer = Math.max(0, st.lastResultTimer - dt);
        if (st.flashTimer > 0) st.flashTimer = Math.max(0, st.flashTimer - dt);
        if (st.btnPressTimer > 0) st.btnPressTimer = Math.max(0, st.btnPressTimer - dt);
        if (st.dropAnim > 0) st.dropAnim = Math.max(0, st.dropAnim - dt * 7.5);
        if (st.squashTimer > 0) st.squashTimer = Math.max(0, st.squashTimer - dt);

        const targetCam = Math.max(0, st.blocks - MAX_VISIBLE_BLOCKS + 1);
        st.cameraBlocks += (targetCam - st.cameraBlocks) * Math.min(1, dt * 10);
      }

      // Drawing functions
      function drawBackground(ctx) {
        // Deep modern indigo gradient bands
        ctx.fillStyle = '#0F1124';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#141731';
        ctx.fillRect(0, 84, W, 306);
        ctx.fillStyle = '#11142B';
        ctx.fillRect(0, 390, W, 134);

        // Subtle pixel grid
        ctx.fillStyle = 'rgba(0, 240, 255, 0.045)';
        for (let gx = 18; gx < W; gx += 24) {
          ctx.fillRect(gx, 0, 1, H);
        }
        for (let gy = 18; gy < H; gy += 24) {
          ctx.fillRect(0, gy, W, 1);
        }

        // Twinkling ambient pixels
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const tw = 0.25 + 0.4 * Math.sin(elapsed * 2.4 + s.phase);
          ctx.save();
          ctx.globalAlpha = tw;
          ctx.fillStyle = s.color;
          ctx.fillRect(s.x, s.y, s.size, s.size);
          ctx.restore();
        }
      }

      function drawTopHud(ctx, localSt) {
        ui.box(ctx, HUD_BOX.x, HUD_BOX.y, HUD_BOX.w, HUD_BOX.h, '#1B1E38', '#34427A', '#090A14');

        // Dividers
        ctx.fillStyle = '#2B3563';
        ctx.fillRect(120, HUD_BOX.y + 10, 2, HUD_BOX.h - 20);
        ctx.fillRect(230, HUD_BOX.y + 10, 2, HUD_BOX.h - 20);

        const blocks = localSt ? localSt.blocks : 0;
        const lv = blocks + 1;
        const combo = localSt ? localSt.combo : 0;
        const z = zoneHalfWidths(blocks);
        const pct = Math.round(z.goodW * 100);
        const isBonus = blocks >= BONUS_START_FLOOR;

        // Col 1: Seviye / Kat
        ui.text(ctx, 'SEVİYE', 66, 28, 10, '#8FA0CC', 'center', '#090A14');
        ui.text(ctx, 'KAT ' + lv, 66, 52, 18, isBonus ? '#FFE600' : '#00F0FF', 'center', '#090A14');
        ui.text(ctx, isBonus ? 'BONUS MOD' : 'NORMAL', 66, 68, 8, isBonus ? '#FF6B9D' : '#6F7FA8', 'center', null);

        // Col 2: Seri (Combo)
        const comboColor = combo >= 5 ? '#FFE600' : combo >= 2 ? '#00FF9D' : '#E8EEFF';
        const comboBonus = combo >= 2 ? Math.min(25, (combo - 1) * 5) : 0;
        ui.text(ctx, 'SERİ', 175, 28, 10, '#8FA0CC', 'center', '#090A14');
        ui.text(ctx, 'x' + combo, 175, 50, 22, comboColor, 'center', '#090A14');
        ui.text(ctx, combo >= 2 ? '+' + comboBonus + ' BONUS' : 'HEDEF: SARI', 175, 68, 8, combo >= 2 ? '#FFE600' : '#6F7FA8', 'center', null);

        // Col 3: Target Width Gauge
        ui.text(ctx, 'HEDEF GENİŞ.', 287, 27, 9, '#8FA0CC', 'center', '#090A14');
        const gx = 242;
        const gy = 39;
        const gw = 90;
        const gh = 14;
        ctx.fillStyle = '#0B0D1D';
        ctx.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
        ctx.fillStyle = '#252C52';
        ctx.fillRect(gx, gy, gw, gh);

        const miniGoodW = Math.round(gw * z.goodW);
        const miniGoodX = Math.round(gx + (gw - miniGoodW) * 0.5);
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(miniGoodX, gy + 1, miniGoodW, gh - 2);
        ctx.fillStyle = '#00B8D4';
        ctx.fillRect(miniGoodX, gy + gh - 4, miniGoodW, 3);

        const miniPerfW = Math.max(4, Math.round(gw * z.perfW));
        const miniPerfX = Math.round(gx + (gw - miniPerfW) * 0.5);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(miniPerfX, gy + 1, miniPerfW, gh - 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(gx + gw * 0.5) - 1, gy, 2, gh);

        ui.text(ctx, '%' + pct + ' ALAN', 287, 65, 9, '#00F0FF', 'center', '#090A14');
      }

      function drawBonusStripes(ctx, x, y, w, h, offset) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        const step = 10;
        const shift = Math.floor(offset) % step;
        for (let sx = x - step; sx < x + w + step; sx += step) {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(sx + shift, y, 5, h);
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(sx + shift + 5, y, 5, h);
        }
        ctx.restore();
      }

      function drawTowerBlock(ctx, x, y, w, h, info, squashPx) {
        const bw = Math.round(w + squashPx * 2);
        const bh = Math.max(8, Math.round(h - squashPx));
        const bx = Math.round(x - bw * 0.5);
        const by = Math.round(y + (h - bh));

        let body = '#00D9F5';
        let top = '#9DFBFF';
        let side = '#0082A3';
        let core = '#00FF9D';

        if (info.kind === 'perfect') {
          body = '#FFE600';
          top = '#FFFAB3';
          side = '#C99600';
          core = '#FFFFFF';
        } else if (info.bonus) {
          body = '#FF3366';
          top = '#FF9EB8';
          side = '#A81741';
          core = '#FFE600';
        }

        // Outline
        ctx.fillStyle = '#090A14';
        ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);

        // Main bevel
        ctx.fillStyle = side;
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = body;
        ctx.fillRect(bx, by, bw - 3, bh - 3);
        ctx.fillStyle = top;
        ctx.fillRect(bx, by, bw - 3, 3);

        // Bonus edge notches past floor 10
        if (info.bonus) {
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(bx + 2, by + 3, 6, bh - 6);
          ctx.fillRect(bx + bw - 10, by + 3, 6, bh - 6);
        }

        // Inner pixel diodes
        ctx.fillStyle = '#0D1024';
        const pipY = by + Math.floor(bh * 0.5) - 2;
        ctx.fillRect(bx + 14, pipY, bw - 28, 4);
        ctx.fillStyle = core;
        ctx.fillRect(bx + 16, pipY + 1, bw - 32, 2);

        // Perfect wing sparks
        if (info.kind === 'perfect') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(bx + 4, by + 2, 4, 2);
          ctx.fillRect(bx + bw - 10, by + 2, 4, 2);
        }
      }

      function drawChamber(ctx, localSt) {
        const blocks = localSt ? localSt.blocks : 0;
        const isBonus = blocks >= BONUS_START_FLOOR;
        const chamberBorder = isBonus
          ? (Math.sin(elapsed * 8) > 0 ? '#FFE600' : '#FF3366')
          : '#303D73';

        ui.box(ctx, CHAMBER.x, CHAMBER.y, CHAMBER.w, CHAMBER.h, '#13162D', chamberBorder, '#090A14');

        // Chamber header strip (y: 100..122)
        ui.text(ctx, 'KİLİT KULESİ', 24, 111, 10, '#00F0FF', 'left', '#090A14');
        if (isBonus) {
          const pulse = Math.sin(elapsed * 10) > 0 ? '#FFE600' : '#FF6B9D';
          ui.text(ctx, '★ BONUS ŞERİDİ AKTİF ★', 336, 111, 9, pulse, 'right', '#090A14');
        } else {
          const rem = BONUS_START_FLOOR - blocks;
          ui.text(ctx, 'BONUS: ' + rem + ' KAT KALDI', 336, 111, 9, '#9AA8D1', 'right', '#090A14');
        }

        // Rail background housing
        const z = zoneHalfWidths(blocks);
        const rx = RAIL.x;
        const ry = RAIL.y;
        const rw = RAIL.w;
        const rh = RAIL.h;
        const rcx = rx + rw * 0.5;

        ctx.fillStyle = '#080914';
        ctx.fillRect(rx - 4, ry - 4, rw + 8, rh + 8);
        ctx.fillStyle = isBonus ? '#FFE600' : '#3E4C8A';
        ctx.fillRect(rx - 2, ry - 2, rw + 4, rh + 4);
        ctx.fillStyle = '#0E1126';
        ctx.fillRect(rx, ry, rw, rh);

        // Bonus shimmering top/bottom strips inside rail after floor 10
        if (isBonus) {
          drawBonusStripes(ctx, rx, ry, rw, 5, elapsed * 45);
          drawBonusStripes(ctx, rx, ry + rh - 5, rw, 5, -elapsed * 45);
        }

        // Subtle pixel graduation ticks
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let i = 1; i < 10; i++) {
          const tx = Math.round(rx + (rw * i) / 10);
          ctx.fillRect(tx, ry + 7, 2, rh - 14);
        }

        // Good Zone (Camgöbeği / Yeşil)
        const goodW = Math.round(rw * z.goodW);
        const goodX = Math.round(rcx - goodW * 0.5);
        const zoneTop = isBonus ? ry + 5 : ry + 3;
        const zoneH = isBonus ? rh - 10 : rh - 6;

        ctx.fillStyle = '#062E2A';
        ctx.fillRect(goodX - 2, zoneTop, goodW + 4, zoneH);
        ctx.fillStyle = '#00C896';
        ctx.fillRect(goodX, zoneTop, goodW, zoneH);
        ctx.fillStyle = '#00F0FF';
        ctx.fillRect(goodX, zoneTop, goodW, 6);
        ctx.fillStyle = '#00FF9D';
        ctx.fillRect(goodX + 2, zoneTop + 6, goodW - 4, zoneH - 12);

        // Perfect Core (Limon Sarısı)
        const perfW = Math.max(10, Math.round(rw * z.perfW));
        const perfX = Math.round(rcx - perfW * 0.5);
        ctx.fillStyle = '#090A14';
        ctx.fillRect(perfX - 2, zoneTop, perfW + 4, zoneH);
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(perfX, zoneTop, perfW, zoneH);
        ctx.fillStyle = '#FFFAB3';
        ctx.fillRect(perfX + 2, zoneTop, perfW - 4, 6);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(Math.round(rcx) - 1, zoneTop, 2, zoneH);

        // Center alignment arrow triangles (top & bottom of rail)
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(Math.round(rcx) - 6, ry - 9, 12, 3);
        ctx.fillRect(Math.round(rcx) - 4, ry - 6, 8, 2);
        ctx.fillRect(Math.round(rcx) - 2, ry - 4, 4, 2);

        ctx.fillRect(Math.round(rcx) - 6, ry + rh + 6, 12, 3);
        ctx.fillRect(Math.round(rcx) - 4, ry + rh + 4, 8, 2);
        ctx.fillRect(Math.round(rcx) - 2, ry + rh + 2, 4, 2);

        // Impact flash inside rail
        if (localSt && localSt.flashTimer > 0) {
          ctx.save();
          ctx.globalAlpha = clamp(localSt.flashTimer / 0.24, 0, 0.55);
          ctx.fillStyle = localSt.flashColor || '#FFE600';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.restore();
        }

        // Marker trail & neon moving marker
        if (localSt) {
          for (let i = 0; i < localSt.trail.length; i++) {
            const tr = localSt.trail[i];
            const tx = Math.round(rx + tr.pos * rw);
            ctx.save();
            ctx.globalAlpha = tr.alpha * 0.45;
            ctx.fillStyle = '#00F0FF';
            ctx.fillRect(tx - 3, ry + 2, 6, rh - 4);
            ctx.restore();
          }

          const mx = Math.round(rx + localSt.pos * rw);
          const curZone = evaluatePosition(localSt.pos, blocks);
          const glowCol = localSt.lockout > 0
            ? '#FF3366'
            : curZone === 'perfect'
              ? '#FFE600'
              : curZone === 'good'
                ? '#00FF9D'
                : '#00F0FF';

          // Outer dark crisp outline
          ctx.fillStyle = '#090A14';
          ctx.fillRect(mx - 6, ry - 6, 12, rh + 12);
          // Neon halo bar
          ctx.fillStyle = glowCol;
          ctx.fillRect(mx - 4, ry - 4, 8, rh + 8);
          // Diamond pixel caps
          ctx.fillRect(mx - 6, ry - 8, 12, 4);
          ctx.fillRect(mx - 6, ry + rh + 4, 12, 4);
          // Hot white laser core
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(mx - 2, ry - 3, 4, rh + 6);
        }

        // Lockout red hazard overlay
        if (localSt && localSt.lockout > 0) {
          ctx.save();
          ctx.globalAlpha = 0.58;
          ctx.fillStyle = '#38091A';
          ctx.fillRect(rx, ry, rw, rh);
          ctx.fillStyle = '#FF3366';
          for (let sx = rx; sx < rx + rw; sx += 16) {
            ctx.fillRect(sx, ry, 6, rh);
          }
          ctx.restore();
          ui.text(ctx, 'KİLİTLİ!', rcx, ry + rh * 0.5, 16, '#FFFFFF', 'center', '#090A14');
        }

        // Status stamp band below rail (y: 185..205)
        if (localSt && localSt.lastResultTimer > 0) {
          const rKind = localSt.lastResult;
          let stamp = 'İYİ! +' + localSt.lastDelta;
          let sCol = '#00FF9D';
          if (rKind === 'perfect') {
            stamp = '★ KUSURSUZ! +' + localSt.lastDelta + ' ★';
            sCol = '#FFE600';
          } else if (rKind === 'miss') {
            stamp = 'KAÇTI! -5  •  SERİ SIFIRLANDI';
            sCol = '#FF3366';
          }
          ui.text(ctx, stamp, 180, 195, rKind === 'miss' ? 11 : 12, sCol, 'center', '#090A14');
        } else {
          ui.text(ctx, started ? 'YEŞİLDE KİLİTLE • SARIDA KUSURSUZ!' : 'HAZIR OL...', 180, 195, 10, '#A9B8E0', 'center', '#090A14');
        }

        // Tower shaft background (y: 208..374)
        const shaftX = 22;
        const shaftY = 208;
        const shaftW = 316;
        const shaftH = 166;
        ctx.fillStyle = '#0D1022';
        ctx.fillRect(shaftX, shaftY, shaftW, shaftH);
        ctx.fillStyle = '#20284D';
        ctx.fillRect(shaftX, shaftY, shaftW, 2);

        // Vertical guide beam connecting rail center to tower center
        ctx.fillStyle = isBonus ? 'rgba(255, 230, 0, 0.12)' : 'rgba(0, 240, 255, 0.10)';
        ctx.fillRect(178, shaftY + 2, 4, shaftH - 2);

        // Side glowing rails
        ctx.fillStyle = isBonus ? '#FF3366' : '#26346B';
        ctx.fillRect(104, shaftY + 2, 3, shaftH - 2);
        ctx.fillRect(253, shaftY + 2, 3, shaftH - 2);

        // Clip tower interior
        ctx.save();
        ctx.beginPath();
        ctx.rect(shaftX, shaftY + 2, shaftW, shaftH - 2);
        ctx.clip();

        const baseTopY = 358;
        const camOffsetPx = (localSt ? localSt.cameraBlocks : 0) * BLOCK_H;

        // Ground base platform (scrolls out cleanly as tower climbs)
        const platformY = Math.round(baseTopY + camOffsetPx);
        if (platformY < shaftY + shaftH + 20) {
          ctx.fillStyle = '#090A14';
          ctx.fillRect(98, platformY - 1, 164, 18);
          ctx.fillStyle = '#38467A';
          ctx.fillRect(100, platformY, 160, 14);
          ctx.fillStyle = '#6072B5';
          ctx.fillRect(100, platformY, 160, 3);
          // Caution pixel dots
          ctx.fillStyle = '#FFE600';
          for (let px = 110; px <= 246; px += 16) {
            ctx.fillRect(px, platformY + 6, 8, 4);
          }
        }

        // Floor milestone markers on left wall
        const minMarkerFloor = Math.max(1, Math.floor((localSt ? localSt.cameraBlocks : 0)) + 1);
        const maxMarkerFloor = minMarkerFloor + 12;
        for (let f = minMarkerFloor; f <= maxMarkerFloor; f++) {
          if (f % 5 !== 0 && f !== 1) continue;
          const fy = Math.round(baseTopY - (f - 0.5) * BLOCK_H + camOffsetPx);
          if (fy < shaftY + 8 || fy > shaftY + shaftH - 6) continue;
          const isTen = f === BONUS_START_FLOOR;
          const col = isTen ? '#FFE600' : '#6476A8';
          ctx.fillStyle = col;
          ctx.fillRect(88, fy, 12, 2);
          ui.text(ctx, isTen ? '★10' : 'K' + f, 82, fy, 9, col, 'right', '#090A14');
        }

        // Render stacked blocks
        if (localSt && localSt.stack.length > 0) {
          const stack = localSt.stack;
          for (let i = 0; i < stack.length; i++) {
            const b = stack[i];
            const isTop = i === stack.length - 1;
            let by = baseTopY - b.floor * BLOCK_H + camOffsetPx;
            let squashPx = 0;
            if (isTop) {
              if (localSt.dropAnim > 0) {
                const ease = localSt.dropAnim * localSt.dropAnim;
                by -= ease * localSt.dropFromOffset;
              }
              if (localSt.squashTimer > 0) {
                squashPx = Math.sin((localSt.squashTimer / 0.16) * Math.PI) * 3;
              }
            }
            if (by > shaftY + shaftH + 10 || by < shaftY - 30) continue;
            const bw = b.kind === 'perfect' ? 124 : b.bonus ? 120 : 114;
            drawTowerBlock(ctx, 180, by, bw, BLOCK_H - 2, b, squashPx);
            ui.text(ctx, String(b.floor), 180, by + (BLOCK_H - 2) * 0.5, 9, '#090A14', 'center', null);
          }
        } else {
          // Ghost wireframe first block so objective reads immediately
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(123, baseTopY - BLOCK_H + 1, 114, BLOCK_H - 3);
          ui.text(ctx, '1. KAT', 180, baseTopY - BLOCK_H * 0.5, 9, '#00F0FF', 'center', '#090A14');
        }

        ctx.restore();

        // Right-side milestone progress bar (toward bonus floor 10 or next 5-floor step)
        const targetMilestone = blocks < BONUS_START_FLOOR
          ? BONUS_START_FLOOR
          : (Math.floor(blocks / 5) + 1) * 5;
        const prevMilestone = blocks < BONUS_START_FLOOR ? 0 : targetMilestone - 5;
        const prog = clamp((blocks - prevMilestone) / Math.max(1, targetMilestone - prevMilestone), 0, 1);

        const pxBar = 282;
        const pyBar = 228;
        const pwBar = 22;
        const phBar = 126;
        ctx.fillStyle = '#090A14';
        ctx.fillRect(pxBar - 2, pyBar - 2, pwBar + 4, phBar + 4);
        ctx.fillStyle = '#1D2448';
        ctx.fillRect(pxBar, pyBar, pwBar, phBar);
        const fillH = Math.round(phBar * prog);
        if (fillH > 0) {
          ctx.fillStyle = isBonus ? '#FF3366' : '#00F0FF';
          ctx.fillRect(pxBar + 2, pyBar + phBar - fillH, pwBar - 4, fillH);
          ctx.fillStyle = '#FFE600';
          ctx.fillRect(pxBar + 2, pyBar + phBar - fillH, pwBar - 4, Math.min(6, fillH));
        }
        ui.text(ctx, isBonus ? 'K' + targetMilestone : '★10', pxBar + pwBar * 0.5, pyBar - 10, 9, '#FFE600', 'center', '#090A14');
        ui.text(ctx, blocks + '/' + targetMilestone, pxBar + pwBar * 0.5, pyBar + phBar + 10, 8, '#A9B8E0', 'center', '#090A14');
      }

      function drawLockButton(ctx, localSt) {
        const locked = localSt && localSt.lockout > 0;
        const pressed = localSt && localSt.btnPressTimer > 0;
        const zone = localSt ? evaluatePosition(localSt.pos, localSt.blocks) : 'miss';

        const sink = pressed || locked ? 5 : 0;
        const bx = BTN.x;
        const by = BTN.y;
        const bw = BTN.w;
        const bh = BTN.h;

        let topBorder = '#00F0FF';
        let face = '#143359';
        let baseCol = '#006E87';
        let highlight = 'rgba(0, 240, 255, 0.25)';
        let subText = 'DOKUN VEYA BOŞLUK • KİLİTLE';
        let subCol = '#A8EFFF';
        let mainCol = '#FFFFFF';

        if (locked) {
          topBorder = '#FF3366';
          face = '#421426';
          baseCol = '#7A122E';
          highlight = 'rgba(255, 51, 102, 0.18)';
          subText = 'BEKLE: ' + localSt.lockout.toFixed(2) + 's';
          subCol = '#FFB0C4';
          mainCol = '#FF99B3';
        } else if (started && zone === 'perfect') {
          topBorder = '#FFE600';
          face = '#3D380E';
          baseCol = '#A68E00';
          highlight = 'rgba(255, 230, 0, 0.34)';
          subText = '★ ŞİMDİ BAS! KUSURSUZ! ★';
          subCol = '#FFE600';
          mainCol = '#FFF9B0';
        } else if (started && zone === 'good') {
          topBorder = '#00FF9D';
          face = '#0E3F39';
          baseCol = '#008C56';
          highlight = 'rgba(0, 255, 157, 0.28)';
          subText = 'YEŞİLDE! ŞİMDİ KİLİTLE!';
          subCol = '#00FF9D';
          mainCol = '#E8FFF6';
        }

        // Outer drop shadow
        ctx.fillStyle = '#070811';
        ctx.fillRect(bx + 2, by + 6, bw, bh - 4);

        // 3D arcade button side skirt
        ctx.fillStyle = baseCol;
        ctx.fillRect(bx, by + 10, bw, bh - 10);
        ctx.fillStyle = '#090A14';
        ctx.fillRect(bx, by + bh - 4, bw, 4);

        // Top depressible face
        const faceH = bh - 12;
        const fy = by + sink;
        ctx.fillStyle = topBorder;
        ctx.fillRect(bx, fy, bw, faceH);
        ctx.fillStyle = face;
        ctx.fillRect(bx + 4, fy + 4, bw - 8, faceH - 8);

        // Crisp inner bevel highlight
        ctx.fillStyle = highlight;
        ctx.fillRect(bx + 6, fy + 6, bw - 12, 16);

        // Corner arcade rivets
        ctx.fillStyle = topBorder;
        ctx.fillRect(bx + 12, fy + 12, 6, 6);
        ctx.fillRect(bx + bw - 18, fy + 12, 6, 6);
        ctx.fillRect(bx + 12, fy + faceH - 18, 6, 6);
        ctx.fillRect(bx + bw - 18, fy + faceH - 18, 6, 6);

        // Main label
        ui.text(
          ctx,
          locked ? 'KİLİTLİ' : 'KİLİTLE!',
          bx + bw * 0.5,
          fy + faceH * 0.43,
          36,
          mainCol,
          'center',
          '#090A14'
        );

        // Sub label
        ui.text(
          ctx,
          subText,
          bx + bw * 0.5,
          fy + faceH * 0.77,
          12,
          subCol,
          'center',
          '#090A14'
        );

        // Lockout progress bar across bottom of face
        if (locked) {
          const pct = clamp(localSt.lockout / LOCKOUT_SEC, 0, 1);
          const barW = Math.round((bw - 24) * pct);
          ctx.fillStyle = '#1D0810';
          ctx.fillRect(bx + 12, fy + faceH - 11, bw - 24, 5);
          ctx.fillStyle = '#FF3366';
          ctx.fillRect(bx + 12, fy + faceH - 11, barW, 5);
        }
      }

      function drawPlayerStrip(ctx) {
        // Determine highest score & tower height across 4 seats
        let maxScore = -99999;
        let maxBlocks = 10;
        players.forEach(function (p) {
          const st = pStates[p.id];
          const sc = Number(p.score) || 0;
          if (sc > maxScore) maxScore = sc;
          const b = getDisplayedBlocks(p, st);
          if (b > maxBlocks) maxBlocks = b;
        });

        for (let i = 0; i < 4; i++) {
          const cx = CARD_START_X + i * (CARD_W + CARD_GAP);
          const cy = STRIP_Y;
          const p = players[i];

          if (!p) {
            ui.box(ctx, cx, cy, CARD_W, STRIP_H, '#12152A', '#232B52', '#090A14');
            ui.text(ctx, 'BOŞ', cx + CARD_W * 0.5, cy + STRIP_H * 0.5, 10, '#4E5B85', 'center', null);
            continue;
          }

          const st = pStates[p.id];
          const isLeader = players.length > 1 && (Number(p.score) || 0) === maxScore && maxScore > 0;
          const border = p.isLocal ? '#FFE600' : (isLeader ? '#00FF9D' : (p.color || '#38467A'));
          ui.box(ctx, cx, cy, CARD_W, STRIP_H, p.isLocal ? '#22264A' : '#181B36', border, '#090A14');

          // Top row: avatar + short name
          if (ui.avatar) {
            ui.avatar(ctx, p.avatarId, cx + 5, cy + 6, 18);
          } else {
            ctx.fillStyle = p.color || '#00F0FF';
            ctx.fillRect(cx + 5, cy + 6, 18, 18);
          }
          const shortName = String(p.name || 'P' + (i + 1)).slice(0, 6);
          ui.text(ctx, shortName, cx + 26, cy + 15, 9, p.isLocal ? '#FFE600' : '#E8EEFF', 'left', '#090A14');

          // Leader pip
          if (isLeader) {
            ctx.fillStyle = '#FFE600';
            ctx.fillRect(cx + CARD_W - 10, cy + 5, 5, 5);
          }

          // Mini tower shaft on left
          const wellX = cx + 6;
          const wellY = cy + 28;
          const wellW = 20;
          const wellH = 42;
          ctx.fillStyle = '#0B0D1D';
          ctx.fillRect(wellX, wellY, wellW, wellH);
          ctx.fillStyle = '#252E59';
          ctx.fillRect(wellX, wellY + wellH - 2, wellW, 2);

          const dispBlocks = getDisplayedBlocks(p, st);
          const brickCount = Math.min(10, Math.round((dispBlocks / maxBlocks) * 10));
          for (let b = 0; b < brickCount; b++) {
            const by = wellY + wellH - 4 - b * 4;
            ctx.fillStyle = p.color || '#00F0FF';
            ctx.fillRect(wellX + 2, by, wellW - 4, 3);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(wellX + 2, by, wellW - 4, 1);
          }

          // Right stats column
          const rxCenter = cx + 52;
          ui.text(ctx, 'K' + dispBlocks, rxCenter, cy + 37, 10, '#A9B8E0', 'center', '#090A14');
          ui.text(ctx, String(Math.round(Number(p.score) || 0)), rxCenter, cy + 52, 12, isLeader ? '#FFE600' : '#FFFFFF', 'center', '#090A14');

          // Live flash tag when player just locked
          if (st && st.lastResultTimer > 0) {
            const tag = st.lastResult === 'perfect' ? '★ KSR' : st.lastResult === 'good' ? '✓ İYİ' : '✕ KAÇ';
            const tCol = st.lastResult === 'perfect' ? '#FFE600' : st.lastResult === 'good' ? '#00FF9D' : '#FF3366';
            ui.text(ctx, tag, rxCenter, cy + 65, 8, tCol, 'center', '#090A14');
          } else {
            ui.text(ctx, p.isBot ? 'BOT' : (p.isLocal ? 'SEN' : 'OYN'), rxCenter, cy + 65, 8, '#6B7AA8', 'center', null);
          }

          // Bottom accuracy badge (İsabet rozeti)
          const badgeX = cx + 5;
          const badgeY = cy + 75;
          const badgeW = CARD_W - 10;
          const badgeH = 15;
          let badgeText = 'HAZIR';
          let badgeBg = '#121730';
          let badgeFg = '#7E8DB8';

          if (st && st.attempts > 0) {
            const acc = Math.round((st.hits / st.attempts) * 100);
            badgeText = '%' + acc + ' İSABET';
            if (acc >= 80) {
              badgeBg = '#3B350B';
              badgeFg = '#FFE600';
            } else if (acc >= 60) {
              badgeBg = '#0D362B';
              badgeFg = '#00FF9D';
            } else {
              badgeBg = '#3B1222';
              badgeFg = '#FF6B9D';
            }
          } else if (!api.isHost && !p.isLocal && (Number(p.score) || 0) > 0) {
            badgeText = 'AKTİF';
            badgeBg = '#113040';
            badgeFg = '#00F0FF';
          }

          ctx.fillStyle = badgeBg;
          ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
          ctx.fillStyle = badgeFg;
          ctx.fillRect(badgeX, badgeY, badgeW, 1);
          ui.text(ctx, badgeText, cx + CARD_W * 0.5, badgeY + badgeH * 0.5 + 0.5, 8, badgeFg, 'center', null);
        }
      }

      function getDisplayedBlocks(p, st) {
        if (!st) return 0;
        if (!api.isHost && !p.isLocal && st.blocks === 0) {
          return Math.max(0, Math.floor(Math.max(0, Number(p.score) || 0) / 16));
        }
        return st.blocks;
      }

      return {
        start: function () {
          started = true;
        },

        update: function (dt) {
          if (destroyed) return;
          elapsed += dt;

          players.forEach(function (p) {
            const st = pStates[p.id];
            if (!st) return;
            updatePlayerTimers(st, dt);

            if (!started) return;

            if (p.isBot) {
              stepBot(st, dt);
            } else if (p.isLocal) {
              // Local marker always moves smoothly unless locked out
              const spd = levelSpeed(st.blocks);
              st.trail.push({ pos: st.pos, alpha: 1 });
              if (st.trail.length > 4) st.trail.shift();
              for (let i = 0; i < st.trail.length; i++) {
                st.trail[i].alpha -= dt * 6;
              }
              st.trail = st.trail.filter(function (t) { return t.alpha > 0; });

              if (st.lockout <= 0) {
                st.pos += st.dir * spd * dt;
                if (st.pos >= 1) {
                  st.pos = 1 - (st.pos - 1);
                  st.dir = -1;
                } else if (st.pos <= 0) {
                  st.pos = -st.pos;
                  st.dir = 1;
                }
              }
            }
          });
        },

        render: function (ctx) {
          const localSt = getLocalState();
          drawBackground(ctx);
          drawTopHud(ctx, localSt);
          drawChamber(ctx, localSt);
          drawLockButton(ctx, localSt);
          drawPlayerStrip(ctx);
        },

        onPointerDown: function (x, y, playerId) {
          void x;
          void y;
          attemptLocalLock(playerId);
        },

        onKeyDown: function (key) {
          if (key === ' ' || key === 'Enter') {
            attemptLocalLock(api.localPlayerId);
          }
        },

        onRemoteAction: function (playerId, action) {
          if (!api.isHost || !action || action.type !== 'LOCK') return;
          const st = pStates[playerId];
          if (!st || st.player.isBot || st.player.isLocal) return;
          const kind = action.kind === 'perfect' || action.kind === 'good' || action.kind === 'miss'
            ? action.kind
            : 'miss';
          const outcome = computeOutcome(kind, st);
          applyOutcome(st, outcome, false, true);
        },

        destroy: function () {
          destroyed = true;
          started = false;
        }
      };
    }
  });
})();
