/* ===== FESTORA – GANESH CHATURTHI: MODAK RUSH (REAL-TIME ORDER & TIMING STRATEGY) ===== */
(function () {
  'use strict';
  var FG = window.FG;
  if (!FG || !FG.E) return;

  FG.ENG_LABEL = FG.ENG_LABEL || {};
  FG.HOW = FG.HOW || {};
  FG.ENG_LABEL.modakMaker = 'Kitchen Strategy';
  FG.HOW.modakMaker = 'Manage 2 cooking stations at once! Match each devotee order (Base + Filling + Cook), pull Modaks when green (80-100%), and serve before they burn!';

  var RECIPES = [
    { id: 'ukadiche', name: 'Ukadiche Modak', icon: '🥟', base: 'Rice Dough', fill: 'Coconut-Jaggery', cook: 'Steam', pts: 30, col: '#fef08a' },
    { id: 'mawa', name: 'Mawa Modak', icon: '🟡', base: 'Khoya Mawa', fill: 'Saffron-Nuts', cook: 'Fry', pts: 35, col: '#fbbf24' },
    { id: 'choco', name: 'Chocolate Modak', icon: '🍫', base: 'Khoya Mawa', fill: 'Cocoa-Nuts', cook: 'Chill', pts: 40, col: '#d97706' }
  ];

  var BASES = ['Rice Dough', 'Khoya Mawa'];
  var FILLS = ['Coconut-Jaggery', 'Saffron-Nuts', 'Cocoa-Nuts'];
  var COOKS = ['Steam', 'Fry', 'Chill'];

  FG.E.modakMaker = function (ctx) {
    var hintEl = document.querySelector('#fg-main .fg-hint');
    if (hintEl) hintEl.style.display = 'none';

    var wrap = ctx.el, dead = false, raf = 0;
    ctx.on(function () { dead = true; if (raf) cancelAnimationFrame(raf); });

    function start() {
      var score = 0, goal = 180, lives = 3, timeLeft = 65, combo = 1;
      var activeSlot = 0;
      var slots = [
        { base: null, fill: null, cook: null, state: 'idle', pct: 0 }, // state: idle | cooking | ready | burnt
        { base: null, fill: null, cook: null, state: 'idle', pct: 0 }
      ];
      var orders = [
        { uid: 1, r: RECIPES[0], pat: 24, max: 24 },
        { uid: 2, r: RECIPES[1], pat: 26, max: 26 }
      ];
      var nextUid = 3, spawnT = 5.5, msg = 'Select Station 1 or 2, pick Base + Filling + Cook, then Serve when READY!';

      wrap.innerHTML =
        '<div style="background:linear-gradient(180deg,#2b0912,#450a0a);border:2px solid #f59e0b;border-radius:18px;padding:12px;color:#fffbeb;">' +
          '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:8px;">' +
            '<span id="mr-sc" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 11px;font-size:0.8rem;font-weight:800;">🏆 Score: 0/' + goal + '</span>' +
            '<span id="mr-cb" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 11px;font-size:0.8rem;font-weight:800;">⚡ Combo: x1</span>' +
            '<span id="mr-lv" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 11px;font-size:0.8rem;font-weight:800;">❤️❤️❤️</span>' +
            '<span id="mr-tm" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 11px;font-size:0.8rem;font-weight:800;">⏱ 65s</span>' +
          '</div>' +

          '<div style="background:#1c0a04;border:1.5px solid #d97706;border-radius:12px;padding:8px;margin-bottom:8px;">' +
            '<div style="font-size:0.72rem;font-weight:800;color:#fde047;margin-bottom:5px;">📋 LIVE DEVOTEE ORDERS (Serve before patience runs out!)</div>' +
            '<div id="mr-orders" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:6px;"></div>' +
          '</div>' +

          '<div id="mr-slots" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;"></div>' +

          '<div id="mr-msg" style="background:#fffbeb;color:#451a03;border-radius:10px;padding:6px 10px;font-size:0.8rem;font-weight:800;text-align:center;margin-bottom:8px;">' + msg + '</div>' +

          '<div style="background:#1c0a04;border:1.5px solid #d97706;border-radius:12px;padding:8px;">' +
            '<div style="font-size:0.72rem;font-weight:800;color:#fde047;margin-bottom:4px;">1. Base</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
              BASES.map(function (b) { return '<button type="button" class="mr-pick" data-k="base" data-v="' + b + '" style="flex:1;background:#fef3c7;color:#451a03;border:none;border-radius:8px;padding:6px 8px;font-size:0.76rem;font-weight:800;cursor:pointer;">' + b + '</button>'; }).join('') +
            '</div>' +
            '<div style="font-size:0.72rem;font-weight:800;color:#fde047;margin-bottom:4px;">2. Filling</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
              FILLS.map(function (f) { return '<button type="button" class="mr-pick" data-k="fill" data-v="' + f + '" style="flex:1;background:#fde68a;color:#451a03;border:none;border-radius:8px;padding:6px 8px;font-size:0.74rem;font-weight:800;cursor:pointer;">' + f + '</button>'; }).join('') +
            '</div>' +
            '<div style="font-size:0.72rem;font-weight:800;color:#fde047;margin-bottom:4px;">3. Cooking Method (Starts Timer!)</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              COOKS.map(function (c) { return '<button type="button" class="mr-pick" data-k="cook" data-v="' + c + '" style="flex:1;background:#d97706;color:#ffffff;border:none;border-radius:8px;padding:7px 8px;font-size:0.78rem;font-weight:800;cursor:pointer;">🔥 ' + c + '</button>'; }).join('') +
            '</div>' +
          '</div>' +
        '</div>';

      var scEl = wrap.querySelector('#mr-sc'), cbEl = wrap.querySelector('#mr-cb'), lvEl = wrap.querySelector('#mr-lv'), tmEl = wrap.querySelector('#mr-tm');
      var ordEl = wrap.querySelector('#mr-orders'), slEl = wrap.querySelector('#mr-slots'), msgEl = wrap.querySelector('#mr-msg');

      function setMsg(t) { msg = t; if (msgEl) msgEl.textContent = t; }

      function renderOrders() {
        if (!ordEl) return;
        ordEl.innerHTML = orders.map(function (o) {
          var p = Math.max(0, Math.round((o.pat / o.max) * 100));
          var barCol = p > 45 ? '#22c55e' : (p > 22 ? '#f59e0b' : '#ef4444');
          return '<div style="background:#2b0912;border:1.5px solid #f59e0b;border-radius:10px;padding:6px 8px;font-size:0.74rem;">' +
            '<div style="display:flex;justify-content:space-between;font-weight:800;color:#fde047;"><span>' + o.r.icon + ' ' + o.r.name + '</span><span>+' + o.r.pts + '</span></div>' +
            '<div style="color:#fef3c7;font-size:0.68rem;margin:2px 0;">' + o.r.base + ' + ' + o.r.fill + ' → ' + o.r.cook + '</div>' +
            '<div style="height:5px;background:#450a0a;border-radius:4px;overflow:hidden;"><div style="height:100%;width:' + p + '%;background:' + barCol + ';"></div></div>' +
          '</div>';
        }).join('');
      }

      function renderSlots() {
        if (!slEl) return;
        slEl.innerHTML = slots.map(function (s, idx) {
          var act = activeSlot === idx;
          var pct = Math.min(130, Math.round(s.pct));
          var col = s.state === 'burnt' ? '#ef4444' : (s.state === 'ready' ? '#22c55e' : '#f59e0b');
          var label = s.state === 'idle' ? 'Prepping...' : (s.state === 'cooking' ? 'Cooking ' + pct + '%' : (s.state === 'ready' ? '✅ READY! Serve!' : '🔥 BURNT! Trash!'));
          return '<div data-slot="' + idx + '" style="background:' + (act ? '#7c2d12' : '#2b0912') + ';border:2px solid ' + (act ? '#fde047' : '#9a3412') + ';border-radius:12px;padding:8px;cursor:pointer;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:0.78rem;color:#fde047;"><span>Station ' + (idx + 1) + (act ? ' (Active)' : '') + '</span><span>' + label + '</span></div>' +
            '<div style="font-size:0.7rem;color:#fef3c7;margin:4px 0;">' + (s.base || '—') + ' | ' + (s.fill || '—') + ' | ' + (s.cook || '—') + '</div>' +
            '<div style="height:6px;background:#1c0a04;border-radius:4px;overflow:hidden;margin-bottom:6px;"><div style="height:100%;width:' + Math.min(100, pct) + '%;background:' + col + ';"></div></div>' +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="mr-srv" data-s="' + idx + '" ' + (s.state === 'ready' ? '' : 'disabled') + ' style="flex:1;background:' + (s.state === 'ready' ? '#16a34a' : '#57534e') + ';color:#fff;border:none;border-radius:8px;padding:5px;font-size:0.74rem;font-weight:800;cursor:pointer;">🛎️ Serve</button>' +
              '<button type="button" class="mr-trs" data-s="' + idx + '" style="background:#dc2626;color:#fff;border:none;border-radius:8px;padding:5px 9px;font-size:0.74rem;font-weight:800;cursor:pointer;">🗑️</button>' +
            '</div>' +
          '</div>';
        }).join('');

        slEl.querySelectorAll('[data-slot]').forEach(function (el) {
          el.addEventListener('click', function () {
            activeSlot = parseInt(this.getAttribute('data-slot'), 10);
            renderSlots();
          });
        });
        slEl.querySelectorAll('.mr-srv').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            serveSlot(parseInt(this.getAttribute('data-s'), 10));
          });
        });
        slEl.querySelectorAll('.mr-trs').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var idx = parseInt(this.getAttribute('data-s'), 10);
            slots[idx] = { base: null, fill: null, cook: null, state: 'idle', pct: 0 };
            setMsg('Cleared Station ' + (idx + 1) + '.');
            renderSlots();
          });
        });
      }

      function serveSlot(idx) {
        var s = slots[idx];
        if (s.state !== 'ready') return;
        var matchIdx = -1;
        for (var i = 0; i < orders.length; i++) {
          var r = orders[i].r;
          if (r.base === s.base && r.fill === s.fill && r.cook === s.cook) { matchIdx = i; break; }
        }
        slots[idx] = { base: null, fill: null, cook: null, state: 'idle', pct: 0 };
        if (matchIdx >= 0) {
          var ord = orders.splice(matchIdx, 1)[0];
          var pts = ord.r.pts * combo;
          score += pts;
          combo = Math.min(4, combo + 1);
          FG.tone(740, 0.14, 'triangle');
          setMsg('✅ Served ' + ord.r.name + ' (+' + pts + ' pts)! Combo x' + combo + '!');
          if (orders.length < 2) orders.push({ uid: nextUid++, r: RECIPES[Math.floor(Math.random() * RECIPES.length)], pat: 24, max: 24 });
          if (score >= goal) { finish(true); return; }
        } else {
          combo = 1;
          lives--;
          FG.tone(180, 0.2, 'sawtooth');
          setMsg('❌ No devotee ordered that combination! Lost 1 ❤️.');
          if (lives <= 0) { finish(false); return; }
        }
        scEl.textContent = '🏆 Score: ' + score + '/' + goal;
        cbEl.textContent = '⚡ Combo: x' + combo;
        lvEl.textContent = lives > 0 ? '❤️'.repeat(lives) : '💔';
        renderOrders();
        renderSlots();
      }

      wrap.querySelectorAll('.mr-pick').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (dead) return;
          var s = slots[activeSlot];
          if (s.state !== 'idle') { setMsg('Station ' + (activeSlot + 1) + ' is busy! Switch station or Serve/Trash it.'); return; }
          var k = this.getAttribute('data-k'), v = this.getAttribute('data-v');
          s[k] = v;
          FG.tone(520, 0.06, 'sine');
          if (k === 'cook') {
            if (!s.base || !s.fill) { s.cook = null; setMsg('Pick Base & Filling first before ' + v + '!'); renderSlots(); return; }
            s.state = 'cooking';
            s.pct = 0;
            setMsg('🔥 Station ' + (activeSlot + 1) + ' cooking! Serve between 80%–100% before it burns!');
          }
          renderSlots();
        });
      });

      function finish(win) {
        dead = true;
        if (raf) cancelAnimationFrame(raf);
        var pct = Math.min(100, Math.round((score / goal) * 100));
        if (win) {
          try {
            FG.ST.done.ganesh = FG.ST.done.ganesh || {};
            var rec = FG.ST.done.ganesh[ctx.n] || { best: 0, stars: 0, plays: 0 };
            var first = !rec.plays;
            rec.plays++; rec.best = Math.max(rec.best, pct); rec.stars = 3;
            FG.ST.done.ganesh[ctx.n] = rec; FG.ST.xp += 40; FG.save();
            if (first && typeof window.addCoins === 'function') window.addCoins(25, 'Modak Rush Master');
          } catch (e) {}
          FG.tone(880, 0.25, 'sine');
        }
        wrap.innerHTML =
          '<div style="background:#2b0912;border:2px solid #fbbf24;border-radius:18px;padding:22px;color:#fffbeb;text-align:center;">' +
            '<div style="font-size:2.6rem;">' + (win ? '🏆🥟🐘' : '😅🔥') + '</div>' +
            '<h2 style="color:#fde047;margin:6px 0;">' + (win ? 'Prasad Kitchen Master!' : 'Kitchen Overwhelmed!') + '</h2>' +
            '<p style="color:#fef3c7;">Final Score: <b>' + score + '/' + goal + '</b></p>' +
            '<div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
              '<button type="button" class="fg-btn" id="mr-rp" style="background:#fbbf24;color:#450a0a;">↻ Play Again</button>' +
              '<button type="button" class="fg-btn alt" id="mr-ex">← Back to Games</button>' +
            '</div>' +
          '</div>';
        wrap.querySelector('#mr-rp').addEventListener('click', function () { FG.E.modakMaker(ctx); });
        wrap.querySelector('#mr-ex').addEventListener('click', function () { FG.exit(); });
      }

      renderOrders();
      renderSlots();

      var lastT = performance.now(), uiTick = 0;
      function loop(now) {
        if (dead) return;
        var dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        timeLeft -= dt;
        if (timeLeft <= 0) { finish(score >= goal); return; }

        spawnT -= dt;
        if (spawnT <= 0 && orders.length < 3) {
          orders.push({ uid: nextUid++, r: RECIPES[Math.floor(Math.random() * RECIPES.length)], pat: 23, max: 23 });
          spawnT = 8.5;
        }

        for (var i = orders.length - 1; i >= 0; i--) {
          orders[i].pat -= dt;
          if (orders[i].pat <= 0) {
            orders.splice(i, 1);
            combo = 1;
            lives--;
            FG.tone(160, 0.2, 'sawtooth');
            setMsg('⏰ A devotee left! Lost 1 ❤️.');
            if (lives <= 0) { finish(false); return; }
            if (!orders.length) orders.push({ uid: nextUid++, r: RECIPES[Math.floor(Math.random() * RECIPES.length)], pat: 24, max: 24 });
          }
        }

        slots.forEach(function (s, idx) {
          if (s.state === 'cooking' || s.state === 'ready') {
            s.pct += 22 * dt;
            if (s.pct >= 80 && s.state === 'cooking') {
              s.state = 'ready';
              FG.tone(660, 0.08, 'sine');
            }
            if (s.pct >= 130) {
              s.state = 'burnt';
              combo = 1;
              FG.tone(150, 0.22, 'sawtooth');
              setMsg('🔥 Station ' + (idx + 1) + ' BURNT! Trash it and try again.');
            }
          }
        });

        uiTick += dt;
        if (uiTick >= 0.15) {
          uiTick = 0;
          tmEl.textContent = '⏱ ' + Math.max(0, Math.ceil(timeLeft)) + 's';
          cbEl.textContent = '⚡ Combo: x' + combo;
          lvEl.textContent = lives > 0 ? '❤️'.repeat(lives) : '💔';
          renderOrders();
          renderSlots();
        }
        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
    }
    start();
  };
})();
