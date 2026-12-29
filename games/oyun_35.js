/* Lemon Interactive - Social Box
 * Mini Game 35: Borsa Çöküşü (Strateji - Finans Müzayede & Risk-Ödül)
 * Pure HTML5 Canvas / 32-bit Modern Pixel Art
 */
(function () {
  'use strict';

  var GAME_ID = 'borsa-cokusu';
  var GAME_NUMBER = '35';
  var GAME_TITLE = 'Borsa \u00c7\u00f6k\u00fc\u015f\u00fc';
  var GAME_GENRE = 'Strateji';
  var GAME_CATEGORY = 'Strateji';
  var GAME_DURATION = 45;
  var GAME_ACCENT = '#00FF9D';
  var GAME_RULE = '3 neon hisseyi al-sat! \u00c7\u00f6k\u00fc\u015ften \u00f6nce nakde d\u00f6n\u00fcp serveti katla!';

  var LOGICAL_W = 360;
  var LOGICAL_H = 640;

  var STARTING_CASH = 100;
  var TICK_INTERVAL = 0.25;
  var MAX_HISTORY = 44;
  var MIN_PRICE = 5;
  var MAX_PRICE = 140;

  // Layout bounds strictly inside x:[10..350], y:[8..630]
  var BANNER_RECT = { x: 10, y: 10, w: 340, h: 58 };
  var CHART_RECT = { x: 10, y: 74, w: 340, h: 124 };
  var STOCK_CARD_X = 10;
  var STOCK_CARD_W = 340;
  var STOCK_CARD_H = 76;
  var STOCK_CARD_Y0 = 204;
  var STOCK_CARD_STEP = 82;
  var SELL_ALL_RECT = { x: 10, y: 452, w: 340, h: 52 };

  var PLAYER_CARD_Y = 514;
  var PLAYER_CARD_W = 82;
  var PLAYER_CARD_H = 112;
  var PLAYER_CARD_X0 = 10;
  var PLAYER_CARD_STEP = 86;

  // 32-bit Modern Pixel Art Palette
  var COL_BG = '#0B0C18';
  var COL_PANEL = '#121324';
  var COL_CARD = '#1B1E38';
  var COL_DARK = '#0D0F20';
  var COL_BORDER = '#3E4782';
  var COL_MUTED = '#7E88B8';
  var COL_GOLD = '#FFE600';
  var COL_CYAN = '#00F0FF';
  var COL_PINK = '#FF3366';
  var COL_GREEN = '#00FF9D';
  var COL_PURPLE = '#B366FF';
  var COL_ORANGE = '#FF9933';
  var COL_WHITE = '#F4F6FF';

  var STOCK_DEFS = [
    {
      code: 'LMN',
      name: 'Limon',
      color: COL_GOLD,
      dark: '#574A00',
      startPrice: 16,
      iconRows: [
        '..KKKK..',
        '.KGGYYK.',
        'KYHYYYYK',
        'KYYYYYYK',
        'KYYSSYYK',
        'KYYYYSSK',
        '.KSSSSK.',
        '..KKKK..'
      ],
      iconPal: { K: '#0B0C18', Y: '#FFE600', H: '#FFF9B0', S: '#CC9900', G: '#00FF9D' }
    },
    {
      code: 'PXL',
      name: 'Piksel',
      color: COL_CYAN,
      dark: '#00485A',
      startPrice: 20,
      iconRows: [
        '...KKK..',
        '..KCCK..',
        '.KCHCK..',
        'KCCCCKK.',
        'KKKCCCK.',
        '..KCCK..',
        '.KCSK...',
        '.KKK....'
      ],
      iconPal: { K: '#0B0C18', C: '#00F0FF', H: '#D6FDFF', S: '#0088AA' }
    },
    {
      code: 'NEO',
      name: 'Neon',
      color: COL_PURPLE,
      dark: '#3D1766',
      startPrice: 14,
      iconRows: [
        '...KK...',
        '..KPPK..',
        '.KPHPPK.',
        'KPPPPPPK',
        'KPPSSPPK',
        '.KPSSPK.',
        '..KSSK..',
        '...KK...'
      ],
      iconPal: { K: '#0B0C18', P: '#B366FF', H: '#EBCCFF', S: '#6F24C4' }
    }
  ];

  function getBoxHelper() {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelBox === 'function') {
      return LB.drawPixelBox;
    }
    return function (ctx, x, y, w, h, fill, border, shadow) {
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
    };
  }

  function getTextHelper() {
    var LB = window.LemonBox;
    if (LB && typeof LB.drawPixelText === 'function') {
      return LB.drawPixelText;
    }
    return function (ctx, text, x, y, size, color, align, outlineColor) {
      var px = Math.round(size || 14);
      ctx.save();
      ctx.font = '900 ' + px + 'px monospace';
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      if (outlineColor) {
        ctx.fillStyle = outlineColor;
        ctx.fillText(String(text), Math.round(x) + 1, Math.round(y) + 1);
      }
      ctx.fillStyle = color || COL_WHITE;
      ctx.fillText(String(text), Math.round(x), Math.round(y));
      ctx.restore();
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function getStockCardRect(idx) {
    return {
      x: STOCK_CARD_X,
      y: STOCK_CARD_Y0 + idx * STOCK_CARD_STEP,
      w: STOCK_CARD_W,
      h: STOCK_CARD_H
    };
  }

  function getBuyBtnRect(idx) {
    var cy = STOCK_CARD_Y0 + idx * STOCK_CARD_STEP;
    return { x: 186, y: cy + 11, w: 74, h: 54 };
  }

  function getSellBtnRect(idx) {
    var cy = STOCK_CARD_Y0 + idx * STOCK_CARD_STEP;
    return { x: 266, y: cy + 11, w: 76, h: 54 };
  }

  function getChartTabRect(idx) {
    return { x: 16 + idx * 108, y: 79, w: 104, h: 20 };
  }

  function drawMiniIcon(ctx, rows, pal, x, y, pixelSize) {
    var s = pixelSize || 2;
    var rx = Math.round(x);
    var ry = Math.round(y);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      for (var c = 0; c < row.length; c++) {
        var ch = row.charAt(c);
        if (ch === '.') continue;
        var col = pal[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(rx + c * s, ry + r * s, s, s);
      }
    }
  }

  function drawMiniCrown(ctx, cx, cy) {
    var x0 = Math.round(cx - 5);
    var y0 = Math.round(cy - 3);
    ctx.fillStyle = COL_BG;
    ctx.fillRect(x0 - 1, y0 - 1, 12, 8);
    ctx.fillStyle = COL_GOLD;
    ctx.fillRect(x0, y0, 2, 6);
    ctx.fillRect(x0 + 4, y0, 2, 6);
    ctx.fillRect(x0 + 8, y0, 2, 6);
    ctx.fillRect(x0, y0 + 3, 10, 3);
    ctx.fillStyle = COL_PINK;
    ctx.fillRect(x0 + 4, y0 + 4, 2, 1);
  }

  function createGame(api) {
    var drawPixelBox = getBoxHelper();
    var drawPixelText = getTextHelper();

    var players = api.players || [];
    var localId = api.localPlayerId;
    var isHost = Boolean(api.isHost);
    var rng = typeof api.rng === 'function' ? api.rng : Math.random;

    var started = false;
    var destroyed = false;
    var elapsed = 0;
    var timeLeft = api.duration || GAME_DURATION;
    var tickAccum = 0;
    var tickCount = 0;
    var focusedStock = 0;
    var autoFocusLocked = false;

    var bannerAlertText = '';
    var bannerAlertColor = COL_GREEN;
    var bannerAlertTimer = 0;
    var chartCrashFlash = 0;
    var pressedBtn = null; // { kind:'buy'|'sell'|'sellAll', idx:number, timer:number }
    var lastLocalTradeTick = -10;

    // Build stocks
    var stocks = [];
    // Build portfolios keyed by playerId
    var portfolios = {};
    var botTimers = {};

    function createStock(idx) {
      var def = STOCK_DEFS[idx];
      var base = def.startPrice;
      var startPhase = idx === 1 ? 'ACCUMULATE' : 'BULL';
      var startDur = idx === 0 ? 4.2 + rng() * 1.4 : (idx === 1 ? 2.0 + rng() * 1.0 : 5.6 + rng() * 1.8);

      var st = {
        idx: idx,
        code: def.code,
        name: def.name,
        color: def.color,
        dark: def.dark,
        price: base,
        displayPrice: base,
        prevPrice: base,
        cycleLow: base,
        cyclePeak: base,
        phase: startPhase,
        phaseTimer: startDur,
        phaseDuration: startDur,
        tremorSign: 1,
        tremorIntensity: 0,
        crashFlash: 0,
        lastCrashDropPct: 0,
        lastCrashTime: -99,
        lastChangePct: 0,
        candles: [],
        prices: []
      };

      // Pre-populate 16 calm historical bars so countdown screen looks alive
      var p = base * (0.88 + rng() * 0.12);
      for (var k = 0; k < 16; k++) {
        var o = p;
        var drift = (base - p) * 0.18 + (rng() - 0.45) * 0.9;
        var c = clamp(round1(o + drift), MIN_PRICE, MAX_PRICE);
        var h = round1(Math.max(o, c) + rng() * 0.7);
        var l = clamp(round1(Math.min(o, c) - rng() * 0.7), MIN_PRICE, MAX_PRICE);
        st.candles.push({ o: o, h: h, l: l, c: c, phase: 'ACCUMULATE', crashed: false });
        st.prices.push(c);
        p = c;
      }
      st.price = st.prices[st.prices.length - 1];
      st.displayPrice = st.price;
      st.prevPrice = st.prices[st.prices.length - 2] || st.price;
      st.cycleLow = st.price;
      st.cyclePeak = st.price;
      return st;
    }

    function initState() {
      stocks = [createStock(0), createStock(1), createStock(2)];
      portfolios = {};
      botTimers = {};

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        portfolios[pl.id] = {
          cash: STARTING_CASH,
          shares: [0, 0, 0],
          avgCost: [0, 0, 0],
          netWorth: STARTING_CASH,
          lastSoldTime: [-99, -99, -99],
          lastActionLabel: 'NAK\u0130T',
          lastActionColor: COL_MUTED,
          lastActionTimer: 0,
          crashHitTimer: 0
        };
        if (pl.isBot) {
          var diff = pl.difficulty || 'normal';
          botTimers[pl.id] = diff === 'hard' ? 0.35 + rng() * 0.25 : (diff === 'easy' ? 0.9 + rng() * 0.6 : 0.55 + rng() * 0.4);
        }
        if (isHost && typeof api.setScore === 'function') {
          api.setScore(pl.id, STARTING_CASH);
        }
      }
    }

    function getPortfolioValue(pf) {
      if (!pf) return 0;
      var val = 0;
      for (var i = 0; i < stocks.length; i++) {
        val += pf.shares[i] * stocks[i].price;
      }
      return val;
    }

    function getNetWorth(pf) {
      if (!pf) return STARTING_CASH;
      return pf.cash + getPortfolioValue(pf);
    }

    function syncAllScores() {
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var pf = portfolios[pl.id];
        if (!pf) continue;
        pf.netWorth = getNetWorth(pf);
        var rounded = Math.max(0, Math.round(pf.netWorth));
        if (isHost && typeof api.setScore === 'function') {
          api.setScore(pl.id, rounded);
        }
      }
    }

    function getBuyLotQty(pf, stockIdx) {
      if (!pf || !stocks[stockIdx]) return 0;
      var price = stocks[stockIdx].price;
      if (price <= 0 || pf.cash < price) return 0;
      var halfLot = Math.floor((pf.cash * 0.5) / price);
      var qty = Math.max(1, halfLot);
      var maxAffordable = Math.floor(pf.cash / price);
      if (qty > maxAffordable) qty = maxAffordable;
      return qty;
    }

    function setBannerAlert(text, color, dur) {
      bannerAlertText = text;
      bannerAlertColor = color || COL_GOLD;
      bannerAlertTimer = dur || 2.2;
    }

    // Analyze last 5 price points of a stock: momentum & volatility
    function analyzeStock5(st) {
      var arr = st.prices;
      var n = arr.length;
      if (n < 5) {
        return { mom: 0, vol: 0, runup: 0, pullback: 0, last: st.price };
      }
      var p0 = arr[n - 5];
      var p1 = arr[n - 4];
      var p2 = arr[n - 3];
      var p3 = arr[n - 2];
      var p4 = arr[n - 1];

      var totalRet = (p4 - p0) / Math.max(1, p0);
      var recentRet = (p4 - p2) / Math.max(1, p2);
      var mom = totalRet * 0.55 + recentRet * 0.45;

      var d1 = (p1 - p0) / Math.max(1, p0);
      var d2 = (p2 - p1) / Math.max(1, p1);
      var d3 = (p3 - p2) / Math.max(1, p2);
      var d4 = (p4 - p3) / Math.max(1, p3);

      var meanAbs = (Math.abs(d1) + Math.abs(d2) + Math.abs(d3) + Math.abs(d4)) / 4;
      var reversals = 0;
      if (d1 * d2 < 0) reversals++;
      if (d2 * d3 < 0) reversals++;
      if (d3 * d4 < 0) reversals++;

      // Volatility spikes sharply during TREMOR rapid up/down whipsaws
      var vol = meanAbs + reversals * 0.032;

      var lookStart = Math.max(0, n - 18);
      var minRecent = arr[lookStart];
      for (var k = lookStart + 1; k < n; k++) {
        if (arr[k] < minRecent) minRecent = arr[k];
      }
      var max5 = Math.max(p0, p1, p2, p3, p4);
      var runup = (p4 - minRecent) / Math.max(1, minRecent);
      var pullback = (max5 - p4) / Math.max(1, max5);

      return {
        mom: mom,
        vol: vol,
        runup: runup,
        pullback: pullback,
        last: p4
      };
    }

    function executeBuy(playerId, stockIdx) {
      if (!started || stockIdx < 0 || stockIdx >= stocks.length) return false;
      var pf = portfolios[playerId];
      var st = stocks[stockIdx];
      if (!pf || !st) return false;

      var qty = getBuyLotQty(pf, stockIdx);
      if (qty <= 0) {
        if (playerId === localId && api.sfx && api.sfx.bad) {
          api.sfx.bad();
        }
        return false;
      }

      var cost = qty * st.price;
      if (cost > pf.cash + 0.001) return false;

      var prevShares = pf.shares[stockIdx];
      var prevCostTotal = prevShares * pf.avgCost[stockIdx];
      pf.cash = Math.max(0, pf.cash - cost);
      pf.shares[stockIdx] = prevShares + qty;
      pf.avgCost[stockIdx] = (prevCostTotal + cost) / pf.shares[stockIdx];
      pf.lastActionLabel = 'AL ' + st.code;
      pf.lastActionColor = COL_GREEN;
      pf.lastActionTimer = 1.25;

      syncAllScores();

      if (playerId === localId) {
        focusedStock = stockIdx;
        autoFocusLocked = true;
        lastLocalTradeTick = tickCount;
        var bRect = getBuyBtnRect(stockIdx);
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        if (api.burst) api.burst(bRect.x + bRect.w / 2, bRect.y + bRect.h / 2, st.color, 8);
        if (api.popup) api.popup(bRect.x + bRect.w / 2, bRect.y, '+' + qty + ' ' + st.code, st.color);
      }

      return true;
    }

    function executeSell(playerId, stockIdx, silentIfEmpty) {
      if (!started || stockIdx < 0 || stockIdx >= stocks.length) return false;
      var pf = portfolios[playerId];
      var st = stocks[stockIdx];
      if (!pf || !st) return false;

      var qty = pf.shares[stockIdx];
      if (qty <= 0) {
        if (!silentIfEmpty && playerId === localId && api.sfx && api.sfx.tap) {
          api.sfx.tap();
        }
        return false;
      }

      var proceeds = qty * st.price;
      var costBasis = qty * pf.avgCost[stockIdx];
      var profit = proceeds - costBasis;

      pf.cash += proceeds;
      pf.shares[stockIdx] = 0;
      pf.avgCost[stockIdx] = 0;
      pf.lastSoldTime[stockIdx] = elapsed;
      pf.lastActionLabel = profit >= 0 ? 'KAR!' : 'SAT ' + st.code;
      pf.lastActionColor = profit >= 0 ? COL_GOLD : COL_ORANGE;
      pf.lastActionTimer = 1.35;

      syncAllScores();

      if (playerId === localId) {
        var sRect = getSellBtnRect(stockIdx);
        var pRounded = Math.round(profit);
        var sign = pRounded >= 0 ? '+' : '';
        if (profit >= 2) {
          if (api.sfx && api.sfx.good) api.sfx.good();
          if (api.burst) api.burst(sRect.x + sRect.w / 2, sRect.y + sRect.h / 2, COL_GREEN, 12);
          if (api.popup) api.popup(sRect.x + sRect.w / 2, sRect.y, sign + '$' + pRounded, COL_GREEN);
        } else if (profit <= -2) {
          if (api.sfx && api.sfx.tap) api.sfx.tap();
          if (api.burst) api.burst(sRect.x + sRect.w / 2, sRect.y + sRect.h / 2, COL_ORANGE, 7);
          if (api.popup) api.popup(sRect.x + sRect.w / 2, sRect.y, sign + '$' + pRounded, COL_PINK);
        } else {
          if (api.sfx && api.sfx.tap) api.sfx.tap();
          if (api.popup) api.popup(sRect.x + sRect.w / 2, sRect.y, '+$' + Math.round(proceeds), COL_WHITE);
        }
      }

      return true;
    }

    function executeSellAll(playerId) {
      if (!started) return false;
      var pf = portfolios[playerId];
      if (!pf) return false;

      var totalProceeds = 0;
      var totalCost = 0;
      var soldAny = false;

      for (var i = 0; i < stocks.length; i++) {
        var qty = pf.shares[i];
        if (qty > 0) {
          totalProceeds += qty * stocks[i].price;
          totalCost += qty * pf.avgCost[i];
          pf.shares[i] = 0;
          pf.avgCost[i] = 0;
          pf.lastSoldTime[i] = elapsed;
          soldAny = true;
        }
      }

      if (!soldAny) {
        if (playerId === localId && api.sfx && api.sfx.tap) {
          api.sfx.tap();
        }
        return false;
      }

      pf.cash += totalProceeds;
      var profit = totalProceeds - totalCost;
      pf.lastActionLabel = 'NAKDE D\u00d6N';
      pf.lastActionColor = profit >= 0 ? COL_GOLD : COL_ORANGE;
      pf.lastActionTimer = 1.4;

      syncAllScores();

      if (playerId === localId) {
        var pRounded = Math.round(profit);
        var cx = SELL_ALL_RECT.x + SELL_ALL_RECT.w / 2;
        var cy = SELL_ALL_RECT.y + 10;
        if (profit >= 2) {
          if (api.sfx && api.sfx.combo) api.sfx.combo(3);
          if (api.burst) api.burst(cx, cy, COL_GOLD, 16);
          if (api.popup) api.popup(cx, cy - 4, 'NAK\u0130T +$' + pRounded + '!', COL_GOLD);
        } else {
          if (api.sfx && api.sfx.tap) api.sfx.tap();
          if (api.burst) api.burst(cx, cy, COL_CYAN, 10);
          if (api.popup) api.popup(cx, cy - 4, 'NAK\u0130T $' + Math.round(pf.cash), COL_CYAN);
        }
      }

      return true;
    }

    function triggerCrash(st) {
      var dropFrac = 0.55 + rng() * 0.15; // 55% to 70% crash
      var oldPrice = st.price;
      var newPrice = Math.max(MIN_PRICE, round1(oldPrice * (1 - dropFrac)));
      var actualDropPct = Math.round(((oldPrice - newPrice) / Math.max(1, oldPrice)) * 100);

      st.prevPrice = oldPrice;
      st.price = newPrice;
      st.phase = 'COOLDOWN';
      st.phaseDuration = 1.25;
      st.phaseTimer = 1.25;
      st.tremorIntensity = 0;
      st.crashFlash = 1.0;
      st.lastCrashDropPct = actualDropPct;
      st.lastCrashTime = elapsed;
      st.lastChangePct = -actualDropPct;
      st.cycleLow = newPrice;
      st.cyclePeak = newPrice;

      st.candles.push({
        o: oldPrice,
        h: round1(oldPrice * 1.03),
        l: newPrice,
        c: newPrice,
        phase: 'CRASH',
        crashed: true
      });
      st.prices.push(newPrice);
      if (st.candles.length > MAX_HISTORY) st.candles.shift();
      if (st.prices.length > MAX_HISTORY) st.prices.shift();

      chartCrashFlash = 1.0;
      if (!autoFocusLocked) focusedStock = st.idx;
      setBannerAlert('\u25bc ' + st.code + ' -' + actualDropPct + '% \u00c7\u00d6KT\u00dc!', COL_PINK, 2.5);

      var cardRect = getStockCardRect(st.idx);
      var localHeld = false;
      var localEscaped = false;
      var localLoss = 0;

      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        var pf = portfolios[pl.id];
        if (!pf) continue;
        var heldQty = pf.shares[st.idx];
        if (heldQty > 0) {
          var loss = Math.round(heldQty * (oldPrice - newPrice));
          pf.crashHitTimer = 1.3;
          pf.lastActionLabel = '\u00c7\u00d6KT\u00dc!';
          pf.lastActionColor = COL_PINK;
          pf.lastActionTimer = 1.5;
          if (pl.id === localId) {
            localHeld = true;
            localLoss = loss;
          }
        } else if (elapsed - pf.lastSoldTime[st.idx] <= 3.6) {
          if (pl.id === localId) {
            localEscaped = true;
          }
        }
      }

      syncAllScores();

      if (api.burst) api.burst(cardRect.x + 120, cardRect.y + 38, COL_PINK, 18);
      if (localHeld) {
        if (api.shake) api.shake(10);
        if (api.sfx && api.sfx.bad) api.sfx.bad();
        if (api.popup) api.popup(180, cardRect.y + 12, '\u00c7\u00d6K\u00dc\u015e -$' + localLoss + '!', COL_PINK);
      } else if (localEscaped) {
        if (api.shake) api.shake(4);
        if (api.sfx && api.sfx.good) api.sfx.good();
        if (api.popup) api.popup(180, cardRect.y + 12, 'KURTULDUN! -' + actualDropPct + '%', COL_GREEN);
      } else {
        if (api.shake) api.shake(4);
        if (api.sfx && api.sfx.tick) api.sfx.tick();
        if (api.popup) api.popup(180, cardRect.y + 12, st.code + ' -' + actualDropPct + '%!', COL_PINK);
      }
    }

    function stepSingleStock(st) {
      st.phaseTimer -= TICK_INTERVAL;

      if (st.phase === 'TREMOR' && st.phaseTimer <= 0) {
        triggerCrash(st);
        return;
      }

      if (st.phaseTimer <= 0) {
        if (st.phase === 'COOLDOWN') {
          st.phase = 'ACCUMULATE';
          st.phaseDuration = 1.4 + rng() * 1.3;
          st.phaseTimer = st.phaseDuration;
        } else if (st.phase === 'ACCUMULATE') {
          st.phase = 'BULL';
          st.phaseDuration = 3.8 + rng() * 2.6;
          st.phaseTimer = st.phaseDuration;
          st.cycleLow = st.price;
        } else if (st.phase === 'BULL') {
          st.phase = 'BUBBLE';
          st.phaseDuration = 2.0 + rng() * 1.5;
          st.phaseTimer = st.phaseDuration;
        } else if (st.phase === 'BUBBLE') {
          st.phase = 'TREMOR';
          st.phaseDuration = 1.35 + rng() * 1.0;
          st.phaseTimer = st.phaseDuration;
          st.tremorSign = rng() < 0.5 ? 1 : -1;
          // Warn local player gently if holding this stock
          var localPf = portfolios[localId];
          if (localPf && localPf.shares[st.idx] > 0) {
            if (api.sfx && api.sfx.tick) api.sfx.tick();
            setBannerAlert('\u26a0 ' + st.code + ' T\u0130TR\u0130YOR! SAT!', COL_PINK, 1.6);
          }
        }
      }

      var openP = st.price;
      var pctDelta = 0;
      var wickSpread = 0.02;

      if (st.phase === 'COOLDOWN') {
        pctDelta = (rng() - 0.45) * 0.028;
        wickSpread = 0.022;
        st.tremorIntensity = 0;
      } else if (st.phase === 'ACCUMULATE') {
        pctDelta = 0.005 + (rng() - 0.38) * 0.026;
        wickSpread = 0.02;
        st.tremorIntensity = 0;
      } else if (st.phase === 'BULL') {
        // Steady healthy rise with realistic small pullbacks (~+1.0% avg/tick)
        var pull = rng() < 0.27 ? -(0.008 + rng() * 0.014) : (0.01 + rng() * 0.016);
        pctDelta = pull;
        wickSpread = 0.024;
        st.tremorIntensity = 0;
      } else if (st.phase === 'BUBBLE') {
        // Parabolic hype (~+2.1% avg/tick)
        var hype = rng() < 0.24 ? -(0.01 + rng() * 0.018) : (0.02 + rng() * 0.022);
        pctDelta = hype;
        wickSpread = 0.036;
        st.tremorIntensity = 0.25;
      } else if (st.phase === 'TREMOR') {
        // Sharp alternating red volatility whipsaw around the peak!
        st.tremorSign = -st.tremorSign;
        var amp = 0.072 + rng() * 0.062;
        pctDelta = st.tremorSign * amp + (rng() - 0.56) * 0.024;
        wickSpread = 0.08;
        st.tremorIntensity = 1.0;
      }

      // Soft cap near MAX_PRICE so lines stay clean
      if (openP > MAX_PRICE * 0.86 && pctDelta > 0) {
        pctDelta *= 0.35;
      }

      var closeP = clamp(round1(openP * (1 + pctDelta)), MIN_PRICE, MAX_PRICE);
      var hiP = clamp(round1(Math.max(openP, closeP) * (1 + rng() * wickSpread)), MIN_PRICE, MAX_PRICE);
      var loP = clamp(round1(Math.min(openP, closeP) * (1 - rng() * wickSpread)), MIN_PRICE, MAX_PRICE);

      st.prevPrice = openP;
      st.price = closeP;
      if (closeP > st.cyclePeak) st.cyclePeak = closeP;
      if (closeP < st.cycleLow) st.cycleLow = closeP;
      st.lastChangePct = Math.round(((closeP - openP) / Math.max(1, openP)) * 100);

      st.candles.push({
        o: openP,
        h: hiP,
        l: loP,
        c: closeP,
        phase: st.phase,
        crashed: false
      });
      st.prices.push(closeP);
      if (st.candles.length > MAX_HISTORY) st.candles.shift();
      if (st.prices.length > MAX_HISTORY) st.prices.shift();
    }

    function updateBots(dt) {
      for (var i = 0; i < players.length; i++) {
        var pl = players[i];
        if (!pl.isBot) continue;
        var pf = portfolios[pl.id];
        if (!pf) continue;

        botTimers[pl.id] = (botTimers[pl.id] || 0.4) - dt;
        if (botTimers[pl.id] > 0) continue;

        var diff = pl.difficulty || 'normal';
        if (diff === 'hard') {
          botTimers[pl.id] = 0.32 + rng() * 0.18;
        } else if (diff === 'easy') {
          botTimers[pl.id] = 0.85 + rng() * 0.5;
        } else {
          botTimers[pl.id] = 0.52 + rng() * 0.32;
        }

        // Compute 5-point momentum & volatility signals for all 3 stocks
        var metrics = [
          analyzeStock5(stocks[0]),
          analyzeStock5(stocks[1]),
          analyzeStock5(stocks[2])
        ];

        // 1. Evaluate SELL decisions for held positions first (protect capital before crash!)
        var acted = false;
        for (var s = 0; s < stocks.length; s++) {
          var qty = pf.shares[s];
          if (qty <= 0) continue;
          var m = metrics[s];
          var gain = pf.avgCost[s] > 0 ? (stocks[s].price - pf.avgCost[s]) / pf.avgCost[s] : 0;
          var shouldSell = false;

          if (diff === 'hard') {
            // Hard bot reads 5-point volatility spike & peak exhaustion very accurately
            if (m.vol >= 0.095) shouldSell = true;
            else if (m.vol >= 0.072 && m.runup >= 0.52) shouldSell = true;
            else if (m.mom < -0.035) shouldSell = true;
            else if (gain >= 0.72 && m.vol >= 0.06) shouldSell = true;
            else if (timeLeft < 2.2 && gain > 0.12 && m.vol >= 0.068) shouldSell = true;
          } else if (diff === 'normal') {
            // Normal bot reacts to larger volatility spikes or trend drops
            if (m.vol >= 0.135) shouldSell = true;
            else if (m.vol >= 0.108 && m.runup >= 0.75) shouldSell = true;
            else if (m.mom < -0.068) shouldSell = true;
            else if (gain >= 0.95 && m.vol >= 0.09) shouldSell = true;
          } else {
            // Easy bot sells late — misses early tremor signals and often reacts after crash
            if (m.vol >= 0.195 && rng() < 0.55) shouldSell = true;
            else if (m.mom < -0.14) shouldSell = true;
            else if (gain >= 1.4 && rng() < 0.45) shouldSell = true;
          }

          if (shouldSell) {
            executeSell(pl.id, s, true);
            acted = true;
            break;
          }
        }

        if (acted) continue;

        // 2. Evaluate BUY decisions based on 5-point upward momentum & safe volatility
        var bestIdx = -1;
        var bestScore = -999;

        for (var b = 0; b < stocks.length; b++) {
          if (pf.cash < stocks[b].price) continue;
          var mb = metrics[b];
          var eligible = false;
          var score = 0;

          if (diff === 'hard') {
            // Early entry on rising momentum while volatility is calm
            if (mb.mom >= 0.025 && mb.vol < 0.075 && mb.runup < 0.62) {
              eligible = true;
              score = mb.mom * 2.2 - mb.vol * 1.6 - mb.runup * 0.4;
            }
          } else if (diff === 'normal') {
            if (mb.mom >= 0.042 && mb.vol < 0.108 && mb.runup < 0.85) {
              eligible = true;
              score = mb.mom * 1.8 - mb.vol * 0.9;
            }
          } else {
            // Easy bot chases hot bubbles late!
            if (mb.mom >= 0.065 && mb.vol < 0.165) {
              eligible = true;
              score = mb.mom * 1.4 + rng() * 0.05;
            }
          }

          if (eligible && score > bestScore) {
            bestScore = score;
            bestIdx = b;
          }
        }

        if (bestIdx >= 0) {
          // Avoid over-concentrating too thinly on tiny cash
          var minReserve = diff === 'hard' ? 0.08 : (diff === 'normal' ? 0.12 : 0.05);
          if (pf.cash >= pf.netWorth * minReserve || pf.cash >= stocks[bestIdx].price * 1.5) {
            executeBuy(pl.id, bestIdx);
          }
        }
      }
    }

    function broadcastSnapshot() {
      if (!isHost || typeof api.broadcastPublic !== 'function') return;
      var stockSnap = [];
      for (var i = 0; i < stocks.length; i++) {
        var st = stocks[i];
        var lastCandle = st.candles.length ? st.candles[st.candles.length - 1] : null;
        stockSnap.push({
          p: st.price,
          ph: st.phase,
          ti: st.tremorIntensity,
          cf: st.crashFlash > 0.5 ? 1 : 0,
          cd: st.lastCrashDropPct,
          ch: st.lastChangePct,
          lc: lastCandle ? [lastCandle.o, lastCandle.h, lastCandle.l, lastCandle.c, lastCandle.crashed ? 1 : 0] : null
        });
      }
      var pfSnap = {};
      for (var j = 0; j < players.length; j++) {
        var pid = players[j].id;
        var pf = portfolios[pid];
        if (!pf) continue;
        pfSnap[pid] = {
          c: round1(pf.cash),
          s: [pf.shares[0], pf.shares[1], pf.shares[2]],
          a: [round1(pf.avgCost[0]), round1(pf.avgCost[1]), round1(pf.avgCost[2])],
          nw: Math.round(pf.netWorth),
          lbl: pf.lastActionLabel,
          hit: pf.crashHitTimer > 0.5 ? 1 : 0
        };
      }
      api.broadcastPublic({
        tk: tickCount,
        el: round1(elapsed),
        st: stockSnap,
        pf: pfSnap,
        al: bannerAlertTimer > 0 ? bannerAlertText : ''
      });
    }

    function applyPublicSnapshot(payload) {
      if (!payload || isHost) return;
      var newTick = payload.tk !== tickCount;
      tickCount = payload.tk || tickCount;
      if (typeof payload.el === 'number') elapsed = payload.el;

      if (payload.al) {
        bannerAlertText = payload.al;
        bannerAlertColor = payload.al.indexOf('\u00c7\u00d6K') >= 0 || payload.al.indexOf('\u26a0') >= 0 ? COL_PINK : COL_GOLD;
        bannerAlertTimer = 1.6;
      }

      if (Array.isArray(payload.st)) {
        for (var i = 0; i < stocks.length && i < payload.st.length; i++) {
          var sData = payload.st[i];
          var st = stocks[i];
          st.prevPrice = st.price;
          st.price = sData.p;
          st.phase = sData.ph;
          st.tremorIntensity = sData.ti || 0;
          st.lastChangePct = sData.ch || 0;
          if (sData.cf) {
            st.crashFlash = 1.0;
            st.lastCrashDropPct = sData.cd || 60;
            chartCrashFlash = 1.0;
            if (api.shake) api.shake(5);
          }
          if (newTick && sData.lc) {
            st.candles.push({
              o: sData.lc[0],
              h: sData.lc[1],
              l: sData.lc[2],
              c: sData.lc[3],
              phase: st.phase,
              crashed: Boolean(sData.lc[4])
            });
            st.prices.push(sData.lc[3]);
            if (st.candles.length > MAX_HISTORY) st.candles.shift();
            if (st.prices.length > MAX_HISTORY) st.prices.shift();
          }
        }
      }

      if (payload.pf) {
        for (var j = 0; j < players.length; j++) {
          var pid = players[j].id;
          var pData = payload.pf[pid];
          var pf = portfolios[pid];
          if (!pData || !pf) continue;
          pf.cash = pData.c;
          pf.shares = [pData.s[0] || 0, pData.s[1] || 0, pData.s[2] || 0];
          pf.avgCost = [pData.a[0] || 0, pData.a[1] || 0, pData.a[2] || 0];
          pf.netWorth = pData.nw;
          if (pData.lbl) pf.lastActionLabel = pData.lbl;
          if (pData.hit) pf.crashHitTimer = 1.1;
        }
      }
    }

    function handleTradeInput(actionObj) {
      if (!started || timeLeft <= 0) return;
      if (isHost) {
        if (actionObj.type === 'buy') {
          if (executeBuy(localId, actionObj.stock)) broadcastSnapshot();
        } else if (actionObj.type === 'sell') {
          if (executeSell(localId, actionObj.stock, false)) broadcastSnapshot();
        } else if (actionObj.type === 'sellAll') {
          if (executeSellAll(localId)) broadcastSnapshot();
        }
      } else {
        if (api.sfx && api.sfx.tap) api.sfx.tap();
        if (typeof api.sendAction === 'function') {
          api.sendAction(actionObj);
        }
      }
    }

    // ==================== RENDERING ====================

    function renderBackground(ctx) {
      ctx.fillStyle = COL_BG;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Subtle 32-bit pixel grid pattern inside safe bounds
      ctx.fillStyle = '#13162B';
      for (var gx = 16; gx <= 344; gx += 16) {
        for (var gy = 16; gy <= 624; gy += 16) {
          ctx.fillRect(gx, gy, 2, 2);
        }
      }
    }

    function renderTopBanner(ctx) {
      var localPf = portfolios[localId];
      var cash = localPf ? localPf.cash : STARTING_CASH;
      var portVal = localPf ? getPortfolioValue(localPf) : 0;
      var wealth = Math.round(cash + portVal);
      var pnlPct = Math.round(((wealth - STARTING_CASH) / STARTING_CASH) * 100);

      var anyTremorIdx = -1;
      for (var i = 0; i < stocks.length; i++) {
        if (stocks[i].phase === 'TREMOR') {
          anyTremorIdx = i;
          break;
        }
      }

      var pulse = Math.sin(elapsed * 14) > 0;
      var bannerBorder = COL_BORDER;
      if (bannerAlertTimer > 0 && bannerAlertColor === COL_PINK) {
        bannerBorder = pulse ? COL_PINK : COL_ORANGE;
      } else if (anyTremorIdx >= 0) {
        bannerBorder = pulse ? COL_PINK : COL_BORDER;
      }

      drawPixelBox(ctx, BANNER_RECT.x, BANNER_RECT.y, BANNER_RECT.w, BANNER_RECT.h, COL_PANEL, bannerBorder, '#060710');

      // Left side: status + cash/portfolio split
      var statusText = 'CANLI BORSA';
      var statusColor = COL_GREEN;
      if (!started) {
        statusText = 'P\u0130YASA A\u00c7ILIYOR';
        statusColor = COL_GOLD;
      } else if (bannerAlertTimer > 0 && bannerAlertText) {
        statusText = bannerAlertText;
        statusColor = bannerAlertColor;
      } else if (anyTremorIdx >= 0) {
        statusText = '\u26a0 ' + stocks[anyTremorIdx].code + ' R\u0130SKL\u0130!';
        statusColor = pulse ? COL_PINK : COL_GOLD;
      } else if (timeLeft <= 8) {
        statusText = 'SON SAN\u0130YELER!';
        statusColor = pulse ? COL_GOLD : COL_ORANGE;
      }

      // Live blinking LED dot
      var ledCol = statusColor;
      ctx.fillStyle = ledCol;
      if (pulse || !started) {
        ctx.fillRect(19, 23, 6, 6);
      } else {
        ctx.fillStyle = '#2A3054';
        ctx.fillRect(19, 23, 6, 6);
      }

      drawPixelText(ctx, statusText, 30, 26, 11, statusColor, 'left', COL_BG);
      drawPixelText(
        ctx,
        'NAK:$' + Math.round(cash) + '  H\u0130S:$' + Math.round(portVal),
        20,
        49,
        11,
        COL_WHITE,
        'left',
        COL_BG
      );

      // Right side: Net Worth highlight box
      var wBoxX = 192;
      var wBoxY = 16;
      var wBoxW = 150;
      var wBoxH = 46;
      var wealthCol = wealth > STARTING_CASH ? COL_GREEN : (wealth < STARTING_CASH ? COL_PINK : COL_GOLD);
      drawPixelBox(ctx, wBoxX, wBoxY, wBoxW, wBoxH, COL_DARK, wealthCol);

      drawPixelText(ctx, 'SERVET', wBoxX + 8, 29, 9, COL_MUTED, 'left');
      var pctStr = (pnlPct >= 0 ? '+' : '') + pnlPct + '%';
      drawPixelText(ctx, pctStr, wBoxX + wBoxW - 8, 29, 10, wealthCol, 'right');
      drawPixelText(ctx, '$' + wealth, wBoxX + wBoxW / 2, 48, 17, wealthCol, 'center', COL_BG);
    }

    function renderLiveChart(ctx) {
      var pulse = Math.sin(elapsed * 16) > 0;
      var borderCol = chartCrashFlash > 0.15 ? COL_PINK : COL_BORDER;
      drawPixelBox(ctx, CHART_RECT.x, CHART_RECT.y, CHART_RECT.w, CHART_RECT.h, COL_DARK, borderCol, '#060710');

      // Subtle red crash wash inside chart
      if (chartCrashFlash > 0.02) {
        ctx.save();
        ctx.globalAlpha = chartCrashFlash * 0.25;
        ctx.fillStyle = COL_PINK;
        ctx.fillRect(CHART_RECT.x + 3, CHART_RECT.y + 3, CHART_RECT.w - 6, CHART_RECT.h - 6);
        ctx.restore();
      }

      // Top 3 mini-tabs (clickable to switch candlestick focus)
      for (var t = 0; t < stocks.length; t++) {
        var stTab = stocks[t];
        var tr = getChartTabRect(t);
        var isFoc = t === focusedStock;
        var tabFill = isFoc ? '#1E2346' : '#121428';
        var tabBorder = stTab.phase === 'TREMOR' && pulse ? COL_PINK : (isFoc ? stTab.color : '#2B325C');
        ctx.fillStyle = tabBorder;
        ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
        ctx.fillStyle = tabFill;
        ctx.fillRect(tr.x + 2, tr.y + 2, tr.w - 4, tr.h - 4);

        // Color dot
        ctx.fillStyle = stTab.color;
        ctx.fillRect(tr.x + 6, tr.y + 7, 6, 6);

        var tabArrow = stTab.phase === 'TREMOR' ? '!' : (stTab.lastChangePct >= 0 ? '\u25b2' : '\u25bc');
        var arrowCol = stTab.phase === 'TREMOR' ? COL_PINK : (stTab.lastChangePct >= 0 ? COL_GREEN : COL_PINK);
        drawPixelText(ctx, stTab.code + ' $' + Math.round(stTab.price), tr.x + 16, tr.y + 10, 10, isFoc ? COL_WHITE : '#B5BEE8', 'left');
        drawPixelText(ctx, tabArrow, tr.x + tr.w - 8, tr.y + 10, 10, arrowCol, 'right');
      }

      // Plot area inside chart
      var plotX = 18;
      var plotY = 104;
      var plotW = 286;
      var plotH = 68;

      // Find global min/max across all visible stock prices
      var minP = 999;
      var maxP = 0;
      for (var s = 0; s < stocks.length; s++) {
        var cands = stocks[s].candles;
        for (var k = 0; k < cands.length; k++) {
          if (cands[k].l < minP) minP = cands[k].l;
          if (cands[k].h > maxP) maxP = cands[k].h;
        }
      }
      if (minP >= maxP) {
        minP = 5;
        maxP = 40;
      }
      var pad = Math.max(3, (maxP - minP) * 0.14);
      var yMin = Math.max(0, Math.floor(minP - pad));
      var yMax = Math.ceil(maxP + pad);
      var ySpan = Math.max(10, yMax - yMin);

      function priceToY(p) {
        var norm = clamp((p - yMin) / ySpan, 0, 1);
        return Math.round(plotY + plotH - norm * plotH);
      }

      // Horizontal pixel grid & right-axis price markers
      for (var g = 0; g <= 2; g++) {
        var gy = Math.round(plotY + (plotH * g) / 2);
        ctx.fillStyle = '#1C2142';
        for (var dx = plotX; dx < plotX + plotW; dx += 6) {
          ctx.fillRect(dx, gy, 3, 1);
        }
        var labelP = Math.round(yMax - (ySpan * g) / 2);
        drawPixelText(ctx, '$' + labelP, 342, gy, 9, COL_MUTED, 'right');
      }

      // Draw pixel candlesticks for the focused stock
      var focSt = stocks[focusedStock] || stocks[0];
      var focCands = focSt.candles;
      var stepX = plotW / Math.max(1, MAX_HISTORY - 1);
      var startIdx = MAX_HISTORY - focCands.length;

      for (var ci = 0; ci < focCands.length; ci++) {
        var cd = focCands[ci];
        var cx = Math.round(plotX + (startIdx + ci) * stepX);
        var yo = priceToY(cd.o);
        var yc = priceToY(cd.c);
        var yh = priceToY(cd.h);
        var yl = priceToY(cd.l);
        var isUp = cd.c >= cd.o;
        var bodyCol = cd.crashed ? COL_PINK : (cd.phase === 'TREMOR' ? COL_ORANGE : (isUp ? COL_GREEN : COL_PINK));

        // Wick
        ctx.fillStyle = bodyCol;
        ctx.fillRect(cx, yh, 1, Math.max(1, yl - yh));
        // Candle body
        var bodyTop = Math.min(yo, yc);
        var bodyH = Math.max(2, Math.abs(yc - yo));
        ctx.globalAlpha = 0.55;
        ctx.fillRect(cx - 2, bodyTop, 5, bodyH);
        ctx.globalAlpha = 1;
      }

      // Draw local player's average entry dashed line for focused stock if owned
      var localPf = portfolios[localId];
      if (localPf && localPf.shares[focusedStock] > 0 && localPf.avgCost[focusedStock] > 0) {
        var avgY = priceToY(localPf.avgCost[focusedStock]);
        ctx.fillStyle = focSt.color;
        ctx.globalAlpha = 0.65;
        for (var ax = plotX; ax < plotX + plotW; ax += 8) {
          ctx.fillRect(ax, avgY, 4, 1);
        }
        ctx.globalAlpha = 1;
      }

      // Draw neon price lines for all 3 stocks
      var endTags = [];
      for (var si = 0; si < stocks.length; si++) {
        var st = stocks[si];
        var pts = st.prices;
        if (pts.length < 2) continue;
        var stStart = MAX_HISTORY - pts.length;
        var isTremor = st.phase === 'TREMOR';
        var jitterY = isTremor ? (Math.sin(elapsed * 45 + si * 2) * 2.2) : 0;

        ctx.save();
        ctx.strokeStyle = isTremor && pulse ? COL_PINK : st.color;
        ctx.lineWidth = si === focusedStock ? 2.5 : 1.7;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        for (var pi = 0; pi < pts.length; pi++) {
          var px = plotX + (stStart + pi) * stepX;
          var py = priceToY(pts[pi]) + (pi >= pts.length - 3 ? jitterY : 0);
          if (pi === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();

        // Live endpoint square & warning halo
        var lastX = Math.round(plotX + (stStart + pts.length - 1) * stepX);
        var lastY = Math.round(priceToY(pts[pts.length - 1]) + jitterY);

        if (isTremor) {
          ctx.fillStyle = pulse ? COL_PINK : COL_GOLD;
          ctx.fillRect(lastX - 5, lastY - 5, 10, 10);
        }
        ctx.fillStyle = COL_BG;
        ctx.fillRect(lastX - 3, lastY - 3, 6, 6);
        ctx.fillStyle = st.color;
        ctx.fillRect(lastX - 2, lastY - 2, 4, 4);

        endTags.push({ idx: si, y: lastY, color: isTremor && pulse ? COL_PINK : st.color, code: st.code });
      }

      // Prevent right-side live ticker tags from overlapping
      endTags.sort(function (a, b) { return a.y - b.y; });
      for (var et = 1; et < endTags.length; et++) {
        if (endTags[et].y - endTags[et - 1].y < 12) {
          endTags[et].y = endTags[et - 1].y + 12;
        }
      }
      for (var et2 = 0; et2 < endTags.length; et2++) {
        var tg = endTags[et2];
        var ty = clamp(tg.y, plotY + 6, plotY + plotH - 4);
        drawPixelText(ctx, tg.code, plotX + plotW + 4, ty, 8, tg.color, 'left', COL_BG);
      }

      // Bottom legend bar inside chart (y: 185, 13px above bottom 198)
      drawPixelText(ctx, 'MUM: ' + focSt.code, 20, 185, 9, focSt.color, 'left');
      drawPixelText(ctx, 'KIRMIZI T\u0130TREME = \u00c7\u00d6K\u00dc\u015e S\u0130NYAL\u0130!', 342, 185, 9, COL_MUTED, 'right');
    }

    function renderStockCards(ctx) {
      var localPf = portfolios[localId];
      var pulse = Math.sin(elapsed * 18) > 0;

      for (var i = 0; i < stocks.length; i++) {
        var st = stocks[i];
        var def = STOCK_DEFS[i];
        var rect = getStockCardRect(i);
        var isTremor = st.phase === 'TREMOR';
        var isCrashed = st.crashFlash > 0.1;

        // Subtle pixel shake on card during pre-crash red tremor or crash impact
        var shakeX = 0;
        if (isTremor) {
          shakeX = Math.round(Math.sin(elapsed * 52 + i * 3) * 2);
        } else if (isCrashed) {
          shakeX = Math.round(Math.sin(elapsed * 65) * 3 * st.crashFlash);
        }
        var drawX = clamp(rect.x + shakeX, 10, 350 - rect.w);

        var cardBorder = i === focusedStock ? st.color : COL_BORDER;
        var cardFill = COL_CARD;
        if (isTremor) {
          cardBorder = pulse ? COL_PINK : COL_ORANGE;
          cardFill = pulse ? '#2B1528' : '#201830';
        } else if (isCrashed) {
          cardBorder = COL_PINK;
          cardFill = '#311324';
        }

        drawPixelBox(ctx, drawX, rect.y, rect.w, rect.h, cardFill, cardBorder, '#060710');

        // Left Zone: Pixel Icon + Ticker + Price + Volatility LED Bar
        drawMiniIcon(ctx, def.iconRows, def.iconPal, drawX + 8, rect.y + 11, 2);
        drawPixelText(ctx, st.code, drawX + 28, rect.y + 19, 14, st.color, 'left', COL_BG);

        // Price & delta %
        var priceText = '$' + Math.round(st.displayPrice);
        drawPixelText(ctx, priceText, drawX + 8, rect.y + 41, 15, COL_WHITE, 'left', COL_BG);

        var chPct = st.lastChangePct;
        var chStr = (chPct >= 0 ? '+' : '') + chPct + '%';
        var chCol = chPct >= 0 ? COL_GREEN : COL_PINK;
        drawPixelText(ctx, chStr, drawX + 57, rect.y + 41, 10, chCol, 'left');

        // 5-LED Volatility / Bubble Risk Bar (y: cardY + 56..63)
        var ledLevel = 1;
        if (st.phase === 'BULL') ledLevel = 2;
        else if (st.phase === 'BUBBLE') ledLevel = 4;
        else if (st.phase === 'TREMOR') ledLevel = 5;
        else if (st.phase === 'COOLDOWN') ledLevel = isCrashed ? 5 : 1;

        for (var l = 0; l < 5; l++) {
          var lx = drawX + 8 + l * 19;
          var ly = rect.y + 56;
          var active = l < ledLevel;
          var ledCol = '#262C4F';
          if (active) {
            if (isTremor || isCrashed) {
              ledCol = pulse ? COL_PINK : COL_ORANGE;
            } else if (l >= 3) {
              ledCol = COL_ORANGE;
            } else if (l >= 2) {
              ledCol = COL_GOLD;
            } else {
              ledCol = COL_GREEN;
            }
          }
          ctx.fillStyle = COL_BG;
          ctx.fillRect(lx - 1, ly - 1, 17, 9);
          ctx.fillStyle = ledCol;
          ctx.fillRect(lx, ly, 15, 7);
        }

        // Subtle divider between info & position
        ctx.fillStyle = '#2B325C';
        ctx.fillRect(drawX + 105, rect.y + 10, 2, rect.h - 20);

        // Middle Zone: Local player position or phase status
        var qty = localPf ? localPf.shares[i] : 0;
        var posMidX = drawX + 141;

        if (qty > 0) {
          var posVal = Math.round(qty * st.price);
          var posPnl = Math.round(qty * (st.price - localPf.avgCost[i]));
          drawPixelText(ctx, qty + ' ADET', posMidX, rect.y + 20, 10, COL_WHITE, 'center');
          drawPixelText(ctx, '$' + posVal, posMidX, rect.y + 39, 14, st.color, 'center', COL_BG);
          if (isTremor) {
            drawPixelText(ctx, pulse ? '\u26a0 SAT!' : 'T\u0130TREME!', posMidX, rect.y + 58, 10, COL_PINK, 'center', COL_BG);
          } else {
            var pnlStr = (posPnl >= 0 ? '+' : '') + '$' + posPnl;
            drawPixelText(ctx, pnlStr, posMidX, rect.y + 58, 10, posPnl >= 0 ? COL_GREEN : COL_PINK, 'center');
          }
        } else {
          drawPixelText(ctx, '0 ADET', posMidX, rect.y + 20, 10, COL_MUTED, 'center');
          var phaseLbl = 'SAK\u0130N';
          var phaseCol = COL_CYAN;
          if (st.phase === 'BULL') {
            phaseLbl = 'Y\u00dcKSEL\u0130\u015e';
            phaseCol = COL_GREEN;
          } else if (st.phase === 'BUBBLE') {
            phaseLbl = 'BALON!';
            phaseCol = COL_GOLD;
          } else if (st.phase === 'TREMOR') {
            phaseLbl = '\u26a0 R\u0130SK!';
            phaseCol = pulse ? COL_PINK : COL_ORANGE;
          } else if (st.phase === 'COOLDOWN') {
            phaseLbl = isCrashed ? '\u00c7\u00d6KT\u00dc!' : 'D\u0130P';
            phaseCol = isCrashed ? COL_PINK : COL_CYAN;
          }
          drawPixelText(ctx, phaseLbl, posMidX, rect.y + 41, 11, phaseCol, 'center', COL_BG);
          drawPixelText(ctx, 'BO\u015e', posMidX, rect.y + 58, 9, '#555E8E', 'center');
        }

        // Right Zone: AL & SAT buttons (>= 44x44px!)
        var buyR = getBuyBtnRect(i);
        var sellR = getSellBtnRect(i);
        var buyQty = getBuyLotQty(localPf, i);
        var canBuy = started && buyQty > 0;
        var canSell = started && qty > 0;

        var buyPressed = pressedBtn && pressedBtn.kind === 'buy' && pressedBtn.idx === i;
        var sellPressed = pressedBtn && pressedBtn.kind === 'sell' && pressedBtn.idx === i;

        // AL Button (74 x 54)
        var by = buyR.y + (buyPressed ? 2 : 0);
        drawPixelBox(
          ctx,
          buyR.x,
          by,
          buyR.w,
          buyR.h,
          canBuy ? '#0F3D2E' : '#15182C',
          canBuy ? COL_GREEN : '#2B3258',
          buyPressed ? null : '#060710'
        );
        drawPixelText(ctx, 'AL', buyR.x + buyR.w / 2, by + 19, 14, canBuy ? COL_GREEN : '#525B87', 'center', COL_BG);
        drawPixelText(
          ctx,
          canBuy ? ('x' + buyQty + ' $' + Math.round(buyQty * st.price)) : 'YOK',
          buyR.x + buyR.w / 2,
          by + 37,
          9,
          canBuy ? COL_WHITE : '#454D75',
          'center'
        );

        // SAT Button (76 x 54)
        var sy = sellR.y + (sellPressed ? 2 : 0);
        var sellFill = canSell ? (isTremor && pulse ? '#6B122C' : '#451426') : '#15182C';
        var sellBorder = canSell ? (isTremor && pulse ? COL_GOLD : COL_PINK) : '#2B3258';
        drawPixelBox(
          ctx,
          sellR.x,
          sy,
          sellR.w,
          sellR.h,
          sellFill,
          sellBorder,
          sellPressed ? null : '#060710'
        );
        drawPixelText(ctx, 'SAT', sellR.x + sellR.w / 2, sy + 19, 14, canSell ? (isTremor && pulse ? COL_GOLD : COL_PINK) : '#525B87', 'center', COL_BG);
        drawPixelText(
          ctx,
          canSell ? ('+$' + Math.round(qty * st.price)) : '---',
          sellR.x + sellR.w / 2,
          sy + 37,
          10,
          canSell ? COL_WHITE : '#454D75',
          'center'
        );
      }
    }

    function renderSellAllBar(ctx) {
      var localPf = portfolios[localId];
      var portVal = localPf ? getPortfolioValue(localPf) : 0;
      var hasHoldings = portVal > 0.01;
      var holdingTremor = false;

      if (localPf) {
        for (var i = 0; i < stocks.length; i++) {
          if (localPf.shares[i] > 0 && stocks[i].phase === 'TREMOR') {
            holdingTremor = true;
            break;
          }
        }
      }

      var pulse = Math.sin(elapsed * 16) > 0;
      var isPressed = pressedBtn && pressedBtn.kind === 'sellAll';
      var py = SELL_ALL_RECT.y + (isPressed ? 2 : 0);

      var fill = '#15182C';
      var border = '#323A66';
      var txtCol = COL_MUTED;
      var label = 'HEPS\u0130N\u0130 SAT  \u2022  T\u00dcM\u00dc NAK\u0130TTE ($' + Math.round(localPf ? localPf.cash : STARTING_CASH) + ')';

      if (hasHoldings && started) {
        if (holdingTremor) {
          fill = pulse ? '#66142A' : '#4A1812';
          border = pulse ? COL_GOLD : COL_PINK;
          txtCol = COL_GOLD;
          label = '\u26a0 HEPS\u0130N\u0130 SAT!  (+$' + Math.round(portVal) + ')';
        } else {
          fill = '#3B2310';
          border = COL_GOLD;
          txtCol = COL_GOLD;
          label = 'HEPS\u0130N\u0130 SAT  \u2022  +$' + Math.round(portVal) + ' NAK\u0130T';
        }
      }

      drawPixelBox(ctx, SELL_ALL_RECT.x, py, SELL_ALL_RECT.w, SELL_ALL_RECT.h, fill, border, isPressed ? null : '#060710');
      drawPixelText(ctx, label, SELL_ALL_RECT.x + SELL_ALL_RECT.w / 2, py + SELL_ALL_RECT.h / 2, 13, txtCol, 'center', COL_BG);
    }

    function renderPlayerScoreboard(ctx) {
      // Compute live rankings
      var ranked = [];
      for (var r = 0; r < players.length; r++) {
        var rp = players[r];
        var rpf = portfolios[rp.id];
        ranked.push({ id: rp.id, nw: rpf ? Math.round(rpf.netWorth) : STARTING_CASH });
      }
      ranked.sort(function (a, b) { return b.nw - a.nw; });
      var rankMap = {};
      for (var rk = 0; rk < ranked.length; rk++) {
        rankMap[ranked[rk].id] = rk + 1;
      }

      for (var i = 0; i < 4; i++) {
        var cx = PLAYER_CARD_X0 + i * PLAYER_CARD_STEP;
        var cy = PLAYER_CARD_Y;
        var pl = players[i];

        if (!pl) {
          drawPixelBox(ctx, cx, cy, PLAYER_CARD_W, PLAYER_CARD_H, '#111322', '#23284A');
          drawPixelText(ctx, 'BO\u015e', cx + PLAYER_CARD_W / 2, cy + PLAYER_CARD_H / 2, 11, '#3D446E', 'center');
          continue;
        }

        var pf = portfolios[pl.id];
        var nw = pf ? Math.round(pf.netWorth) : STARTING_CASH;
        var rank = rankMap[pl.id] || (i + 1);
        var isLocal = pl.id === localId;
        var isHit = pf && pf.crashHitTimer > 0.05;

        var border = isHit ? COL_PINK : (isLocal ? (pl.color || COL_GREEN) : (rank === 1 ? COL_GOLD : COL_BORDER));
        var fill = isHit ? '#361224' : (isLocal ? '#202546' : COL_CARD);

        drawPixelBox(ctx, cx, cy, PLAYER_CARD_W, PLAYER_CARD_H, fill, border, '#060710');

        // Name strictly truncated to 7 chars (y: 529, 15px from top 514)
        var shortName = String(pl.name || ('P' + (i + 1))).slice(0, 7);
        var nameCol = isLocal ? COL_GREEN : (rank === 1 ? COL_GOLD : COL_WHITE);
        drawPixelText(ctx, shortName, cx + PLAYER_CARD_W / 2, cy + 15, 10, nameCol, 'center', COL_BG);

        // Rank badge left of avatar
        var rankCol = rank === 1 ? COL_GOLD : (rank === 2 ? '#C8D3F5' : (rank === 3 ? COL_ORANGE : COL_MUTED));
        if (rank === 1) {
          drawMiniCrown(ctx, cx + 14, cy + 33);
        }
        drawPixelText(ctx, '#' + rank, cx + 14, cy + 45, 10, rankCol, 'center', COL_BG);

        // Avatar centered (always use pl.avatarId!)
        if (typeof api.drawAvatar === 'function') {
          api.drawAvatar(ctx, pl.avatarId, cx + 28, cy + 27, 26);
        }

        // 3 tiny colored holding indicator squares right of avatar
        for (var h = 0; h < 3; h++) {
          var owns = pf && pf.shares[h] > 0;
          var hx = cx + 63;
          var hy = cy + 29 + h * 8;
          ctx.fillStyle = COL_BG;
          ctx.fillRect(hx - 1, hy - 1, 10, 7);
          ctx.fillStyle = owns ? STOCK_DEFS[h].color : '#252B4D';
          ctx.fillRect(hx, hy, 8, 5);
        }

        // Total wealth score (y: 585)
        var scoreCol = rank === 1 ? COL_GOLD : (nw >= STARTING_CASH ? COL_GREEN : COL_PINK);
        drawPixelText(ctx, '$' + nw, cx + PLAYER_CARD_W / 2, cy + 71, 15, scoreCol, 'center', COL_BG);

        // Bottom status line (y: 607, 19px above bottom 626)
        var subText = 'NAK\u0130T';
        var subCol = COL_MUTED;
        if (pf && pf.lastActionTimer > 0) {
          subText = pf.lastActionLabel;
          subCol = pf.lastActionColor;
        } else if (pf) {
          var pv = getPortfolioValue(pf);
          if (pv > 0.5) {
            subText = 'N:$' + Math.round(pf.cash);
            subCol = COL_CYAN;
          } else {
            subText = isLocal ? 'SEN' : 'NAK\u0130T';
            subCol = isLocal ? COL_GREEN : COL_MUTED;
          }
        }
        drawPixelText(ctx, subText, cx + PLAYER_CARD_W / 2, cy + 93, 9, subCol, 'center');
      }
    }

    initState();

    return {
      start: function () {
        started = true;
        elapsed = 0;
        tickAccum = 0;
        tickCount = 0;
        timeLeft = api.duration || GAME_DURATION;
        setBannerAlert('P\u0130YASA A\u00c7ILDI! AL-SAT!', COL_GREEN, 2.0);
        syncAllScores();
        broadcastSnapshot();
      },

      update: function (dt, tLeft) {
        if (destroyed) return;
        var stepDt = Math.min(0.1, Math.max(0, dt || 0));
        if (typeof tLeft === 'number') {
          timeLeft = Math.max(0, tLeft);
        }

        // Smooth visual timers
        if (bannerAlertTimer > 0) bannerAlertTimer = Math.max(0, bannerAlertTimer - stepDt);
        if (chartCrashFlash > 0) chartCrashFlash = Math.max(0, chartCrashFlash - stepDt * 1.9);
        if (pressedBtn) {
          pressedBtn.timer -= stepDt;
          if (pressedBtn.timer <= 0) pressedBtn = null;
        }

        for (var i = 0; i < stocks.length; i++) {
          var st = stocks[i];
          st.displayPrice += (st.price - st.displayPrice) * Math.min(1, stepDt * 16);
          if (st.crashFlash > 0) st.crashFlash = Math.max(0, st.crashFlash - stepDt * 1.4);
        }

        for (var j = 0; j < players.length; j++) {
          var pf = portfolios[players[j].id];
          if (!pf) continue;
          if (pf.lastActionTimer > 0) pf.lastActionTimer = Math.max(0, pf.lastActionTimer - stepDt);
          if (pf.crashHitTimer > 0) pf.crashHitTimer = Math.max(0, pf.crashHitTimer - stepDt);
        }

        if (!started) return;

        elapsed += stepDt;

        // Release auto-focus lock after a few seconds so chart can track drama if player isn't clicking
        if (autoFocusLocked && tickCount - lastLocalTradeTick > 24) {
          autoFocusLocked = false;
        }

        if (isHost) {
          tickAccum += stepDt;
          while (tickAccum >= TICK_INTERVAL) {
            tickAccum -= TICK_INTERVAL;
            tickCount++;
            for (var s = 0; s < stocks.length; s++) {
              stepSingleStock(stocks[s]);
            }
            syncAllScores();
            broadcastSnapshot();
          }

          updateBots(stepDt);

          if (timeLeft <= 0) {
            syncAllScores();
            broadcastSnapshot();
          }
        }
      },

      render: function (ctx) {
        if (!ctx || destroyed) return;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        renderBackground(ctx);
        renderTopBanner(ctx);
        renderLiveChart(ctx);
        renderStockCards(ctx);
        renderSellAllBar(ctx);
        renderPlayerScoreboard(ctx);
        ctx.restore();
      },

      onPointerDown: function (x, y, playerId) {
        if (destroyed) return;
        if (playerId && playerId !== localId) return;

        // Check chart focus tabs first (works even before start)
        for (var t = 0; t < stocks.length; t++) {
          if (pointInRect(x, y, getChartTabRect(t))) {
            focusedStock = t;
            autoFocusLocked = true;
            lastLocalTradeTick = tickCount;
            if (api.sfx && api.sfx.tap) api.sfx.tap();
            return;
          }
        }

        if (!started || timeLeft <= 0) return;

        // Check stock AL / SAT buttons
        for (var i = 0; i < stocks.length; i++) {
          if (pointInRect(x, y, getBuyBtnRect(i))) {
            pressedBtn = { kind: 'buy', idx: i, timer: 0.12 };
            handleTradeInput({ type: 'buy', stock: i });
            return;
          }
          if (pointInRect(x, y, getSellBtnRect(i))) {
            pressedBtn = { kind: 'sell', idx: i, timer: 0.12 };
            handleTradeInput({ type: 'sell', stock: i });
            return;
          }
          // Tapping left side of stock card focuses its candlestick chart
          if (pointInRect(x, y, getStockCardRect(i))) {
            focusedStock = i;
            autoFocusLocked = true;
            lastLocalTradeTick = tickCount;
            if (api.sfx && api.sfx.tap) api.sfx.tap();
            return;
          }
        }

        // Check HEPSİNİ SAT button
        if (pointInRect(x, y, SELL_ALL_RECT)) {
          pressedBtn = { kind: 'sellAll', idx: -1, timer: 0.14 };
          handleTradeInput({ type: 'sellAll' });
        }
      },

      onPointerMove: function () {
        // Single-tap trading; no drag gestures needed
      },

      onPointerUp: function () {
        // Release handled by short press animation timer
      },

      onRemoteAction: function (playerId, action) {
        if (!isHost || !started || !action) return;
        var changed = false;
        if (action.type === 'buy') {
          changed = executeBuy(playerId, Number(action.stock));
        } else if (action.type === 'sell') {
          changed = executeSell(playerId, Number(action.stock), true);
        } else if (action.type === 'sellAll') {
          changed = executeSellAll(playerId);
        }
        if (changed) {
          broadcastSnapshot();
        }
      },

      onPrivateData: function () {
        // All market & portfolio data is public in this open trading pit
      },

      onPublicData: function (payload) {
        applyPublicSnapshot(payload);
      },

      onKeyDown: function (key) {
        if (!started || timeLeft <= 0) return;
        var k = String(key || '').toLowerCase();
        if (k === '1') {
          pressedBtn = { kind: 'buy', idx: 0, timer: 0.12 };
          handleTradeInput({ type: 'buy', stock: 0 });
        } else if (k === '2') {
          pressedBtn = { kind: 'buy', idx: 1, timer: 0.12 };
          handleTradeInput({ type: 'buy', stock: 1 });
        } else if (k === '3') {
          pressedBtn = { kind: 'buy', idx: 2, timer: 0.12 };
          handleTradeInput({ type: 'buy', stock: 2 });
        } else if (k === 'q') {
          pressedBtn = { kind: 'sell', idx: 0, timer: 0.12 };
          handleTradeInput({ type: 'sell', stock: 0 });
        } else if (k === 'w') {
          pressedBtn = { kind: 'sell', idx: 1, timer: 0.12 };
          handleTradeInput({ type: 'sell', stock: 1 });
        } else if (k === 'e') {
          pressedBtn = { kind: 'sell', idx: 2, timer: 0.12 };
          handleTradeInput({ type: 'sell', stock: 2 });
        } else if (k === ' ' || k === 'enter') {
          pressedBtn = { kind: 'sellAll', idx: -1, timer: 0.14 };
          handleTradeInput({ type: 'sellAll' });
        }
      },

      destroy: function () {
        destroyed = true;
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
