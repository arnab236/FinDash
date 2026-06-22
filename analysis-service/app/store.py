"""In-memory dataset store.

Datasets are kept as pandas DataFrames keyed by a generated id. This keeps the
service simple and dependency-free; swap this module for a database-backed
implementation if persistence across restarts is required.
"""
from __future__ import annotations

import threading
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Dict, List

import pandas as pd


@dataclass
class Dataset:
    id: str
    name: str
    df: pd.DataFrame
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    @property
    def rows(self) -> int:
        return int(len(self.df))

    @property
    def columns(self) -> List[str]:
        return [str(c) for c in self.df.columns]


class DatasetStore:
    def __init__(self) -> None:
        self._data: Dict[str, Dataset] = {}
        self._lock = threading.Lock()

    def add(self, name: str, df: pd.DataFrame) -> Dataset:
        dataset = Dataset(id=uuid.uuid4().hex[:12], name=name, df=df)
        with self._lock:
            self._data[dataset.id] = dataset
        return dataset

    def get(self, dataset_id: str) -> Dataset:
        with self._lock:
            if dataset_id not in self._data:
                raise KeyError(dataset_id)
            return self._data[dataset_id]

    def list(self) -> List[Dataset]:
        with self._lock:
            return list(self._data.values())

    def delete(self, dataset_id: str) -> None:
        with self._lock:
            self._data.pop(dataset_id, None)


store = DatasetStore()
