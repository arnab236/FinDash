# FinDash — Financial Data Analysis Dashboard

A three-tier web app for exploring and visualising financial datasets:

```
┌────────────────┐      /api       ┌──────────────────┐    REST    ┌────────────────────────┐
│  React (Vite)  │  ────────────▶  │  Node.js gateway │  ───────▶  │ Python FastAPI engine  │
│  charts + UI   │  ◀────────────  │   (Express)      │  ◀───────  │ pandas / numpy / scipy │
└────────────────┘                 └──────────────────┘            └────────────────────────┘
     :5173                               :4000                              :8000
```

- **Frontend (React + Recharts)** — upload data, browse datasets, and render
  interactive visualisations.
- **Backend gateway (Node.js + Express)** — the single API the browser talks to.
  Handles uploads and proxies every request to the Python engine.
- **Analysis engine (Python + FastAPI)** — does *all* the data analysis with
  pandas / numpy / scipy.

## Features

| Tab | What it does |
|-----|--------------|
| **Overview** | Row/column counts, per-column profile (type, nulls, mean/std/min/max), data preview |
| **Time Series** | Price line chart with configurable SMA/EMA moving averages |
| **Returns** | Simple/log returns, cumulative return & drawdown chart, Sharpe, volatility, skew, kurtosis, max drawdown |
| **Correlation** | Pearson / Spearman / Kendall correlation heatmap |
| **Distribution** | Histogram + descriptive statistics for any numeric column |

## Prerequisites

- **Node.js** 18+ (you have v25) and npm
- **Python** 3.10+ with `pip` — *not currently installed on this machine.*
  Install from [python.org](https://www.python.org/downloads/) (tick **“Add
  python.exe to PATH”**) or the Microsoft Store, then reopen your terminal.

## Setup & run (3 terminals)

### 1. Python analysis engine — port 8000
```powershell
cd findash/analysis-service
python3 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python run.py            # or: uvicorn app.main:app --reload --port 8000
```
Interactive API docs: http://127.0.0.1:8000/docs

### 2. Node.js gateway — port 4000
```powershell
cd findash/backend
copy .env.example .env
npm install
npm run dev
```

### 3. React frontend — port 5173
```powershell
cd findash/frontend
npm install
npm run dev
```
Open http://localhost:5173 and upload
`analysis-service/sample_data/sample_stocks.csv` to try it out.

## Expected data shape

A CSV with one date/time column and one or more numeric columns, e.g.:

```
Date,AAPL,MSFT,GOOGL,Volume
2023-01-02,131.20,241.05,90.40,52340000
...
```

The engine auto-detects the date column (by name or by parsing) and treats all
numeric columns as analysable series.

## Project layout

```
findash/
├── analysis-service/      # Python FastAPI engine (all data analysis)
│   ├── app/
│   │   ├── main.py        # REST endpoints
│   │   ├── analytics.py   # pandas/numpy/scipy analysis routines
│   │   └── store.py       # in-memory dataset store
│   └── sample_data/
├── backend/               # Node.js Express gateway
│   └── src/
│       ├── server.js
│       ├── analysisClient.js
│       └── routes/datasets.js
└── frontend/              # React + Vite + Recharts
    └── src/
        ├── App.jsx
        └── components/
```
