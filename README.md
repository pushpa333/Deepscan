# DeepScan — Deepfake Detection Studio (v2.0)

An interactive deepfake detection studio prototype designed for B.Tech CSE final-year demos. It includes a responsive Tailwind CSS frontend and a Node.js/Express backend API.

## Project Structure

```text
deepscan/
├── frontend/
│   ├── index.html   # UI layout, styles, Tailwind CDN
│   └── app.js       # Upload flow, scanning animation, API client & offline fallback
├── backend/
│   ├── package.json # Express & Multer dependencies
│   └── server.js    # REST API (/api/health, /api/scan, /api/history)
└── README.md
```

## Quick Start (Full-Stack Mode)

1. Install backend dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000` in your browser.

The frontend automatically detects `/api/health`. When running through the Express server, scans and history use the REST API (`API Live`). If you open `frontend/index.html` directly without the server, it falls back seamlessly to `localStorage` demo mode (`Local UI`).

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service status check |
| `POST` | `/api/scan` | Accepts `multipart/form-data` (`media` file) or JSON preset payload |
| `GET` | `/api/history` | Returns saved scan records |
| `DELETE` | `/api/history/:id` | Deletes a single scan record |
| `DELETE` | `/api/history` | Clears all scan records |

## Connecting a Real ML Model

In `backend/server.js`, replace the deterministic `analyzeMedia()` helper with a call to your Python/FastAPI, PyTorch, or ONNX deepfake detection service. Return the same JSON shape (`verdict`, `score`, `label`, `headline`, `summary`, `pillText`, and `signals`) to keep the frontend UI working without changes.

> **Note:** Out of the box, scoring is simulated for demonstration purposes only. Do not rely on it for real-world media verification.
