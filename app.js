(function () {
  'use strict';

  const STORAGE_KEY = 'deepscan_history_v2';
  const MAX_FILE_BYTES = 50 * 1024 * 1024;
  const GAUGE_CIRCUMFERENCE = 314.16;

  // Automatically uses backend API when served via Express (http/https on same origin).
  const API_BASE = window.location.protocol.startsWith('http') ? '/api' : null;
  let backendConnected = false;

  const el = (id) => document.getElementById(id);

  const mobileMenuBtn = el('mobileMenuBtn');
  const mobileMenu = el('mobileMenu');
  const navHistoryCountBtn = el('navHistoryCountBtn');
  const navScanCount = el('navScanCount');
  const heroLaunchBtn = el('heroLaunchBtn');
  const heroDemoBtn = el('heroDemoBtn');

  const statTotal = el('statTotal');
  const statReal = el('statReal');
  const statFake = el('statFake');
  const statMode = el('statMode');
  const modeBadge = el('modeBadge');

  const stateUpload = el('stateUpload');
  const stateWorkspace = el('stateWorkspace');
  const fileInput = el('fileInput');
  const dropZone = el('dropZone');
  const uploadError = el('uploadError');

  const mediaPreviewImg = el('mediaPreviewImg');
  const mediaPreviewVid = el('mediaPreviewVid');
  const scanOverlay = el('scanOverlay');
  const fileNameLabel = el('fileNameLabel');
  const fileMetaLabel = el('fileMetaLabel');
  const changeFileBtn = el('changeFileBtn');

  const panelReady = el('panelReady');
  const panelScanning = el('panelScanning');
  const panelResult = el('panelResult');
  const runScanBtn = el('runScanBtn');
  const scanPercentLabel = el('scanPercentLabel');
  const scanProgressBar = el('scanProgressBar');
  const scanStepsList = el('scanStepsList');

  const gaugeRing = el('gaugeRing');
  const gaugePercent = el('gaugePercent');
  const gaugeLabel = el('gaugeLabel');
  const resultVerdictPill = el('resultVerdictPill');
  const resultHeadline = el('resultHeadline');
  const resultSummary = el('resultSummary');
  const breakdownContainer = el('breakdownContainer');
  const downloadReportBtn = el('downloadReportBtn');
  const scanAnotherBtn = el('scanAnotherBtn');

  const filterPills = el('filterPills');
  const clearHistoryBtn = el('clearHistoryBtn');
  const historyEmptyState = el('historyEmptyState');
  const historyList = el('historyList');

  const confirmModal = el('confirmModal');
  const cancelClearBtn = el('cancelClearBtn');
  const confirmClearBtn = el('confirmClearBtn');
  const toastContainer = el('toastContainer');

  let currentMedia = null;
  let currentResult = null;
  let currentFilter = 'all';
  let scanIntervalId = null;
  let objectUrlToRevoke = null;
  let history = loadLocalHistory();

  function makeSampleSvg(preset) {
    if (preset === 'real') {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
          <defs>
            <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#0f172a"/><stop offset="55%" stop-color="#134e4a"/><stop offset="100%" stop-color="#064e3b"/>
            </linearGradient>
          </defs>
          <rect width="640" height="420" fill="url(#bg)"/>
          <circle cx="320" cy="158" r="62" fill="#e2e8f0" fill-opacity="0.9"/>
          <path d="M210 355c12-78 62-116 110-116s98 38 110 116" fill="#cbd5e1" fill-opacity="0.88"/>
          <circle cx="298" cy="152" r="5" fill="#0f172a"/><circle cx="342" cy="152" r="5" fill="#0f172a"/>
          <path d="M298 182c12 10 32 10 44 0" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
          <rect x="24" y="24" width="166" height="32" rx="16" fill="#064e3b" fill-opacity="0.78" stroke="#34d399" stroke-opacity="0.5"/>
          <circle cx="42" cy="40" r="4.5" fill="#34d399"/>
          <text x="55" y="45" fill="#ecfdf5" font-family="Inter,Arial,sans-serif" font-size="12" font-weight="700">SAMPLE: PORTRAIT</text>
          <text x="320" y="392" text-anchor="middle" fill="#a7f3d0" font-family="monospace" font-size="12" opacity="0.85">Natural lighting &amp; consistent texture</text>
        </svg>`
      )}`;
    }
    if (preset === 'fake') {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
          <defs>
            <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#1e1b4b"/><stop offset="55%" stop-color="#4c0519"/><stop offset="100%" stop-color="#0f172a"/>
            </linearGradient>
          </defs>
          <rect width="640" height="420" fill="url(#bg2)"/>
          <circle cx="316" cy="158" r="62" fill="#fecdd3" fill-opacity="0.85"/>
          <rect x="256" y="102" width="128" height="114" rx="14" fill="none" stroke="#fb7185" stroke-width="2.5" stroke-dasharray="8 6"/>
          <path d="M210 355c12-78 62-116 110-116s98 38 110 116" fill="#94a3b8" fill-opacity="0.72"/>
          <rect x="292" y="148" width="14" height="7" rx="3" fill="#0f172a"/><rect x="336" y="146" width="14" height="9" rx="3" fill="#0f172a"/>
          <path d="M294 185c16-4 32 4 48-2" fill="none" stroke="#0f172a" stroke-width="3.5" stroke-linecap="round"/>
          <rect x="24" y="24" width="186" height="32" rx="16" fill="#881337" fill-opacity="0.78" stroke="#fb7185" stroke-opacity="0.6"/>
          <circle cx="42" cy="40" r="4.5" fill="#fb7185"/>
          <text x="55" y="45" fill="#ffe4e6" font-family="Inter,Arial,sans-serif" font-size="12" font-weight="700">SAMPLE: EDITED FACE</text>
          <text x="320" y="392" text-anchor="middle" fill="#fecdd3" font-family="monospace" font-size="12" opacity="0.85">Synthetic seam &amp; boundary mismatch</text>
        </svg>`
      )}`;
    }
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">
        <defs>
          <linearGradient id="bg3" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#090d16"/><stop offset="50%" stop-color="#451a03"/><stop offset="100%" stop-color="#0f172a"/>
          </linearGradient>
        </defs>
        <rect width="640" height="420" fill="url(#bg3)"/>
        <circle cx="320" cy="158" r="56" fill="#94a3b8" fill-opacity="0.48"/>
        <path d="M210 355c12-78 62-116 110-116s98 38 110 116" fill="#475569" fill-opacity="0.58"/>
        <rect x="24" y="24" width="182" height="32" rx="16" fill="#78350f" fill-opacity="0.8" stroke="#fbbf24" stroke-opacity="0.6"/>
        <circle cx="42" cy="40" r="4.5" fill="#fbbf24"/>
        <text x="55" y="45" fill="#fef3c7" font-family="Inter,Arial,sans-serif" font-size="12" font-weight="700">SAMPLE: LOW LIGHT</text>
        <text x="320" y="392" text-anchor="middle" fill="#fde68a" font-family="monospace" font-size="12" opacity="0.85">High noise &amp; compressed shadow detail</text>
      </svg>`
    )}`;
  }

  const SAMPLES = {
    real: { name: 'studio_portrait_real.png', meta: 'PNG · 1.4 MB · Demo Preset', kind: 'image', preset: 'real', src: makeSampleSvg('real'), size: 1468006, file: null },
    fake: { name: 'swapped_face_edit.png', meta: 'PNG · 2.1 MB · Demo Preset', kind: 'image', preset: 'fake', src: makeSampleSvg('fake'), size: 2202009, file: null },
    unsure: { name: 'low_light_frame.jpg', meta: 'JPG · 840 KB · Demo Preset', kind: 'image', preset: 'unsure', src: makeSampleSvg('unsure'), size: 860160, file: null }
  };

  function loadLocalHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }

  async function detectBackend() {
    if (!API_BASE) return;
    try {
      const res = await fetch(`${API_BASE}/health`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.status === 'ok') {
        backendConnected = true;
        if (statMode) statMode.textContent = 'API Live';
        if (modeBadge) {
          modeBadge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span>Connected to Node/Express backend (simulated scorer)</span>`;
        }
        const histRes = await fetch(`${API_BASE}/history`);
        if (histRes.ok) {
          const serverHistory = await histRes.json();
          if (Array.isArray(serverHistory)) {
            history = serverHistory;
            renderHistory();
          }
        }
      }
    } catch {
      backendConnected = false;
    }
  }

  function formatBytes(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function showToast(message, tone = 'info') {
    const colors = {
      info: 'border-cyan-500/40 bg-[#0b1224]/95 text-cyan-100',
      success: 'border-emerald-500/40 bg-[#071a16]/95 text-emerald-100',
      error: 'border-rose-500/40 bg-[#1f0b12]/95 text-rose-100'
    };
    const dot = { info: 'bg-cyan-400', success: 'bg-emerald-400', error: 'bg-rose-400' };
    const toast = document.createElement('div');
    toast.className = `toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl backdrop-blur-md ${colors[tone] || colors.info}`;
    toast.innerHTML = `<span class="w-2 h-2 rounded-full shrink-0 ${dot[tone] || dot.info}"></span><span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  function attachRipples(root = document) {
    root.querySelectorAll('.btn-glow-primary, .btn-glass').forEach((btn) => {
      if (btn.dataset.rippleBound) return;
      btn.dataset.rippleBound = '1';
      btn.addEventListener('click', (e) => {
        const rect = btn.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const ripple = document.createElement('span');
        ripple.className = 'ripple-el';
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
        ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 580);
      });
    });
  }

  function buildLocalResult(media) {
    let verdict, score, signals;
    if (media.preset === 'real') {
      verdict = 'real';
      score = 92;
      signals = [
        { label: 'Lighting Consistency', value: 94 },
        { label: 'Edge & Boundary Sharpness', value: 91 },
        { label: 'Skin & Surface Texture', value: 89 },
        { label: 'Compression Integrity', value: 93 }
      ];
    } else if (media.preset === 'fake') {
      verdict = 'fake';
      score = 87;
      signals = [
        { label: 'Synthetic Seam Artifacts', value: 90 },
        { label: 'Facial Boundary Drift', value: 88 },
        { label: 'Over-Smoothed Texture', value: 84 },
        { label: 'Lighting Direction Mismatch', value: 85 }
      ];
    } else if (media.preset === 'unsure') {
      verdict = 'unsure';
      score = 54;
      signals = [
        { label: 'Lighting Clarity', value: 46 },
        { label: 'Edge Sharpness', value: 58 },
        { label: 'Texture Detail', value: 51 },
        { label: 'Frame Signal Quality', value: 60 }
      ];
    } else {
      const h = hashString(`${media.name}|${media.size || 0}|${media.kind}`);
      const bucket = h % 3;
      const jitter = (n) => ((h >> n) % 14) - 6;
      if (bucket === 0) {
        verdict = 'real';
        score = Math.min(96, Math.max(76, 86 + jitter(2)));
        signals = [
          { label: 'Lighting Consistency', value: Math.min(98, Math.max(72, score + jitter(4))) },
          { label: 'Edge & Boundary Sharpness', value: Math.min(98, Math.max(70, score + jitter(6))) },
          { label: 'Texture Naturalness', value: Math.min(97, Math.max(68, score + jitter(8))) },
          { label: 'Compression Integrity', value: Math.min(97, Math.max(70, score + jitter(10))) }
        ];
      } else if (bucket === 1) {
        verdict = 'fake';
        score = Math.min(94, Math.max(72, 83 + jitter(2)));
        signals = [
          { label: 'Synthetic Seam Artifacts', value: Math.min(97, Math.max(68, score + jitter(4))) },
          { label: 'Boundary Blending Anomaly', value: Math.min(96, Math.max(66, score + jitter(6))) },
          { label: 'Texture Over-Smoothing', value: Math.min(95, Math.max(64, score + jitter(8))) },
          { label: 'Lighting Direction Drift', value: Math.min(95, Math.max(65, score + jitter(10))) }
        ];
      } else {
        verdict = 'unsure';
        score = Math.min(64, Math.max(44, 54 + jitter(2)));
        signals = [
          { label: 'Lighting Clarity', value: Math.min(72, Math.max(36, score + jitter(4))) },
          { label: 'Edge Sharpness', value: Math.min(72, Math.max(38, score + jitter(6))) },
          { label: 'Texture Detail', value: Math.min(70, Math.max(35, score + jitter(8))) },
          { label: 'Frame Signal Quality', value: Math.min(74, Math.max(40, score + jitter(10))) }
        ];
      }
    }

    const copy = {
      real: { label: 'Real', headline: 'Looks Authentic', summary: 'No strong editing or synthesis anomalies were flagged in this check.', pillText: 'Likely Authentic' },
      fake: { label: 'Fake', headline: 'Manipulation Detected', summary: 'Multiple boundary, texture, and lighting irregularities were flagged in this check.', pillText: 'High Manipulation Risk' },
      unsure: { label: 'Not Sure', headline: 'Inconclusive Result', summary: 'Low clarity or mixed visual cues prevented a confident verdict in this check.', pillText: 'Needs Review' }
    }[verdict];

    return {
      id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      fileName: media.name,
      fileMeta: media.meta,
      kind: media.kind,
      verdict,
      score,
      ...copy,
      signals
    };
  }

  function updateStats() {
    const total = history.length;
    statTotal.textContent = String(total);
    statReal.textContent = String(history.filter((r) => r.verdict === 'real').length);
    statFake.textContent = String(history.filter((r) => r.verdict === 'fake').length);
    navScanCount.textContent = `${total} ${total === 1 ? 'Scan' : 'Scans'}`;
  }

  function verdictTheme(verdict) {
    if (verdict === 'real') return { stroke: '#10b981', text: 'text-emerald-400', pill: 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-300', bar: 'from-emerald-500 to-teal-400', dot: 'bg-emerald-400' };
    if (verdict === 'fake') return { stroke: '#f43f5e', text: 'text-rose-400', pill: 'bg-rose-500/15 border border-rose-500/35 text-rose-300', bar: 'from-rose-500 to-orange-400', dot: 'bg-rose-400' };
    return { stroke: '#f59e0b', text: 'text-amber-400', pill: 'bg-amber-500/15 border border-amber-500/35 text-amber-300', bar: 'from-amber-500 to-yellow-400', dot: 'bg-amber-400' };
  }

  function formatTime(iso) {
    try {
      return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function renderHistory() {
    updateStats();
    const filtered = currentFilter === 'all' ? history : history.filter((item) => item.verdict === currentFilter);
    if (filtered.length === 0) {
      historyEmptyState.classList.remove('hidden');
      historyList.classList.add('hidden');
      historyList.innerHTML = '';
      historyEmptyState.querySelector('p').textContent = currentFilter === 'all'
        ? 'No scans recorded yet'
        : `No "${currentFilter === 'unsure' ? 'Not Sure' : currentFilter}" scans found`;
      return;
    }

    historyEmptyState.classList.add('hidden');
    historyList.classList.remove('hidden');
    historyList.innerHTML = filtered.map((item) => {
      const theme = verdictTheme(item.verdict);
      return `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-colors">
          <div class="min-w-0 flex items-center gap-3.5">
            <div class="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
              <span class="font-mono-tech text-[10px] font-bold uppercase text-cyan-300">${item.kind === 'video' ? 'MP4' : 'IMG'}</span>
            </div>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-white truncate">${escapeHtml(item.fileName)}</p>
              <p class="font-mono-tech text-[11px] text-slate-400 mt-0.5">${escapeHtml(formatTime(item.timestamp))} &middot; ${escapeHtml(item.fileMeta || '')}</p>
            </div>
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${theme.pill}">
              <span class="w-1.5 h-1.5 rounded-full ${theme.dot}"></span>
              <span>${escapeHtml(item.label)} &middot; ${item.score}%</span>
            </span>
            <button type="button" data-action="view" data-id="${escapeHtml(item.id)}" class="btn-glass px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer">Report</button>
            <button type="button" data-action="delete" data-id="${escapeHtml(item.id)}" aria-label="Delete scan record" class="btn-danger-soft w-8 h-8 rounded-lg inline-flex items-center justify-center cursor-pointer">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            </button>
          </div>
        </div>
      `;
    }).join('');
    attachRipples(historyList);
  }

  function clearScanTimer() {
    if (scanIntervalId !== null) {
      clearInterval(scanIntervalId);
      scanIntervalId = null;
    }
  }

  function revokeObjectUrl() {
    if (objectUrlToRevoke) {
      URL.revokeObjectURL(objectUrlToRevoke);
      objectUrlToRevoke = null;
    }
  }

  function showError(msg) {
    uploadError.textContent = msg;
    uploadError.classList.remove('hidden');
    showToast(msg, 'error');
  }

  function clearError() {
    uploadError.textContent = '';
    uploadError.classList.add('hidden');
  }

  function resetToUpload() {
    clearScanTimer();
    revokeObjectUrl();
    currentMedia = null;
    currentResult = null;
    fileInput.value = '';
    mediaPreviewImg.src = '';
    mediaPreviewVid.src = '';
    mediaPreviewImg.classList.add('hidden');
    mediaPreviewVid.classList.add('hidden');
    scanOverlay.classList.add('hidden');
    stateWorkspace.classList.add('hidden');
    stateUpload.classList.remove('hidden');
    panelReady.classList.remove('hidden');
    panelScanning.classList.add('hidden');
    panelResult.classList.add('hidden');
    clearError();
  }

  function loadMediaIntoWorkspace(media) {
    clearScanTimer();
    clearError();
    currentMedia = media;
    currentResult = null;

    if (media.kind === 'video') {
      mediaPreviewImg.classList.add('hidden');
      mediaPreviewVid.src = media.src;
      mediaPreviewVid.classList.remove('hidden');
    } else {
      mediaPreviewVid.pause();
      mediaPreviewVid.classList.add('hidden');
      mediaPreviewImg.src = media.src;
      mediaPreviewImg.classList.remove('hidden');
    }

    fileNameLabel.textContent = media.name;
    fileMetaLabel.textContent = media.meta;
    scanOverlay.classList.add('hidden');
    stateUpload.classList.add('hidden');
    stateWorkspace.classList.remove('hidden');
    panelReady.classList.remove('hidden');
    panelScanning.classList.add('hidden');
    panelResult.classList.add('hidden');
    el('scanner').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleFile(file) {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'mp4'].includes(ext)) {
      showError('Unsupported format. Please upload a JPG, PNG, or MP4 file.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      showError('File is too large. Please choose a file under 50 MB.');
      return;
    }

    revokeObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlToRevoke = url;
    loadMediaIntoWorkspace({
      name: file.name,
      size: file.size,
      meta: `${ext.toUpperCase()} · ${formatBytes(file.size)}`,
      kind: ext === 'mp4' || file.type === 'video/mp4' ? 'video' : 'image',
      src: url,
      preset: null,
      file
    });
  }

  function resetStepStyles() {
    scanStepsList.querySelectorAll('li').forEach((li) => {
      li.className = 'flex items-center gap-2.5 text-slate-400';
      const dot = li.querySelector('.step-dot');
      if (dot) dot.className = 'step-dot w-2 h-2 rounded-full bg-slate-600 shrink-0';
    });
  }

  function updateStepProgress(pct) {
    const activeIdx = pct < 25 ? 0 : pct < 55 ? 1 : pct < 82 ? 2 : 3;
    scanStepsList.querySelectorAll('li').forEach((li, idx) => {
      const dot = li.querySelector('.step-dot');
      if (idx < activeIdx || pct >= 100) {
        li.className = 'flex items-center gap-2.5 text-emerald-300';
        if (dot) dot.className = 'step-dot w-2 h-2 rounded-full bg-emerald-400 shrink-0';
      } else if (idx === activeIdx) {
        li.className = 'flex items-center gap-2.5 text-cyan-200 font-medium';
        if (dot) dot.className = 'step-dot w-2 h-2 rounded-full bg-cyan-400 pulse-dot shrink-0';
      } else {
        li.className = 'flex items-center gap-2.5 text-slate-500';
        if (dot) dot.className = 'step-dot w-2 h-2 rounded-full bg-slate-600 shrink-0';
      }
    });
  }

  function renderResult(result, saveLocal = true) {
    currentResult = result;
    const theme = verdictTheme(result.verdict);
    scanOverlay.classList.add('hidden');
    panelReady.classList.add('hidden');
    panelScanning.classList.add('hidden');
    panelResult.classList.remove('hidden');

    gaugeRing.setAttribute('stroke', theme.stroke);
    gaugeRing.style.strokeDashoffset = String(GAUGE_CIRCUMFERENCE);
    gaugeLabel.textContent = result.label;
    gaugeLabel.className = `text-[11px] font-bold uppercase tracking-wider ${theme.text}`;
    gaugePercent.textContent = `${result.score}%`;

    resultVerdictPill.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-2 ${theme.pill}`;
    resultVerdictPill.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${theme.dot}"></span><span>${escapeHtml(result.pillText)}</span>`;
    resultHeadline.textContent = result.headline;
    resultSummary.textContent = result.summary;

    breakdownContainer.innerHTML = result.signals.map((sig) => `
      <div class="space-y-1.5">
        <div class="flex items-center justify-between text-xs">
          <span class="text-slate-300 font-medium">${escapeHtml(sig.label)}</span>
          <span class="font-mono-tech font-semibold text-white">${sig.value}%</span>
        </div>
        <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div class="bar-fill h-full rounded-full bg-gradient-to-r ${theme.bar}" style="width: 0%;" data-target-width="${sig.value}%"></div>
        </div>
      </div>
    `).join('');

    requestAnimationFrame(() => {
      gaugeRing.style.strokeDashoffset = String(GAUGE_CIRCUMFERENCE * (1 - result.score / 100));
      breakdownContainer.querySelectorAll('.bar-fill').forEach((bar) => {
        bar.style.width = bar.dataset.targetWidth || '0%';
      });
    });

    history.unshift(result);
    if (saveLocal) saveLocalHistory();
    renderHistory();
    showToast(`Scan complete: ${result.label} (${result.score}%)`, result.verdict === 'fake' ? 'error' : result.verdict === 'real' ? 'success' : 'info');
  }

  async function requestScanResult(media) {
    if (backendConnected && API_BASE) {
      try {
        if (media.file) {
          const form = new FormData();
          form.append('media', media.file);
          const res = await fetch(`${API_BASE}/scan`, { method: 'POST', body: form });
          if (res.ok) return await res.json();
        } else {
          const res = await fetch(`${API_BASE}/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileName: media.name, fileMeta: media.meta, kind: media.kind, size: media.size, preset: media.preset })
          });
          if (res.ok) return await res.json();
        }
      } catch {
        // Fall through to local demo result
      }
    }
    return buildLocalResult(media);
  }

  function startScan() {
    if (!currentMedia) return;
    clearScanTimer();
    panelReady.classList.add('hidden');
    panelResult.classList.add('hidden');
    panelScanning.classList.remove('hidden');
    scanOverlay.classList.remove('hidden');

    resetStepStyles();
    let progress = 0;
    scanPercentLabel.textContent = '0%';
    scanProgressBar.style.width = '0%';
    const resultPromise = requestScanResult(currentMedia);

    scanIntervalId = setInterval(() => {
      progress = Math.min(100, progress + Math.floor(Math.random() * 11) + 7);
      scanPercentLabel.textContent = `${progress}%`;
      scanProgressBar.style.width = `${progress}%`;
      updateStepProgress(progress);

      if (progress >= 100) {
        clearScanTimer();
        resultPromise.then((res) => {
          setTimeout(() => renderResult(res, !backendConnected), 240);
        });
      }
    }, 160);
  }

  function downloadReport(res) {
    if (!res) return;
    const lines = [
      'DeepScan — Deepfake Detection Studio (v2.0 Report)',
      '==================================================',
      `File Name : ${res.fileName}`,
      `File Info : ${res.fileMeta}`,
      `Timestamp : ${formatTime(res.timestamp)}`,
      `Verdict   : ${res.label} (${res.pillText})`,
      `Score     : ${res.score}%`,
      '',
      'Summary:',
      res.summary,
      '',
      'Visual Check Breakdown:',
      ...res.signals.map((s) => `  - ${s.label}: ${s.value}%`),
      '',
      `Source    : ${backendConnected ? 'Node/Express backend (simulated scorer)' : 'Local browser demo mode'}`
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deepscan_report_${res.fileName.replace(/[^a-z0-9._-]+/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    showToast('Report downloaded', 'success');
  }

  // Event listeners
  mobileMenuBtn.addEventListener('click', () => {
    const isHidden = mobileMenu.classList.toggle('hidden');
    mobileMenuBtn.setAttribute('aria-expanded', String(!isHidden));
  });
  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      mobileMenu.classList.add('hidden');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    });
  });

  navHistoryCountBtn.addEventListener('click', () => el('history').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  heroLaunchBtn.addEventListener('click', () => el('scanner').scrollIntoView({ behavior: 'smooth', block: 'start' }));
  heroDemoBtn.addEventListener('click', () => {
    loadMediaIntoWorkspace(SAMPLES.fake);
    startScan();
  });

  dropZone.addEventListener('click', () => fileInput.click());
  dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  fileInput.addEventListener('change', (e) => handleFile(e.target.files && e.target.files[0]));

  ['dragenter', 'dragover'].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    dropZone.addEventListener(evt, (e) => { e.preventDefault(); dropZone.classList.remove('drag-over'); });
  });
  dropZone.addEventListener('drop', (e) => handleFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]));

  document.querySelectorAll('.sample-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (SAMPLES[btn.dataset.sample]) loadMediaIntoWorkspace(SAMPLES[btn.dataset.sample]);
    });
  });

  changeFileBtn.addEventListener('click', resetToUpload);
  scanAnotherBtn.addEventListener('click', resetToUpload);
  runScanBtn.addEventListener('click', startScan);
  downloadReportBtn.addEventListener('click', () => downloadReport(currentResult));

  filterPills.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    currentFilter = btn.dataset.filter;
    filterPills.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === btn));
    renderHistory();
  });

  historyList.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const item = history.find((r) => r.id === id);
    if (!item) return;

    if (btn.dataset.action === 'delete') {
      history = history.filter((r) => r.id !== id);
      if (backendConnected && API_BASE) {
        try { await fetch(`${API_BASE}/history/${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch {}
      } else {
        saveLocalHistory();
      }
      renderHistory();
      showToast('Scan removed from history', 'info');
    } else if (btn.dataset.action === 'view') {
      downloadReport(item);
    }
  });

  clearHistoryBtn.addEventListener('click', () => {
    if (history.length === 0) {
      showToast('History is already empty', 'info');
      return;
    }
    confirmModal.classList.remove('hidden');
  });
  cancelClearBtn.addEventListener('click', () => confirmModal.classList.add('hidden'));
  confirmModal.addEventListener('click', (e) => { if (e.target === confirmModal) confirmModal.classList.add('hidden'); });
  confirmClearBtn.addEventListener('click', async () => {
    history = [];
    if (backendConnected && API_BASE) {
      try { await fetch(`${API_BASE}/history`, { method: 'DELETE' }); } catch {}
    } else {
      saveLocalHistory();
    }
    renderHistory();
    confirmModal.classList.add('hidden');
    showToast('Scan history cleared', 'success');
  });

  const navLinks = document.querySelectorAll('header nav .nav-link');
  const sections = ['scanner', 'how-it-works', 'history', 'about'].map((id) => el(id)).filter(Boolean);
  window.addEventListener('scroll', () => {
    const scrollPos = window.scrollY + 120;
    let activeId = '';
    sections.forEach((sec) => { if (sec.offsetTop <= scrollPos) activeId = sec.id; });
    navLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`));
  }, { passive: true });

  attachRipples();
  renderHistory();
  detectBackend();
})();
