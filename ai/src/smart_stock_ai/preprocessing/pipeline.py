from __future__ import annotations

import pandas as pd

from smart_stock_ai.config import Settings, get_settings
from smart_stock_ai.data.loader import load_business_datasets
from smart_stock_ai.features.feature_engineering import build_features


DATE_COLUMNS = {
    "demand": ["date"],
    "stock": ["date"],
    "supplier": ["order_date", "expected_delivery_date", "actual_delivery_date"],
    "reorder": ["order_date"],
}


def clean_dataset(frame: pd.DataFrame, date_columns: list[str]) -> pd.DataFrame:
    frame = frame.copy()
    frame = frame.drop_duplicates()

    for column in date_columns:
        frame[column] = pd.to_datetime(frame[column], errors="coerce")

    numeric_columns = frame.select_dtypes(include=["number"]).columns
    for column in numeric_columns:
        frame[column] = frame[column].fillna(frame[column].median())

    text_columns = frame.select_dtypes(include=["object"]).columns
    for column in text_columns:
        frame[column] = frame[column].fillna("unknown")

    return frame.dropna(subset=date_columns)


def preprocess_datasets(datasets: dict[str, pd.DataFrame], settings: Settings | None = None) -> pd.DataFrame:
    settings = settings or get_settings()
    demand = clean_dataset(datasets["demand"], DATE_COLUMNS["demand"])
    stock = clean_dataset(datasets["stock"], DATE_COLUMNS["stock"])
    supplier = clean_dataset(datasets["supplier"], DATE_COLUMNS["supplier"])
    reorder = clean_dataset(datasets["reorder"], DATE_COLUMNS["reorder"])

    merged = demand.merge(stock, on=["date", "product_id"], how="left")

    supplier_features = (
        supplier.groupby(["product_id", "supplier_id"], as_index=False)
        .agg(
            avg_lead_time_days=("lead_time_days", "mean"),
            supplier_on_time_rate=("on_time", "mean"),
        )
    )

    reorder_features = (
        reorder.groupby(["product_id", "supplier_id"], as_index=False)
        .agg(
            avg_quantity_ordered=("quantity_ordered", "mean"),
            avg_quantity_received=("quantity_received", "mean"),
            stockout_rate=("stockout_before_delivery", "mean"),
            reorder_success_rate=("reorder_success", "mean"),
        )
    )

    supplier_reorder = supplier_features.merge(reorder_features, on=["product_id", "supplier_id"], how="outer")
    best_supplier = (
        supplier_reorder.sort_values(["supplier_on_time_rate", "reorder_success_rate"], ascending=False)
        .drop_duplicates("product_id")
    )

    merged = merged.merge(best_supplier, on="product_id", how="left")
    featured = build_features(merged, settings)
    featured = featured.sort_values(["product_id", "date"]).dropna().reset_index(drop=True)

    settings.processed_dir.mkdir(parents=True, exist_ok=True)
    featured.to_csv(settings.processed_dir / "training_dataset.csv", index=False)
    return featured


def preprocess(settings: Settings | None = None) -> pd.DataFrame:
    settings = settings or get_settings()
    return preprocess_datasets(load_business_datasets(settings), settings)


def preprocess_payload(payload: dict[str, list[dict]], settings: Settings | None = None) -> pd.DataFrame:
    datasets = {
        "demand": pd.DataFrame(payload.get("demand_history", [])),
        "stock": pd.DataFrame(payload.get("stock_movement", [])),
        "supplier": pd.DataFrame(payload.get("supplier_lead_time", [])),
        "reorder": pd.DataFrame(payload.get("reorder_outcomes", [])),
    }

    return preprocess_datasets(datasets, settings)
