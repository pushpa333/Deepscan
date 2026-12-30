const path = require('path');
const express = require('express');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

// Store uploaded files in memory (up to 50 MB) for demo inspection
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowed = ['.jpg', '.jpeg', '.png', '.mp4'];
    if (!allowed.includes(ext)) {
      return cb(new Error('Unsupported format. Allowed: JPG, PNG, MP4.'));
    }
    cb(null, true);
  }
});

app.use(express.json());
app.use(express.static(FRONTEND_DIR));

// In-memory scan history (replace with SQLite/PostgreSQL/MongoDB in production)
let scanHistory = [];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Simulated media analysis scorer.
 * Replace this function with a call to your Python/PyTorch/ONNX deepfake model.
 */
function analyzeMedia({ fileName, fileMeta, kind, size, preset }) {
  let verdict, score, signals;

  if (preset === 'real') {
    verdict = 'real';
    score = 92;
    signals = [
      { label: 'Lighting Consistency', value: 94 },
      { label: 'Edge & Boundary Sharpness', value: 91 },
      { label: 'Skin & Surface Texture', value: 89 },
      { label: 'Compression Integrity', value: 93 }
    ];
  } else if (preset === 'fake') {
    verdict = 'fake';
    score = 87;
    signals = [
      { label: 'Synthetic Seam Artifacts', value: 90 },
      { label: 'Facial Boundary Drift', value: 88 },
      { label: 'Over-Smoothed Texture', value: 84 },
      { label: 'Lighting Direction Mismatch', value: 85 }
    ];
  } else if (preset === 'unsure') {
    verdict = 'unsure';
    score = 54;
    signals = [
      { label: 'Lighting Clarity', value: 46 },
      { label: 'Edge Sharpness', value: 58 },
      { label: 'Texture Detail', value: 51 },
      { label: 'Frame Signal Quality', value: 60 }
    ];
  } else {
    const h = hashString(`${fileName}|${size || 0}|${kind}`);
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
    fileName,
    fileMeta,
    kind,
    verdict,
    score,
    ...copy,
    signals
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'DeepScan API', mode: 'simulated' });
});

// Scan uploaded file OR sample preset JSON
app.post('/api/scan', upload.single('media'), (req, res) => {
  if (req.file) {
    const ext = path.extname(req.file.originalname).replace('.', '').toUpperCase() || 'FILE';
    const kind = ext === 'MP4' || req.file.mimetype === 'video/mp4' ? 'video' : 'image';
    const result = analyzeMedia({
      fileName: req.file.originalname,
      fileMeta: `${ext} · ${formatBytes(req.file.size)}`,
      kind,
      size: req.file.size,
      preset: null
    });
    scanHistory.unshift(result);
    return res.status(201).json(result);
  }

  const { fileName, fileMeta, kind, size, preset } = req.body || {};
  if (!fileName) {
    return res.status(400).json({ error: 'Provide a media file or sample payload.' });
  }

  const result = analyzeMedia({
    fileName: String(fileName),
    fileMeta: String(fileMeta || 'Demo Preset'),
    kind: kind === 'video' ? 'video' : 'image',
    size: Number(size) || 0,
    preset: preset || null
  });
  scanHistory.unshift(result);
  res.status(201).json(result);
});

// List scan history
app.get('/api/history', (_req, res) => {
  res.json(scanHistory);
});

// Delete a single scan record
app.delete('/api/history/:id', (req, res) => {
  const before = scanHistory.length;
  scanHistory = scanHistory.filter((item) => item.id !== req.params.id);
  if (scanHistory.length === before) {
    return res.status(404).json({ error: 'Scan record not found.' });
  }
  res.json({ deleted: true, id: req.params.id });
});

// Clear all scan history
app.delete('/api/history', (_req, res) => {
  scanHistory = [];
  res.json({ cleared: true });
});

// Serve frontend SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err.message || 'Upload error' });
});

app.listen(PORT, () => {
  console.log(`DeepScan server running at http://localhost:${PORT}`);
});
