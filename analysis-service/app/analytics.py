"""Financial data analysis routines built on pandas / numpy / scipy.

Every function takes a DataFrame plus parameters and returns plain
JSON-serialisable Python objects (dicts / lists) so the results can be passed
straight through the Node gateway to the React frontend.
"""
from __future__ import annotations

from typing import List, Optional

import numpy as np
import pandas as pd
from scipy import stats

# Trading days per year, used to annualise return / volatility figures.
TRADING_DAYS = 252


def _clean(value):
    """Convert numpy / pandas scalars to JSON-safe Python values."""
    if value is None:
        return None
    if isinstance(value, (np.floating, float)):
        f = float(value)
        return None if (np.isnan(f) or np.isinf(f)) else f
    if isinstance(value, (np.integer, int)):
        return int(value)
    if isinstance(value, (np.bool_, bool)):
        return bool(value)
    if pd.isna(value):
        return None
    return value


def numeric_columns(df: pd.DataFrame) -> List[str]:
    return [str(c) for c in df.select_dtypes(include=[np.number]).columns]


def detect_date_column(df: pd.DataFrame) -> Optional[str]:
    """Best-effort detection of a date/time index column."""
    for col in df.columns:
        lname = str(col).lower()
        if lname in ("date", "datetime", "time", "timestamp", "day"):
            return str(col)
    # Fall back to the first column that parses cleanly as datetime.
    for col in df.columns:
        try:
            parsed = pd.to_datetime(df[col], errors="coerce")
            if parsed.notna().mean() > 0.8:
                return str(col)
        except (ValueError, TypeError):
            continue
    return None


def column_profile(df: pd.DataFrame) -> List[dict]:
    """Per-column type, null counts and basic stats."""
    profile = []
    for col in df.columns:
        series = df[col]
        is_numeric = pd.api.types.is_numeric_dtype(series)
        info = {
            "name": str(col),
            "dtype": str(series.dtype),
            "kind": "numeric" if is_numeric else "categorical",
            "non_null": int(series.notna().sum()),
            "nulls": int(series.isna().sum()),
            "unique": int(series.nunique(dropna=True)),
        }
        if is_numeric:
            info.update(
                mean=_clean(series.mean()),
                std=_clean(series.std()),
                min=_clean(series.min()),
                max=_clean(series.max()),
            )
        profile.append(info)
    return profile


def summary(df: pd.DataFrame) -> dict:
    """Dataset-level overview: shape, column profiles and descriptive stats."""
    desc = df.describe(include="all").replace({np.nan: None})
    describe_records = {
        str(col): {str(stat): _clean(desc.loc[stat, col]) for stat in desc.index}
        for col in desc.columns
    }
    return {
        "rows": int(len(df)),
        "columns": int(df.shape[1]),
        "numeric_columns": numeric_columns(df),
        "date_column": detect_date_column(df),
        "profile": column_profile(df),
        "describe": describe_records,
    }


def preview(df: pd.DataFrame, limit: int = 50) -> dict:
    head = df.head(limit).replace({np.nan: None})
    return {
        "columns": [str(c) for c in df.columns],
        "rows": head.to_dict(orient="records"),
    }


def correlation(df: pd.DataFrame, method: str = "pearson") -> dict:
    num = df.select_dtypes(include=[np.number])
    if num.shape[1] < 2:
        raise ValueError("Need at least two numeric columns for a correlation matrix.")
    corr = num.corr(method=method).replace({np.nan: None})
    cols = [str(c) for c in corr.columns]
    matrix = [[_clean(corr.iloc[i, j]) for j in range(len(cols))] for i in range(len(cols))]
    return {"method": method, "columns": cols, "matrix": matrix}


def _series(df: pd.DataFrame, column: str, date_column: Optional[str]) -> pd.Series:
    if column not in df.columns:
        raise ValueError(f"Column '{column}' not found.")
    series = pd.to_numeric(df[column], errors="coerce")
    if date_column and date_column in df.columns:
        idx = pd.to_datetime(df[date_column], errors="coerce")
        series = pd.Series(series.values, index=idx).dropna()
        series = series[series.index.notna()].sort_index()
    return series.dropna()


def _labels(series: pd.Series) -> List[str]:
    if isinstance(series.index, pd.DatetimeIndex):
        return [d.strftime("%Y-%m-%d") for d in series.index]
    return [str(i) for i in series.index]


