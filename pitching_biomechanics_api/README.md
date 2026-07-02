# Pitching Biomechanics Risk API

A modular FastAPI backend and Vite dashboard that pulls MLB Statcast pitch data, extracts wavelet-based biomechanical features, and scores personalized injury-risk trends relative to each pitcher's early-season baseline.

Built to surface fatigue signatures — release jitter, arm-slot drift, velocity decay, and extension shortening — that often precede UCL and shoulder stress.

---

## Features

- **Statcast ingestion** — Pulls and cleans pitch-by-pitch data via `pybaseball`
- **Rolling pitch memory buffer** — Carries the last *N* pitches per pitch type across outings so short starts (e.g. injury exits) still get analyzed
- **Adaptive DWT** — Daubechies wavelet decomposition with `db4`/`db2` selection and symmetric boundary padding
- **Jitter + drift features** — High-frequency micro-compensation and low-frequency systemic fatigue per channel
- **MAD baselining** — Modified z-scores against each pitcher's own early-season norm (robust to small samples)
- **Dynamic configuration** — All pipeline parameters exposed as API query params via Pydantic `PipelineConfig`
- **React dashboard** — shadcn/ui frontend with risk chart, results table, and live settings panel

---

## Architecture

```
Statcast (pybaseball)
        │
        ▼
 pull_statcast.py          ← clean pitches, drop missing sensor reads
        │
        ▼
 wavelet_features.py       ← rolling buffer + DWT jitter/drift per outing
        │
        ▼
 risk_model.py             ← MAD z-scores + weighted composite risk
        │
        ▼
 FastAPI  /  Vite UI       ← JSON API + interactive dashboard
```

### Risk signals

| Signal | What it captures |
|--------|------------------|
| `release_pos_x_jitter` | Lateral grip / trunk compensation |
| `release_pos_z_jitter` | Slot instability |
| `release_speed_jitter` | Power inconsistency |
| `release_extension_jitter` | Stride micro-variance |
| `release_extension_drift` | Stride shortening over an outing |
| `release_pos_z_drift` | Arm slot dropping lower |
| `release_speed_drift` | Velocity decay (dead arm) |

Status flags: **STABLE** · **WATCH** · **ELEVATED** (based on smoothed 3-outing rolling risk vs configurable thresholds).

---

## Project structure

```
pitching_biomechanics_api/
├── requirements.txt
├── package.json                 # convenience scripts
├── app/
│   ├── main.py                  # FastAPI entry point
│   ├── data/
│   │   └── pull_statcast.py     # Statcast pull + cleaning
│   ├── features/
│   │   └── wavelet_features.py  # DWT feature extraction
│   ├── models/
│   │   └── risk_model.py        # PipelineConfig + risk scoring
│   └── static/                  # legacy HTML fallback
└── frontend/                    # Vite + React + shadcn/ui
    ├── src/
    │   ├── components/          # Dashboard, chart, config panel
    │   ├── lib/api.ts           # API client
    │   └── types/api.ts         # Shared types
    └── dist/                    # production build (served by FastAPI)
```

---

## Prerequisites

- **Python** 3.10+
- **Node.js** 18+ and npm
- Internet access (Statcast data is fetched live from Baseball Savant)

---

## Installation

### Backend

```bash
cd pitching_biomechanics_api
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
```

---

## Running the app

### Option A — Development (hot reload)

Use two terminals:

**Terminal 1 — API (port 8000)**

```bash
cd pitching_biomechanics_api
uvicorn app.main:app --reload --port 8000
```

> Run from the **project root** (`pitching_biomechanics_api/`), not from `app/`.

**Terminal 2 — UI (port 5173)**

```bash
cd pitching_biomechanics_api/frontend
npm run dev
```

Open **http://localhost:5173** — the Vite dev server proxies `/api/*` to the FastAPI backend.

### Option B — Production (single server)

```bash
cd pitching_biomechanics_api/frontend
npm run build

cd ..
uvicorn app.main:app --port 8000
```

