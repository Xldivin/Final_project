from __future__ import annotations

import numpy as np
import pandas as pd

from smart_stock_ai.config import Settings


def build_features(frame: pd.DataFrame, settings: Settings) -> pd.DataFrame:
    frame = frame.copy()
    frame["date"] = pd.to_datetime(frame["date"])
    frame = frame.sort_values(["product_id", "date"])

    frame["day_of_week"] = frame["date"].dt.dayofweek
    frame["month"] = frame["date"].dt.month
    frame["quarter"] = frame["date"].dt.quarter
    frame["is_weekend"] = frame["day_of_week"].isin([5, 6]).astype(int)
    frame["day_of_year"] = frame["date"].dt.dayofyear
    frame["sin_day_of_year"] = np.sin(2 * np.pi * frame["day_of_year"] / 365.25)
    frame["cos_day_of_year"] = np.cos(2 * np.pi * frame["day_of_year"] / 365.25)

    group = frame.groupby("product_id", group_keys=False)

    for lag in settings.lags:
        frame[f"demand_lag_{lag}"] = group["quantity_sold"].shift(lag)

    for window in settings.rolling_windows:
        frame[f"demand_roll_mean_{window}"] = group["quantity_sold"].transform(
            lambda values: values.shift(1).rolling(window).mean()
        )
        frame[f"demand_roll_std_{window}"] = group["quantity_sold"].transform(
            lambda values: values.shift(1).rolling(window).std()
        )

    frame["stock_in_lag_1"] = group["stock_in"].shift(1)
    frame["closing_stock_lag_1"] = group["closing_stock"].shift(1)
    frame["damaged_stock_lag_1"] = group["damaged_stock"].shift(1)
    frame["net_stock_change_lag_1"] = frame["stock_in_lag_1"] - frame["damaged_stock_lag_1"]
    frame["stock_coverage_days"] = frame["closing_stock_lag_1"] / frame["demand_roll_mean_7"].replace(0, np.nan)
    frame["supplier_reliability"] = (
        frame["supplier_on_time_rate"].fillna(0.5) * 0.7
        + frame["reorder_success_rate"].fillna(0.5) * 0.3
    )

    numeric_columns = frame.select_dtypes(include=["number"]).columns
    frame[numeric_columns] = frame[numeric_columns].replace([np.inf, -np.inf], np.nan)
    frame[numeric_columns] = frame[numeric_columns].fillna(frame[numeric_columns].median())
    return frame


def feature_columns(frame: pd.DataFrame, target: str) -> list[str]:
    excluded = {
        target,
        "date",
        "sku",
        "supplier_id",
        "order_id",
        "order_date",
        "expected_delivery_date",
        "actual_delivery_date",
        "stock_out",
        "stock_turnover",
        "net_stock_change",
        "closing_stock",
        "opening_stock",
    }
    return [column for column in frame.columns if column not in excluded and pd.api.types.is_numeric_dtype(frame[column])]