def time_series(
    df: pd.DataFrame,
    column: str,
    date_column: Optional[str] = None,
    windows: Optional[List[int]] = None,
) -> dict:
    """Raw series plus simple/exponential moving averages."""
    windows = windows or [20, 50]
    date_column = date_column or detect_date_column(df)
    series = _series(df, column, date_column)
    labels = _labels(series)

    result = {
        "column": column,
        "labels": labels,
        "values": [_clean(v) for v in series.tolist()],
        "moving_averages": {},
    }
    for w in windows:
        sma = series.rolling(window=w, min_periods=1).mean()
        ema = series.ewm(span=w, adjust=False).mean()
        result["moving_averages"][f"SMA{w}"] = [_clean(v) for v in sma.tolist()]
        result["moving_averages"][f"EMA{w}"] = [_clean(v) for v in ema.tolist()]
    return result


def returns_analysis(
    df: pd.DataFrame,
    column: str,
    date_column: Optional[str] = None,
    kind: str = "simple",
) -> dict:
    """Daily returns, cumulative returns, drawdown and risk/return metrics."""
    date_column = date_column or detect_date_column(df)
    series = _series(df, column, date_column)
    if len(series) < 2:
        raise ValueError("Need at least two data points to compute returns.")

    if kind == "log":
        rets = np.log(series / series.shift(1)).dropna()
    else:
        rets = series.pct_change().dropna()

    labels = _labels(rets)
    cumulative = (1 + rets).cumprod() - 1 if kind != "log" else np.exp(rets.cumsum()) - 1

    # Max drawdown from the cumulative wealth curve.
    wealth = (1 + rets).cumprod()
    running_max = wealth.cummax()
    drawdown = wealth / running_max - 1

    mean_daily = rets.mean()
    std_daily = rets.std()
    sharpe = (mean_daily / std_daily * np.sqrt(TRADING_DAYS)) if std_daily else None

    return {
        "column": column,
        "kind": kind,
        "labels": labels,
        "returns": [_clean(v) for v in rets.tolist()],
        "cumulative_returns": [_clean(v) for v in cumulative.tolist()],
        "drawdown": [_clean(v) for v in drawdown.tolist()],
        "metrics": {
            "observations": int(len(rets)),
            "mean_daily_return": _clean(mean_daily),
            "annualized_return": _clean(mean_daily * TRADING_DAYS),
            "daily_volatility": _clean(std_daily),
            "annualized_volatility": _clean(std_daily * np.sqrt(TRADING_DAYS)),
            "sharpe_ratio": _clean(sharpe),
            "max_drawdown": _clean(drawdown.min()),
            "best_day": _clean(rets.max()),
            "worst_day": _clean(rets.min()),
            "skew": _clean(stats.skew(rets, nan_policy="omit")),
            "kurtosis": _clean(stats.kurtosis(rets, nan_policy="omit")),
        },
    }


def volatility(
    df: pd.DataFrame,
    column: str,
    date_column: Optional[str] = None,
    window: int = 20,
) -> dict:
    """Rolling annualised volatility of returns."""
    date_column = date_column or detect_date_column(df)
    series = _series(df, column, date_column)
    rets = series.pct_change().dropna()
    rolling_vol = rets.rolling(window=window, min_periods=2).std() * np.sqrt(TRADING_DAYS)
    return {
        "column": column,
        "window": window,
        "labels": _labels(rolling_vol),
        "volatility": [_clean(v) for v in rolling_vol.tolist()],
    }


def distribution(df: pd.DataFrame, column: str, bins: int = 30) -> dict:
    """Histogram + summary stats for a single numeric column."""
    series = pd.to_numeric(df[column], errors="coerce").dropna()
    if series.empty:
        raise ValueError(f"Column '{column}' has no numeric data.")
    counts, edges = np.histogram(series, bins=bins)
    return {
        "column": column,
        "bins": [
            {"start": _clean(edges[i]), "end": _clean(edges[i + 1]), "count": int(counts[i])}
            for i in range(len(counts))
        ],
        "stats": {
            "count": int(series.count()),
            "mean": _clean(series.mean()),
            "median": _clean(series.median()),
            "std": _clean(series.std()),
            "min": _clean(series.min()),
            "max": _clean(series.max()),
            "p25": _clean(series.quantile(0.25)),
            "p75": _clean(series.quantile(0.75)),
            "skew": _clean(stats.skew(series, nan_policy="omit")),
        },
    }