Open **http://127.0.0.1:8000** — FastAPI serves the built React app and API from one port.

---

## API reference

### `GET /health`

```json
{ "status": "operational", "model": "DWT-MAD-v1" }
```

### `GET /config`

Returns default `PipelineConfig` values.

### `GET /pitcher/{player_id}/risk`

Full pipeline: fetch → extract features → score risk.

**Required query params**

| Param | Description |
|-------|-------------|
| `start_date` | ISO date, e.g. `2023-04-01` |
| `end_date` | ISO date, e.g. `2023-08-25` |

**Optional pipeline params** (all have defaults — see `PipelineConfig`)

| Param | Default | Description |
|-------|---------|-------------|
| `baseline_outings` | `5` | Early-season outings used as personal baseline |
| `buffer_size` | `15` | Rolling pitch buffer per pitch type |
| `watch_threshold` | `1.50` | Smoothed risk score for WATCH flag |
| `elevated_threshold` | `2.75` | Smoothed risk score for ELEVATED flag |
| `weight_pos_x_jitter` | `0.15` | Feature weight |
| `weight_pos_z_jitter` | `0.15` | Feature weight |
| `weight_speed_jitter` | `0.10` | Feature weight |
| `weight_ext_jitter` | `0.10` | Feature weight |
| `weight_ext_drift` | `0.25` | Feature weight |
| `weight_pos_z_drift` | `0.15` | Feature weight |
| `weight_speed_drift` | `0.10` | Feature weight |

**Example — Shohei Ohtani (2023 injury window)**

```
GET /pitcher/660271/risk?start_date=2023-04-01&end_date=2023-08-25
```

**Example — sensitive thresholds**

```
GET /pitcher/660271/risk?start_date=2023-04-01&end_date=2023-08-25&watch_threshold=1.0
```

**Example — drift-only model**

```
GET /pitcher/660271/risk?start_date=2023-04-01&end_date=2023-08-25&weight_pos_x_jitter=0&weight_pos_z_jitter=0&weight_speed_jitter=0&weight_ext_jitter=0&weight_ext_drift=0.60&weight_pos_z_drift=0.40
```

**Response** — array of outing records:

```json
[
  {
    "game_date": "2023-08-23",
    "pitch_count": 26,
    "raw_risk_score": 2.41,
    "smoothed_risk": 2.18,
    "status_flag": "WATCH"
  }
]
```

If fewer than `baseline_outings + 1` outings exist:

```json
{ "player_id": 660271, "message": "Not enough outings to establish baseline (minimum 6 required)." }
```

Interactive docs: **http://127.0.0.1:8000/docs**

---

## Dashboard

The React frontend includes:

- **Analysis** — player ID, date range, one-click risk run
- **Risk trend chart** — smoothed vs raw scores with threshold reference lines
- **Results table** — per-outing scores with color-coded status badges
- **Pipeline settings** — sliders for all weights and thresholds
- **Quick presets** — Default, Sensitive, Long buffer, Drift-only

Pre-filled example: Ohtani (`660271`), April–August 2023.

---

## Tech stack

| Layer | Stack |
|-------|-------|
| API | FastAPI, Uvicorn, Pydantic |
| Data | pybaseball, pandas, numpy |
| Signal processing | PyWavelets (Daubechies DWT) |
| Statistics | MAD-modified z-scores, rolling smoothing |
| Frontend | Vite, React, TypeScript, Tailwind CSS v4, shadcn/ui, Recharts |

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `ModuleNotFoundError: No module named 'app'` | Run `uvicorn` from `pitching_biomechanics_api/`, not `app/` |
| API offline in dashboard | Start backend on port 8000 before opening the UI |
| First request is slow | Statcast pull is live — initial fetch can take 30–60s |
| `pybaseball==2.2.6` not found | Use `2.2.7` (pinned in `requirements.txt`) |

---

## License

MIT (or your preferred license — update as needed).
