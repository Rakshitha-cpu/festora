/* ===== FESTORA – GANESH CHATURTHI EXCLUSIVE UKADICHE MODAK MAKER ===== */
(function () {
  'use strict';
  var FG = window.FG;
  if (!FG || !FG.E) return;

  FG.ENG_LABEL = FG.ENG_LABEL || {};
  FG.HOW = FG.HOW || {};
  FG.ENG_LABEL.modakMaker = 'Traditional Cooking';
  FG.HOW.modakMaker = 'Add the authentic Ukadiche Modak ingredients in order, then hold Steam Modaks to prepare 21 steamed Modaks for Bappa!';

  var STEPS = [
    { id: 'coconut', name: 'Fresh Coconut', mr: 'Oolya Naral', icon: '🥥', note: 'Sweet jaggery-coconut filling (Saran) starts with freshly grated coconut.' },
    { id: 'jaggery', name: 'Organic Jaggery', mr: 'Gul', icon: '🟫', note: 'Melted golden jaggery binds the coconut into rich aromatic Saran.' },
    { id: 'cardamom', name: 'Cardamom & Nutmeg', mr: 'Velchi', icon: '✨', note: 'A pinch of cardamom & nutmeg gives Ukadiche Modak its temple fragrance.' },
    { id: 'flour', name: 'Rice Flour Dough', mr: 'Ukad', icon: '🍚', note: 'Soft steamed rice-flour dough is pleated by hand into 21 lotus-bud Modaks.' }
  ];

  FG.E.modakMaker = function (ctx) {
    var hintEl = document.querySelector('#fg-main .fg-hint');
    if (hintEl) hintEl.style.display = 'none';

    var wrap = ctx.el, dead = false, raf = 0;
    ctx.on(function () { dead = true; if (raf) cancelAnimationFrame(raf); });

    function start() {
      var step = 0, steaming = false, steamPct = 0, mistakes = 0, startTime = Date.now();
      var puffs = Array.from({ length: 14 }, function (_, i) {
        return { x: 165 + (i % 5) * 26, y: 120 - Math.random() * 40, r: 6 + Math.random() * 6, v: 0.4 + Math.random() * 0.5 };
      });

      wrap.innerHTML =
        '<div style="background:linear-gradient(180deg,#fff7ed,#fed7aa 65%,#9a3412);border:2px solid #d97706;border-radius:18px;padding:12px;color:#451a03;text-align:center;">' +
          '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:8px;">' +
            '<span id="gm-st" style="background:#7c2d12;color:#fef3c7;border:1px solid #fbbf24;border-radius:999px;padding:4px 12px;font-size:0.8rem;font-weight:800;">Step 1/5: Add Fresh Coconut</span>' +
            '<span id="gm-pr" style="background:#7c2d12;color:#fef3c7;border:1px solid #fbbf24;border-radius:999px;padding:4px 12px;font-size:0.8rem;font-weight:800;">🥟 Steamed: 0%</span>' +
          '</div>' +
          '<canvas id="gm-cv" width="420" height="245" style="width:100%;max-width:420px;height:auto;border-radius:14px;border:1.5px solid #b45309;display:block;margin:0 auto;background:#fffbeb;"></canvas>' +
          '<div style="background:#fffbeb;border:1.5px solid #d97706;border-radius:12px;padding:8px 10px;margin:8px auto 0;max-width:420px;">' +
            '<div id="gm-msg" style="font-weight:800;font-size:0.88rem;color:#7c2d12;">Tap 🥥 Fresh Coconut to begin preparing the Modak filling!</div>' +
            '<div id="gm-sub" style="font-size:0.76rem;color:#92400e;margin-top:2px;">Traditional Ukadiche Modak has 21 hand-shaped pleats.</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:10px;" id="gm-ings">' +
            STEPS.map(function (s, i) {
              return '<button type="button" class="gm-btn" data-i="' + i + '" style="background:#fffbeb;color:#451a03;border:2px solid ' + (i === 0 ? '#dc2626' : '#d97706') + ';border-radius:12px;padding:7px 10px;font-weight:800;font-size:0.76rem;cursor:pointer;min-width:82px;">' +
                '<div style="font-size:1.3rem;">' + s.icon + '</div><div>' + s.name + '</div><div style="font-size:0.65rem;color:#92400e;">' + s.mr + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<button type="button" id="gm-steam" style="display:none;margin-top:10px;background:#b45309;color:#fff;border:none;border-radius:999px;padding:11px 24px;font-weight:900;font-size:0.92rem;cursor:pointer;touch-action:manipulation;">🔥 Hold: Steam 21 Modaks</button>' +
        '</div>';

      var cv = wrap.querySelector('#gm-cv'), g = cv.getContext('2d');
      var stEl = wrap.querySelector('#gm-st'), prEl = wrap.querySelector('#gm-pr');
      var msgEl = wrap.querySelector('#gm-msg'), subEl = wrap.querySelector('#gm-sub');
      var steamBtn = wrap.querySelector('#gm-steam');
      var btns = wrap.querySelectorAll('.gm-btn');

      steamBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); steaming = true; });
      function stopSteam() { steaming = false; }
      steamBtn.addEventListener('pointerup', stopSteam); steamBtn.addEventListener('pointerleave', stopSteam); steamBtn.addEventListener('pointercancel', stopSteam);

      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          if (dead || step >= STEPS.length) return;
          var idx = parseInt(this.getAttribute('data-i'), 10);
          if (idx !== step) {
            mistakes++;
            FG.tone(200, 0.12, 'sawtooth');
            msgEl.textContent = 'Add ' + STEPS[step].icon + ' ' + STEPS[step].name + ' next!';
            return;
          }
          var s = STEPS[step];
          FG.tone(600, 0.12, 'triangle');
          step++;
          for (var j = 0; j < btns.length; j++) {
            if (j < step) { btns[j].style.background = '#dcfce7'; btns[j].style.borderColor = '#16a34a'; btns[j].disabled = true; }
            else if (j === step) { btns[j].style.borderColor = '#dc2626'; }
          }
          if (step < STEPS.length) {
            stEl.textContent = 'Step ' + (step + 1) + '/5: Add ' + STEPS[step].name;
            msgEl.textContent = 'Added ' + s.icon + ' ' + s.name + '! Next: ' + STEPS[step].icon + ' ' + STEPS[step].name;
            subEl.textContent = s.note;
          } else {
            stEl.textContent = 'Step 5/5: Steam the Modaks!';
            msgEl.textContent = 'Modaks shaped! Press & hold 🔥 Steam 21 Modaks until 100%!';
            subEl.textContent = s.note;
            steamBtn.style.display = 'inline-block';
          }
        });
      }

      var lastT = performance.now();
      function loop(now) {
        if (dead) return;
        var dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        if (step === 4 && steaming) {
          steamPct = Math.min(100, steamPct + 28 * dt);
          prEl.textContent = '🥟 Steamed: ' + Math.round(steamPct) + '%';
          if (steamPct >= 100) {
            dead = true;
            var sec = Math.max(5, Math.round((Date.now() - startTime) / 1000));
            var sc = Math.max(65, 100 - mistakes * 7);
            try {
              FG.ST.done.ganesh = FG.ST.done.ganesh || {};
              var rec = FG.ST.done.ganesh[ctx.n] || { best: 0, stars: 0, plays: 0 };
              var first = !rec.plays;
              rec.plays++; rec.best = Math.max(rec.best, sc); rec.stars = 3;
              FG.ST.done.ganesh[ctx.n] = rec; FG.ST.xp += 40; FG.save();
              if (first && typeof window.addCoins === 'function') window.addCoins(25, '21 Ukadiche Modaks');
            } catch (e) {}
            FG.tone(880, 0.25, 'sine');
            wrap.innerHTML =
              '<div style="background:linear-gradient(180deg,#fff7ed,#fed7aa);border:2px solid #d97706;border-radius:18px;padding:22px;color:#451a03;text-align:center;">' +
                '<div style="font-size:2.6rem;">🐘🥟✨</div>' +
                '<h2 style="color:#9a3412;margin:6px 0;">Ganpati Bappa Morya! 21 Modaks Ready!</h2>' +
                '<p style="color:#7c2d12;">Prepared in ' + sec + 's with ' + sc + '% perfection. Offered on a fresh banana leaf!</p>' +
                '<div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
                  '<button type="button" class="fg-btn" id="gm-rp" style="background:#b45309;color:#fff;">↻ Make Again</button>' +
                  '<button type="button" class="fg-btn alt" id="gm-ex" style="background:#451a03;">← Back to Games</button>' +
                '</div>' +
              '</div>';
            wrap.querySelector('#gm-rp').addEventListener('click', function () { FG.E.modakMaker(ctx); });
            wrap.querySelector('#gm-ex').addEventListener('click', function () { FG.exit(); });
            return;
          }
        }

        // Draw warm festive kitchen & brass Modak steamer
        g.fillStyle = '#fffbeb'; g.fillRect(0, 0, 420, 245);
        g.fillStyle = '#fed7aa'; g.fillRect(0, 185, 420, 60);

        // Fresh Green Banana Leaf platter
        g.fillStyle = '#15803d';
        g.beginPath(); g.ellipse(210, 196, 125, 22, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#166534'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(95, 196); g.lineTo(325, 196); g.stroke();

        // Brass Steamer Pot (Modak Patra)
        g.fillStyle = '#d97706';
        g.fillRect(145, 122, 130, 65);
        g.fillStyle = '#b45309';
        g.beginPath(); g.ellipse(210, 122, 68, 12, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fef3c7';
        g.beginPath(); g.ellipse(210, 122, 60, 8, 0, 0, Math.PI * 2); g.fill();

        // Draw pleated Modaks appearing as steps progress
        var count = step < 4 ? step + 1 : 5;
        for (var m = 0; m < count; m++) {
          var mx = 162 + m * 24, my = 122;
          g.fillStyle = steamPct > 50 ? '#fef08a' : '#fffbeb';
          g.strokeStyle = '#d97706'; g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(mx - 10, my);
          g.quadraticCurveTo(mx - 8, my - 18, mx, my - 24);
          g.quadraticCurveTo(mx + 8, my - 18, mx + 10, my);
          g.closePath();
          g.fill(); g.stroke();
        }

        // Steam puffs when steaming
        if (steaming) {
          puffs.forEach(function (p) {
            p.y -= p.v;
            if (p.y < 32) { p.y = 115; p.x = 160 + Math.random() * 100; }
            g.fillStyle = 'rgba(255,255,255,0.65)';
            g.beginPath(); g.arc(p.x + Math.sin(now * 0.005 + p.y) * 5, p.y, p.r, 0, Math.PI * 2); g.fill();
          });
        }

        raf = requestAnimationFrame(loop);
      }
      raf = requestAnimationFrame(loop);
    }
    start();
  };
})();
