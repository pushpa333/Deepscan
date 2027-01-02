# DeepScan — Deepfake Detection Studio

An intelligent media analysis platform designed to detect potential deepfake images and videos through AI-powered analysis. DeepScan provides an interactive interface for uploading media, viewing detection results, and managing scan history.

## Overview

DeepScan is a web-based deepfake detection platform that provides a streamlined experience for analyzing digital media. It combines a responsive frontend with a Node.js backend API to support media uploads, scan processing, and result management.

The platform is designed with a clean interface, interactive scanning experience, and structured detection reports.

## Features

- **Media Upload:** Upload images and videos for analysis.
- **Interactive Scanning:** Animated scanning interface with processing feedback.
- **Detection Results:** Displays verdicts, confidence scores, summaries, and analysis signals.
- **Scan History:** View previously processed media analysis records.
- **History Management:** Delete individual scan records or clear the complete history.
- **Responsive Interface:** Modern UI built with Tailwind CSS.
- **API Integration:** REST API powered by Node.js and Express.
- **Demo Mode:** Local browser-based fallback using localStorage when the backend is unavailable.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | HTML5, JavaScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| File Uploads | Multer |
| Storage (Demo Mode) | Browser localStorage |
| API Communication | REST API |

## Project Structure

```text
deepscan/
├── frontend/
│   ├── index.html
│   └── app.js
│
├── backend/
│   ├── package.json
│   └── server.js
│
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- A modern web browser

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/your-username/deepscan.git
```

**2. Navigate to the project directory**

```bash
cd deepscan
```

**3. Install backend dependencies**

```bash
cd backend
npm install
```

**4. Start the backend server**

```bash
npm start
```

**5. Open the application**

Visit:

```text
http://localhost:3000
```

## API Documentation

The backend provides the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check backend service status |
| POST | `/api/scan` | Upload and analyze media |
| GET | `/api/history` | Retrieve scan history |
| DELETE | `/api/history/:id` | Delete a specific scan record |
| DELETE | `/api/history` | Clear all scan records |

### Scan Request

The `/api/scan` endpoint supports:

- `multipart/form-data` with a `media` file field.
- JSON preset payloads for demonstration purposes.

### Detection Response

The API returns structured detection information, including:

- `verdict` — Detection classification.
- `score` — Confidence score.
- `label` — Result classification label.
- `headline` — Detection result heading.
- `summary` — Analysis summary.
- `pillText` — Result status indicator.
- `signals` — Supporting analysis signals.

## Application Modes

DeepScan supports two operating modes:

**1. Full-Stack Mode**

When the Express backend is running, the frontend communicates with the REST API for scan processing and history management.

**2. Local Demo Mode**

When the frontend is opened directly in a browser without the backend, it uses browser localStorage for demonstration purposes.

## Machine Learning Integration

The backend is structured to support integration with an external deepfake detection service built using technologies such as:

- Python
- FastAPI
- PyTorch
- ONNX Runtime

The `analyzeMedia()` helper in `backend/server.js` can be replaced with an actual machine learning inference service while maintaining the existing response structure expected by the frontend.

## Important Disclaimer

The default implementation uses simulated detection scores for demonstration purposes. It does not perform genuine AI-based deepfake detection.

Detection results from the demo implementation must not be considered reliable evidence of media authenticity.

Actual deepfake detection requires integration with a trained and validated machine learning model.

## Future Enhancements

- Integration with trained deepfake detection models.
- Improved image and video analysis.
- Frame-level video inspection.
- Enhanced detection reporting.
- Model performance evaluation and optimization.

## License

This project is available under the MIT License. See the `LICENSE` file for details, if included in the repository.

---

**DeepScan — Explore. Analyze. Detect.**
