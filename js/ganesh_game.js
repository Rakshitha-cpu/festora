/* ===== FESTORA – GANESH CHATURTHI: BAPPA'S MODAK CATCH & DODGE (SMOOTH MOVABLE ARCADE) ===== */
(function () {
  'use strict';
  var FG = window.FG;
  if (!FG || !FG.E) return;

  FG.ENG_LABEL = FG.ENG_LABEL || {};
  FG.HOW = FG.HOW || {};
  FG.ENG_LABEL.modakMaker = 'Arcade Catch & Dodge';
  FG.HOW.modakMaker = 'Slide the golden thali left and right (drag, tap, or Arrow keys) to catch Modaks, flowers, and coconuts while dodging stones! Reach 300 points to win.';

  FG.E.modakMaker = function (ctx) {
    var hintEl = document.querySelector('#fg-main .fg-hint');
    if (hintEl) hintEl.style.display = 'none';

    var wrap = ctx.el, W = 360, H = 440;
    var dead = false, raf = 0;
    ctx.on(function () { dead = true; if (raf) cancelAnimationFrame(raf); });

    function start() {
      var score = 0, goal = 300, lives = 3, timeLeft = 75;
      var basketX = W / 2, targetX = W / 2;
      var items = [], pops = [], spawnT = 0.4, inv = 0;

      var GOOD = [
        { e: '🥟', pts: 10, label: '+10' },
        { e: '🌺', pts: 15, label: '+15' },
        { e: '🥥', pts: 20, label: '+20' },
        { e: '🍬', pts: 15, label: '+15' }
      ];
      var BAD = ['🪨', '💣'];

      wrap.innerHTML =
        '<div style="background:#3b0712;border:2px solid #f59e0b;border-radius:18px;padding:10px;color:#fffbeb;text-align:center;">' +
          '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:8px;">' +
            '<span id="mc-sc" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 12px;font-size:0.82rem;font-weight:800;">🥟 Score: 0/' + goal + '</span>' +
            '<span id="mc-lv" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 12px;font-size:0.82rem;font-weight:800;">❤️❤️❤️</span>' +
            '<span id="mc-tm" style="background:#7c2d12;border:1px solid #fbbf24;border-radius:999px;padding:4px 12px;font-size:0.82rem;font-weight:800;">⏱ 75s</span>' +
          '</div>' +
          '<canvas id="mc-cv" width="' + W + '" height="' + H + '" style="width:100%;max-width:360px;height:auto;border-radius:14px;border:2px solid #fbbf24;display:block;margin:0 auto;touch-action:none;cursor:ew-resize;"></canvas>' +
          '<div style="font-size:0.78rem;color:#fde68a;font-weight:700;margin-top:6px;">Drag or use ◀ ▶ / Arrow keys to move the golden thali!</div>' +
        '</div>';

      var cv = wrap.querySelector('#mc-cv'), g = cv.getContext('2d');
      var scEl = wrap.querySelector('#mc-sc'), lvEl = wrap.querySelector('#mc-lv'), tmEl = wrap.querySelector('#mc-tm');

      function setPt(e) {
        var r = cv.getBoundingClientRect();
        targetX = Math.max(42, Math.min(W - 42, (e.clientX - r.left) * (W / r.width)));
      }
      var dragging = false;
      cv.addEventListener('pointerdown', function (e) { dragging = true; setPt(e); e.preventDefault(); });
      cv.addEventListener('pointermove', function (e) { if (dragging) setPt(e); });
      window.addEventListener('pointerup', function () { dragging = false; });

      ctx.key(function (e) {
        if (e.key === 'ArrowLeft' || e.key === 'a') { targetX = Math.max(42, targetX - 34); return 1; }
        if (e.key === 'ArrowRight' || e.key === 'd') { targetX = Math.min(W - 42, targetX + 34); return 1; }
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
            if (first && typeof window.addCoins === 'function') window.addCoins(25, 'Bappa Modak Catch');
          } catch (e) {}
          FG.tone(880, 0.25, 'sine');
        }
        wrap.innerHTML =
          '<div style="background:#3b0712;border:2px solid #fbbf24;border-radius:18px;padding:22px;color:#fffbeb;text-align:center;">' +
            '<div style="font-size:2.6rem;">' + (win ? '🐘🥟🏆' : '😅🪨') + '</div>' +
            '<h2 style="color:#fde047;margin:6px 0;">' + (win ? 'Ganpati Bappa Morya! Prasad Ready!' : 'Watch Out for Falling Stones!') + '</h2>' +
            '<p style="color:#fef3c7;">Score: <b>' + score + '/' + goal + '</b></p>' +
            '<div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
              '<button type="button" class="fg-btn" id="mc-rp" style="background:#fbbf24;color:#3b0712;">↻ Play Again</button>' +
              '<button type="button" class="fg-btn alt" id="mc-ex">← Back to Games</button>' +
            '</div>' +
          '</div>';
        wrap.querySelector('#mc-rp').addEventListener('click', function () { FG.E.modakMaker(ctx); });
        wrap.querySelector('#mc-ex').addEventListener('click', function () { FG.exit(); });
      }

      var lastT = performance.now();
      function loop(now) {
        if (dead) return;
        var dt = Math.min(0.04, (now - lastT) / 1000);
        lastT = now;

        timeLeft -= dt;
        tmEl.textContent = '⏱ ' + Math.max(0, Math.ceil(timeLeft)) + 's';
        if (timeLeft <= 0) { finish(score >= goal); return; }

        if (inv > 0) inv -= dt;
        basketX += (targetX - basketX) * Math.min(1, dt * 16);

        var speedScale = 1 + (score / goal) * 0.85;
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = Math.max(0.32, 0.72 - (score / goal) * 0.28);
          var isBad = Math.random() < (0.24 + (score / goal) * 0.14);
          var pick = isBad ? { e: BAD[Math.floor(Math.random() * BAD.length)], pts: 0 } : GOOD[Math.floor(Math.random() * GOOD.length)];
          items.push({
            x: 30 + Math.random() * (W - 60),
            y: -20,
            vy: (155 + Math.random() * 65) * speedScale,
            e: pick.e,
            pts: pick.pts,
            bad: isBad
          });
        }

        for (var i = items.length - 1; i >= 0; i--) {
          var it = items[i];
          it.y += it.vy * dt;
          if (it.y > H - 68 && it.y < H - 24 && Math.abs(it.x - basketX) < 42) {
            items.splice(i, 1);
            if (it.bad) {
              if (inv <= 0) {
                lives--; inv = 0.8;
                FG.tone(160, 0.22, 'sawtooth');
                lvEl.textContent = lives > 0 ? '❤️'.repeat(lives) : '💔';
                pops.push({ x: it.x, y: H - 70, txt: '💥 -1 ❤️', col: '#fca5a5', life: 0.9 });
                if (lives <= 0) { finish(false); return; }
              }
            } else {
              score += it.pts;
              FG.tone(620 + Math.random() * 200, 0.08, 'triangle');
              scEl.textContent = '🥟 Score: ' + score + '/' + goal;
              pops.push({ x: it.x, y: H - 70, txt: '+' + it.pts, col: '#fde047', life: 0.75 });
              if (score >= goal) { finish(true); return; }
            }
            continue;
          }
          if (it.y > H + 30) items.splice(i, 1);
        }

        // Draw Festive Pandal Sky & Courtyard
        var bg = g.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#4a0e1e'); bg.addColorStop(0.75, '#7c2d12'); bg.addColorStop(1, '#451a03');
        g.fillStyle = bg; g.fillRect(0, 0, W, H);

        // Festive Marigold Toran across top
        for (var ti = 0; ti < 10; ti++) {
          g.fillStyle = ti % 2 === 0 ? '#f59e0b' : '#16a34a';
          g.beginPath(); g.arc(18 + ti * 36, 12 + Math.sin(ti) * 4, 9, 0, Math.PI * 2); g.fill();
        }

        // Falling solid objects
        g.fillStyle = '#ffffff';
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '32px serif';
        items.forEach(function (it) { g.fillText(it.e, it.x, it.y); });

        // Golden Brass Thali (Movable Catcher)
        g.save();
        if (inv > 0 && Math.floor(now * 0.02) % 2) g.globalAlpha = 0.4;
        g.fillStyle = '#f59e0b';
        g.beginPath(); g.ellipse(basketX, H - 40, 44, 14, 0, 0, Math.PI); g.fill();
        g.fillStyle = '#fde047';
        g.beginPath(); g.ellipse(basketX, H - 40, 44, 7, 0, 0, Math.PI * 2); g.fill();
        g.font = '24px serif'; g.fillStyle = '#ffffff';
        g.fillText('🥟', basketX, H - 45);
        g.restore();

        // Floating score popups
        for (var p = pops.length - 1; p >= 0; p--) {
          var pp = pops[p];
          pp.y -= 45 * dt; pp.life -= dt;
          if (pp.life <= 0) { pops.splice(p, 1); continue; }
          g.globalAlpha = Math.min(1, pp.life * 1.4);
          g.font = 'bold 16px system-ui'; g.fillStyle = pp.col;
          g.fillText(pp.txt, pp.x, pp.y);
          g.globalAlpha = 1;
        }

        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
    }
    start();
  };
})();
