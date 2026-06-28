from __future__ import annotations

from pathlib import Path

import pandas as pd

from smart_stock_ai.config import Settings, get_settings
from smart_stock_ai.data.schemas import (
    DEMAND_HISTORY_COLUMNS,
    REORDER_OUTCOME_COLUMNS,
    STOCK_MOVEMENT_COLUMNS,
    SUPPLIER_LEAD_TIME_COLUMNS,
)


def _read_csv(path: Path, required_columns: list[str]) -> pd.DataFrame:
    if not path.exists():
        raise FileNotFoundError(f"Dataset not found: {path}")

    frame = pd.read_csv(path)
    missing = sorted(set(required_columns) - set(frame.columns))
    if missing:
        raise ValueError(f"{path.name} is missing columns: {missing}")

    return frame


def load_business_datasets(settings: Settings | None = None) -> dict[str, pd.DataFrame]:
    settings = settings or get_settings()

    return {
        "demand": _read_csv(settings.demand_history_path, DEMAND_HISTORY_COLUMNS),
        "stock": _read_csv(settings.stock_movement_path, STOCK_MOVEMENT_COLUMNS),
        "supplier": _read_csv(settings.supplier_lead_time_path, SUPPLIER_LEAD_TIME_COLUMNS),
        "reorder": _read_csv(settings.reorder_outcomes_path, REORDER_OUTCOME_COLUMNS),
    }

