from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd

from smart_stock_ai.config import Settings, get_settings
from smart_stock_ai.preprocessing.pipeline import preprocess, preprocess_payload
from smart_stock_ai.utils.serialization import load_joblib, load_json


DEFAULT_MODEL_ORDER = ["xgboost", "random_forest", "decision_tree"]


def _model_path(settings: Settings, model_name: str) -> Path:
    return settings.model_dir / f"{model_name}.joblib"


def _lstm_model_path(settings: Settings) -> Path:
    return settings.model_dir / "lstm.keras"


def resolve_model_name(settings: Settings, requested_model: str | None = None) -> str:
    if requested_model:
        if requested_model == "lstm" and not _lstm_model_path(settings).exists():
            raise FileNotFoundError("LSTM model not found. Train models first.")
        return requested_model

    metrics = load_json(settings.report_dir / "model_metrics.json")
    best_model = metrics.get("best_model")
    if best_model and best_model != "lstm":
        return best_model

    for model_name in DEFAULT_MODEL_ORDER:
        if _model_path(settings, model_name).exists():
            return model_name

    raise FileNotFoundError("No trained tabular model found. Run training first.")


def forecast_lstm_demand(
    product_id: int,
    horizon_days: int,
    settings: Settings,
    frame: pd.DataFrame,
) -> dict:
    try:
        from tensorflow.keras.models import load_model
    except ImportError as exc:
        raise ImportError("Install tensorflow to forecast with LSTM.") from exc

    model_path = _lstm_model_path(settings)
    if not model_path.exists():
        raise FileNotFoundError("LSTM model not found. Train models first.")

    product_rows = frame[frame["product_id"] == product_id].sort_values("date")
    if product_rows.empty:
        raise ValueError(f"No historical data found for product_id={product_id}")

    history = product_rows[settings.target].astype(float).to_list()
    if len(history) < settings.lstm_sequence_length:
        raise ValueError("Not enough historical rows for LSTM forecast.")

    model = load_model(model_path)
    forecast_date = pd.to_datetime(product_rows["date"].iloc[-1])
    forecasts = []
    sequence = history[-settings.lstm_sequence_length:]

    for _ in range(horizon_days):
        x_input = np.asarray(sequence[-settings.lstm_sequence_length:]).reshape(1, settings.lstm_sequence_length, 1)
        predicted = max(0.0, float(model.predict(x_input, verbose=0)[0][0]))
        forecast_date = forecast_date + pd.Timedelta(days=1)
        forecasts.append({"date": forecast_date.date().isoformat(), "forecast_demand": round(predicted, 2)})
        sequence.append(predicted)

    return {
        "product_id": product_id,
        "model": "lstm",
        "horizon_days": horizon_days,
        "total_forecast_demand": round(sum(item["forecast_demand"] for item in forecasts), 2),
        "daily_forecast": forecasts,
    }


def forecast_product_demand(
    product_id: int,
    horizon_days: int,
    model_name: str | None = None,
    settings: Settings | None = None,
    payload: dict[str, list[dict]] | None = None,
) -> dict:
    settings = settings or get_settings()
    model_name = resolve_model_name(settings, model_name)
    frame = preprocess_payload(payload, settings) if payload else preprocess(settings)

    if model_name == "lstm":
        return forecast_lstm_demand(product_id, horizon_days, settings, frame)

    model = load_joblib(_model_path(settings, model_name))
    metadata = load_json(settings.model_dir / "feature_metadata.json")
    features = metadata.get("feature_columns", [])
    product_rows = frame[frame["product_id"] == product_id].sort_values("date")
    if product_rows.empty:
        raise ValueError(f"No historical data found for product_id={product_id}")

    last_row = product_rows.iloc[-1:].copy()
    forecasts = []
    forecast_date = pd.to_datetime(last_row["date"].iloc[0])

    for day in range(1, horizon_days + 1):
        forecast_date = forecast_date + pd.Timedelta(days=1)
        row = last_row.copy()
        row["date"] = forecast_date
        row["day_of_week"] = forecast_date.dayofweek
        row["month"] = forecast_date.month
        row["quarter"] = forecast_date.quarter
        row["is_weekend"] = int(forecast_date.dayofweek in [5, 6])
        row["day_of_year"] = forecast_date.dayofyear
        row["sin_day_of_year"] = np.sin(2 * np.pi * forecast_date.dayofyear / 365.25)
        row["cos_day_of_year"] = np.cos(2 * np.pi * forecast_date.dayofyear / 365.25)

        predicted = max(0.0, float(model.predict(row[features])[0]))
        forecasts.append({"date": forecast_date.date().isoformat(), "forecast_demand": round(predicted, 2)})

        last_row = row
        last_row["quantity_sold"] = predicted

    return {
        "product_id": product_id,
        "model": model_name,
        "horizon_days": horizon_days,
        "total_forecast_demand": round(sum(item["forecast_demand"] for item in forecasts), 2),
        "daily_forecast": forecasts,
    }
