"""FastAPI analysis engine for the financial dashboard.

This service owns all data analysis. It accepts CSV uploads, stores them as
pandas DataFrames in memory, and exposes analytical endpoints (summary,
correlation, time series, returns, volatility, distribution).

The Node.js gateway is the only expected caller, but the service is a plain
REST API and can be exercised directly via its OpenAPI docs at /docs.
"""
from __future__ import annotations

import io
from typing import List, Optional

import pandas as pd
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from . import analytics
from .store import store

app = FastAPI(title="FinDash Analysis Engine", version="1.0.0")

# The Node gateway calls server-side, but allow direct browser access for /docs.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "analysis-engine", "datasets": len(store.list())}


@app.post("/datasets")
async def upload_dataset(file: UploadFile = File(...)) -> dict:
    if not file.filename or not file.filename.lower().endswith((".csv", ".txt")):
        raise HTTPException(status_code=400, detail="Please upload a .csv file.")
    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception as exc:  # noqa: BLE001 - surface any parse error to the client
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {exc}") from exc
    if df.empty:
        raise HTTPException(status_code=400, detail="The uploaded file contains no rows.")

    dataset = store.add(name=file.filename, df=df)
    return {
        "id": dataset.id,
        "name": dataset.name,
        "rows": dataset.rows,
        "columns": dataset.columns,
        "created_at": dataset.created_at,
    }


@app.get("/datasets")
def list_datasets() -> List[dict]:
    return [
        {
            "id": d.id,
            "name": d.name,
            "rows": d.rows,
            "columns": d.columns,
            "created_at": d.created_at,
        }
        for d in store.list()
    ]


def _get_df(dataset_id: str) -> pd.DataFrame:
    try:
        return store.get(dataset_id).df
    except KeyError:
        raise HTTPException(status_code=404, detail="Dataset not found.")


@app.delete("/datasets/{dataset_id}")
def delete_dataset(dataset_id: str) -> dict:
    store.delete(dataset_id)
    return {"deleted": dataset_id}


@app.get("/datasets/{dataset_id}/summary")
def dataset_summary(dataset_id: str) -> dict:
    return analytics.summary(_get_df(dataset_id))


@app.get("/datasets/{dataset_id}/preview")
def dataset_preview(dataset_id: str, limit: int = Query(50, ge=1, le=500)) -> dict:
    return analytics.preview(_get_df(dataset_id), limit=limit)


@app.get("/datasets/{dataset_id}/correlation")
def dataset_correlation(
    dataset_id: str,
    method: str = Query("pearson", pattern="^(pearson|spearman|kendall)$"),
) -> dict:
    try:
        return analytics.correlation(_get_df(dataset_id), method=method)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.get("/datasets/{dataset_id}/timeseries")
def dataset_timeseries(
    dataset_id: str,
    column: str = Query(...),
    date_column: Optional[str] = None,
    windows: str = Query("20,50"),
) -> dict:
    win = [int(w) for w in windows.split(",") if w.strip().isdigit()]
    try:
        return analytics.time_series(_get_df(dataset_id), column, date_column, win)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.get("/datasets/{dataset_id}/returns")
def dataset_returns(
    dataset_id: str,
    column: str = Query(...),
    date_column: Optional[str] = None,
    kind: str = Query("simple", pattern="^(simple|log)$"),
) -> dict:
    try:
        return analytics.returns_analysis(_get_df(dataset_id), column, date_column, kind)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.get("/datasets/{dataset_id}/volatility")
def dataset_volatility(
    dataset_id: str,
    column: str = Query(...),
    date_column: Optional[str] = None,
    window: int = Query(20, ge=2, le=250),
) -> dict:
    try:
        return analytics.volatility(_get_df(dataset_id), column, date_column, window)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))


@app.get("/datasets/{dataset_id}/distribution")
def dataset_distribution(
    dataset_id: str,
    column: str = Query(...),
    bins: int = Query(30, ge=5, le=100),
) -> dict:
    try:
        return analytics.distribution(_get_df(dataset_id), column, bins=bins)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
