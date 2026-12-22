/* ===== FESTORA – DEEP LEARNING CNN FESTIVAL OBJECT & HERITAGE SCANNER (TensorFlow.js + MobileNetV2) ===== */
(function () {
  'use strict';

  const CULTURAL_MAP = [
    {
      re: /candle|oil lamp|table lamp|lantern|torch|lighter|flame|brass/i,
      title: 'Sacred Diya / Lamp Offering',
      icon: '🪔',
      meaning: 'In Indian heritage, lighting an oil lamp (Diya / Deepam) dispels darkness, invites auspiciousness, and marks the beginning of every sacred ritual.',
      fests: ['diwali', 'karthigai', 'devdeepawali', 'varamahalakshmi']
    },
    {
      re: /flower|daisy|rose|sunflower|lotus|vase|bouquet|pot|urn|marigold|orchid|tulip/i,
      title: 'Sacred Flowers & Kalasha Decor',
      icon: '🌺',
      meaning: 'Fresh flowers like lotus, jasmine, and marigold symbolize purity, devotion, and welcoming divine grace into the home.',
      fests: ['varamahalakshmi', 'onam', 'bathukamma', 'gowrihabba']
    },
    {
      re: /elephant|tusker|ox|bull|cattle|cow/i,
      title: 'Temple Procession & Sacred Animals',
      icon: '🐘',
      meaning: 'Elephants and decorated cattle hold deep cultural reverence in Indian temple pageants, harvest gratitude, and royal processions.',
      fests: ['thrissur', 'ganesh', 'dasara', 'makarsankranti_ka']
    },
    {
      re: /palace|stupa|temple|monastery|altar|dome|arch|castle|mosque|church|monument|pillar/i,
      title: 'Sacred Temple & Royal Heritage',
      icon: '🛕',
      meaning: 'Indian festivals transform temples, gopurams, and heritage palaces into vibrant centers of art, music, and community celebration.',
      fests: ['hampi', 'dasara', 'rathyatra', 'eid']
    },
    {
      re: /bowl|plate|tray|food|sweet|cake|dough|bread|banana|coconut|mango|fruit|rice|soup|dish|confectionery/i,
      title: 'Festive Naivedyam & Harvest Feast',
      icon: '🍽️',
      meaning: 'Sharing traditional sweets, harvest grains, and banana-leaf feasts expresses gratitude to nature and brings families together.',
      fests: ['pongal', 'yugadi', 'makarsankranti_ka', 'onam']
    },
    {
      re: /drum|gong|bell|chime|marimba|flute|horn|accordion|percussion/i,
      title: 'Traditional Folk Music & Rhythm',
      icon: '🥁',
      meaning: 'Sacred drums like Dollu, Chenda, Dhol, and Dhak energize festival processions, folk dances, and temple rituals.',
      fests: ['bihu', 'hampi', 'navratri', 'durga']
    },
    {
      re: /sari|gown|cloak|stole|velvet|silk|umbrella|kite|balloon|mask|kimono|robe/i,
      title: 'Festive Attire, Crafts & Celebrations',
      icon: '🎭',
      meaning: 'Handloom silks, parasols, kites, and folk masks showcase India’s living craftsmanship during seasonal festivals.',
      fests: ['varamahalakshmi', 'uttarayan', 'holi', 'pulikali']
    }
  ];

  let camStream = null;
  function stopCam() {
    if (camStream) {
      try { camStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      camStream = null;
    }
  }

  function loadScript(src) {
    return new Promise((res, rej) => {
      if (document.querySelector('script[src="' + src + '"]')) { res(); return; }
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = res;
      s.onerror = () => rej(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }

  async function ensureModel() {
    if (window._mobilenetModel) return window._mobilenetModel;
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.17.0/dist/tf.min.js');
    await loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js');
    if (!window.mobilenet) throw new Error('MobileNet failed to initialize');
    window._mobilenetModel = await window.mobilenet.load({ version: 2, alpha: 1.0 });
    return window._mobilenetModel;
  }

  function mapPredictionsToHeritage(preds, curFid) {
    const topProb = preds[0] ? (preds[0].probability || 0) : 0;
    if (topProb < 0.22) {
      return {
        matched: false,
        lowConf: true,
        data: {
          title: 'Low Confidence / Unclear Scene',
          icon: '⚠️',
          meaning: 'The lighting or angle made the object unclear (top confidence ' + Math.round(topProb * 100) + '%). Please use a clear, well-lit photo of a festival object (diya, flower, temple, sweet, or idol).',
          fests: [curFid]
        }
      };
    }
    for (let i = 0; i < preds.length; i++) {
      if ((preds[i].probability || 0) < 0.18) continue;
      const lbl = preds[i].className || '';
      for (let j = 0; j < CULTURAL_MAP.length; j++) {
        if (CULTURAL_MAP[j].re.test(lbl)) {
          return { matched: true, lowConf: false, data: CULTURAL_MAP[j] };
        }
      }
    }
    return {
      matched: false,
      lowConf: false,
      data: {
        title: 'Non-Festival Object Detected',
        icon: '🔍',
        meaning: 'The CNN identified "' + (preds[0] ? preds[0].className : 'an object') + '". To see festival heritage mapping, scan a clear diya/candle, flower, temple, elephant, drum, or festive food item.',
        fests: [curFid]
      }
    };
  }

  window.renderFestivalScanner = function () {
    stopCam();
    const fid = window.cur || 'ganesh';
    const fests = Array.isArray(window.FEST) ? window.FEST : (window.G$ ? Object.values(window.G$) : []);

    window.S = window.S || {};
    window.S.aiScanned = window.S.aiScanned || false;

    function setStatus(txt, ok) {
      const el = document.getElementById('ai-model-status');
      if (!el) return;
      el.textContent = txt;
      el.style.background = ok ? '#dcfce7' : '#fef3c7';
      el.style.color = ok ? '#14532d' : '#92400e';
      el.style.borderColor = ok ? '#16a34a' : '#f59e0b';
    }

    function showEmptyResult() {
      const resBox = document.getElementById('ai-results-box');
      if (!resBox) return;
      resBox.innerHTML = `
        <div style="text-align:center;padding:36px 14px;color:#78350f;">
          <div style="font-size:2.4rem;">🧠</div>
          <h3 style="margin:8px 0 4px;color:#451a03;">Awaiting Image Input</h3>
          <p style="margin:0;font-size:0.86rem;line-height:1.5;">Upload any photo or capture a live frame from your camera. MobileNetV2 will classify the image in real time and display the Top-3 predictions.</p>
        </div>
      `;
    }

    async function runClassification(sourceEl) {
      const resBox = document.getElementById('ai-results-box');
      if (!resBox) return;
      resBox.innerHTML = '<div style="padding:28px;text-align:center;color:#92400e;font-weight:800;">🧠 Processing 224×224 RGB tensor via MobileNetV2 CNN...</div>';
      try {
        const model = await ensureModel();
        setStatus('✅ MobileNetV2 CNN Ready (Edge AI)', true);
        const t0 = performance.now();
        const preds = await model.classify(sourceEl, 3);
        const ms = Math.max(1, Math.round(performance.now() - t0));
        const mapped = mapPredictionsToHeritage(preds, fid);

        if (!window.S.aiScanned) {
          window.S.aiScanned = true;
          if (typeof window.addCoins === 'function') window.addCoins(25, 'AI CNN Heritage Scan');
          if (typeof window.saveProgress === 'function') window.saveProgress();
        }

        const barsHtml = mapped.lowConf
          ? '<div style="padding:10px;background:#fef2f2;border:1px solid #fecaca;border-radius:10px;color:#991b1b;font-size:0.84rem;font-weight:700;margin-bottom:8px;">Low confidence (' + Math.round((preds[0] ? preds[0].probability : 0) * 100) + '%) — please try a clearer, well-lit image.</div>'
          : preds.map((p, idx) => {
          const pct = Math.min(100, Math.max(1, Math.round((p.probability || 0) * 1000) / 10));
          const col = idx === 0 ? '#16a34a' : (idx === 1 ? '#d97706' : '#6366f1');
          return `
            <div style="margin-bottom:9px;">
              <div style="display:flex;justify-content:space-between;font-size:0.84rem;font-weight:800;color:#1c1917;">
                <span>#${idx + 1} ${p.className}</span>
                <span style="color:${col};">${pct}%</span>
              </div>
              <div style="height:8px;background:#fef3c7;border-radius:999px;overflow:hidden;margin-top:3px;">
                <div style="height:100%;width:${pct}%;background:${col};border-radius:999px;"></div>
              </div>
            </div>
          `;
        }).join('');

        const festChips = mapped.data.fests.map(id => {
          const fObj = (window.G$ && window.G$[id]) || fests.find(x => x.id === id);
          if (!fObj) return '';
          return `<button type="button" onclick="window._aiScan.jump('${fObj.id}')" style="background:#fffbeb;color:#92400e;border:1.5px solid #d97706;border-radius:999px;padding:4px 11px;font-size:0.78rem;font-weight:800;cursor:pointer;">${fObj.e || '🪔'} ${fObj.name} →</button>`;
        }).join('');

        resBox.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
            <b style="color:#451a03;font-size:0.95rem;">📊 Top-3 CNN Predictions</b>
            <span style="background:#eef2ff;color:#3730a3;border:1px solid #818cf8;border-radius:999px;padding:2px 9px;font-size:0.74rem;font-weight:800;">⚡ ${ms} ms inference</span>
          </div>
          ${barsHtml}
          <div style="margin-top:12px;padding:12px;background:#fffbeb;border:1.5px solid ${mapped.matched ? '#f59e0b' : '#d6d3d1'};border-radius:14px;">
            <div style="font-weight:900;color:#7c2d12;font-size:0.95rem;">${mapped.data.icon} ${mapped.data.title}</div>
            <p style="margin:5px 0 8px;font-size:0.84rem;line-height:1.5;color:#1c1917;">${mapped.data.meaning}</p>
            ${mapped.matched ? `<div style="font-size:0.76rem;font-weight:800;color:#92400e;margin-bottom:5px;">Related Festivals:</div><div style="display:flex;gap:6px;flex-wrap:wrap;">${festChips}</div>` : ''}
          </div>
        `;
      } catch (err) {
        setStatus('⚠️ Model Load Failed (Check Internet)', false);
        resBox.innerHTML = `<div style="padding:14px;color:#991b1b;font-weight:700;">Could not load TensorFlow.js / MobileNetV2 (${err.message}). Check your internet connection and try again.</div>`;
      }
    }

    function processFile(file) {
      if (!file || !file.type.startsWith('image/')) return;
      stopCam();
      const vid = document.getElementById('ai-cam-vid');
      const img = document.getElementById('ai-preview-img');
      const ph = document.getElementById('ai-empty-ph');
      const clrBtn = document.getElementById('ai-clear-btn');
      const capBtn = document.getElementById('ai-cap-btn');
      const stopBtn = document.getElementById('ai-stopcam-btn');
      if (vid) vid.style.display = 'none';
      if (ph) ph.style.display = 'none';
      if (capBtn) capBtn.style.display = 'none';
      if (stopBtn) stopBtn.style.display = 'none';
      if (clrBtn) clrBtn.style.display = 'inline-block';
      if (img) {
        img.style.display = 'block';
        img.onload = () => runClassification(img);
        img.src = URL.createObjectURL(file);
      }
    }

    window._aiScan = {
      onFile: (input) => {
        const file = input.files && input.files[0];
        if (file) processFile(file);
        input.value = '';
      },
      onDrop: (e) => {
        e.preventDefault();
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) processFile(file);
      },
      startCam: async () => {
        try {
          stopCam();
          camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
          const vid = document.getElementById('ai-cam-vid');
          const img = document.getElementById('ai-preview-img');
          const ph = document.getElementById('ai-empty-ph');
          const capBtn = document.getElementById('ai-cap-btn');
          const stopBtn = document.getElementById('ai-stopcam-btn');
          const clrBtn = document.getElementById('ai-clear-btn');
          if (img) img.style.display = 'none';
          if (ph) ph.style.display = 'none';
          if (clrBtn) clrBtn.style.display = 'none';
          if (vid) {
            vid.srcObject = camStream;
            vid.style.display = 'block';
            await vid.play();
          }
          if (capBtn) capBtn.style.display = 'inline-block';
          if (stopBtn) stopBtn.style.display = 'inline-block';
        } catch (e) {
          alert('Camera permission denied or unavailable on this device. Please upload an image file instead.');
        }
      },
      stopCamera: () => {
        stopCam();
        const vid = document.getElementById('ai-cam-vid');
        const ph = document.getElementById('ai-empty-ph');
        const capBtn = document.getElementById('ai-cap-btn');
        const stopBtn = document.getElementById('ai-stopcam-btn');
        if (vid) vid.style.display = 'none';
        if (capBtn) capBtn.style.display = 'none';
        if (stopBtn) stopBtn.style.display = 'none';
        if (ph) ph.style.display = 'flex';
      },
      captureCam: () => {
        const vid = document.getElementById('ai-cam-vid');
        const img = document.getElementById('ai-preview-img');
        if (!vid || !vid.videoWidth) return;
        const cv = document.createElement('canvas');
        cv.width = vid.videoWidth; cv.height = vid.videoHeight;
        cv.getContext('2d').drawImage(vid, 0, 0);
        stopCam();
        vid.style.display = 'none';
        const capBtn = document.getElementById('ai-cap-btn');
        const stopBtn = document.getElementById('ai-stopcam-btn');
        const clrBtn = document.getElementById('ai-clear-btn');
        if (capBtn) capBtn.style.display = 'none';
        if (stopBtn) stopBtn.style.display = 'none';
        if (clrBtn) clrBtn.style.display = 'inline-block';
        if (img) {
          img.style.display = 'block';
          img.onload = () => runClassification(img);
          img.src = cv.toDataURL('image/jpeg', 0.92);
        }
      },
      resetScanner: () => {
        stopCam();
        const vid = document.getElementById('ai-cam-vid');
        const img = document.getElementById('ai-preview-img');
        const ph = document.getElementById('ai-empty-ph');
        const clrBtn = document.getElementById('ai-clear-btn');
        const capBtn = document.getElementById('ai-cap-btn');
        const stopBtn = document.getElementById('ai-stopcam-btn');
        if (vid) vid.style.display = 'none';
        if (img) { img.style.display = 'none'; img.removeAttribute('src'); }
        if (clrBtn) clrBtn.style.display = 'none';
        if (capBtn) capBtn.style.display = 'none';
        if (stopBtn) stopBtn.style.display = 'none';
        if (ph) ph.style.display = 'flex';
        showEmptyResult();
      },
      jump: (id) => {
        stopCam();
        window.cur = id;
        try { cur = id; } catch (e) {}
        if (typeof window.applyTheme === 'function') window.applyTheme(id);
        if (typeof window.go === 'function') window.go('Overview');
      }
    };

    setTimeout(() => {
      ensureModel()
        .then(() => setStatus('✅ MobileNetV2 CNN Ready (Edge AI)', true))
        .catch(() => setStatus('⚠️ Offline: Connect to load CNN weights', false));
    }, 50);

    return `
      <div style="max-width:960px;margin:0 auto;padding-bottom:28px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <h2 style="margin:0;color:var(--ink);">🤖 AI Festival Object &amp; Heritage Scanner</h2>
            <small style="color:var(--mut);">Powered by <b>TensorFlow.js + MobileNetV2 CNN</b> — upload or capture any image for live classification.</small>
          </div>
          <span id="ai-model-status" style="background:#fef3c7;color:#92400e;border:1.5px solid #f59e0b;border-radius:999px;padding:5px 12px;font-size:0.78rem;font-weight:800;">⏳ Loading MobileNetV2 CNN...</span>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;align-items:start;">
          <div style="background:#ffffff;border:2px solid #d97706;border-radius:18px;padding:14px;box-shadow:0 8px 22px rgba(146,64,14,0.1);">
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:12px;">
              <label style="background:#b45309;color:#ffffff;border-radius:999px;padding:8px 16px;font-weight:800;font-size:0.84rem;cursor:pointer;">
                📁 Upload Photo <input type="file" accept="image/*" onchange="window._aiScan.onFile(this)" style="display:none;">
              </label>
              <button type="button" onclick="window._aiScan.startCam()" style="background:#1e1b4b;color:#ffffff;border:none;border-radius:999px;padding:8px 16px;font-weight:800;font-size:0.84rem;cursor:pointer;">📷 Open Camera</button>
              <button type="button" id="ai-cap-btn" onclick="window._aiScan.captureCam()" style="display:none;background:#16a34a;color:#ffffff;border:none;border-radius:999px;padding:8px 16px;font-weight:800;font-size:0.84rem;cursor:pointer;">📸 Capture &amp; Identify</button>
              <button type="button" id="ai-stopcam-btn" onclick="window._aiScan.stopCamera()" style="display:none;background:#dc2626;color:#ffffff;border:none;border-radius:999px;padding:8px 14px;font-weight:800;font-size:0.82rem;cursor:pointer;">⏹ Stop</button>
              <button type="button" id="ai-clear-btn" onclick="window._aiScan.resetScanner()" style="display:none;background:#fffbeb;color:#78350f;border:1.5px solid #d97706;border-radius:999px;padding:7px 14px;font-weight:800;font-size:0.82rem;cursor:pointer;">🔄 Clear</button>
            </div>

            <div ondragover="event.preventDefault()" ondrop="window._aiScan.onDrop(event)" style="width:100%;min-height:260px;background:#fffbeb;border:2px dashed #d97706;border-radius:14px;display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative;">
              <div id="ai-empty-ph" style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;color:#78350f;">
                <div style="font-size:2.6rem;">📷</div>
                <div style="font-weight:800;font-size:0.95rem;color:#451a03;margin-top:6px;">No Image Selected</div>
                <div style="font-size:0.8rem;margin-top:4px;">Drag &amp; drop a photo here, click <b>Upload Photo</b>, or use <b>Open Camera</b>.</div>
              </div>
              <video id="ai-cam-vid" playsinline muted style="display:none;width:100%;max-height:280px;object-fit:cover;"></video>
              <img id="ai-preview-img" alt="Uploaded or captured preview" style="display:none;width:100%;max-height:280px;object-fit:contain;">
            </div>
          </div>

          <div id="ai-results-box" style="background:#ffffff;border:2px solid #d97706;border-radius:18px;padding:16px;box-shadow:0 8px 22px rgba(146,64,14,0.1);min-height:260px;">
            <div style="text-align:center;padding:36px 14px;color:#78350f;">
              <div style="font-size:2.4rem;">🧠</div>
              <h3 style="margin:8px 0 4px;color:#451a03;">Awaiting Image Input</h3>
              <p style="margin:0;font-size:0.86rem;line-height:1.5;">Upload any photo or capture a live frame from your camera. MobileNetV2 will classify the image in real time and display the Top-3 predictions.</p>
            </div>
          </div>
        </div>
      </div>
    `;
  };
})();
