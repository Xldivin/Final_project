from __future__ import annotations

import math

import pandas as pd

from smart_stock_ai.config import Settings, get_settings
from smart_stock_ai.prediction.forecast import forecast_product_demand
from smart_stock_ai.preprocessing.pipeline import preprocess, preprocess_payload


def classify_stock_status(current_stock: float, reorder_point: float, forecast_total: float) -> str:
    if current_stock <= reorder_point:
        return "Reorder Immediately"
    if current_stock <= forecast_total:
        return "Monitor Stock"
    return "No Reorder Needed"


def smart_reorder_recommendation(
    product_id: int,
    current_stock: int,
    horizon_days: int = 30,
    supplier_id: int | None = None,
    model_name: str | None = None,
    settings: Settings | None = None,
    payload: dict[str, list[dict]] | None = None,
) -> dict:
    settings = settings or get_settings()
    frame = preprocess_payload(payload, settings) if payload else preprocess(settings)
    product_rows = frame[frame["product_id"] == product_id].sort_values("date")
    if product_rows.empty:
        raise ValueError(f"No historical data found for product_id={product_id}")

    supplier_rows = product_rows
    if supplier_id is not None and "supplier_id" in product_rows.columns:
        supplier_rows = product_rows[product_rows["supplier_id"] == supplier_id]
        if supplier_rows.empty:
            supplier_rows = product_rows

    demand_std = float(product_rows["quantity_sold"].tail(60).std() or 0)
    avg_daily_demand = float(product_rows["quantity_sold"].tail(30).mean() or 0)
    lead_time_days = float(supplier_rows["avg_lead_time_days"].dropna().tail(1).iloc[0]) if "avg_lead_time_days" in supplier_rows else settings.default_lead_time_days
    supplier_reliability = float(supplier_rows["supplier_reliability"].dropna().tail(1).iloc[0]) if "supplier_reliability" in supplier_rows else 0.5

    forecast = forecast_product_demand(product_id, horizon_days, model_name, settings, payload)
    forecast_total = forecast["total_forecast_demand"]

    safety_stock = settings.service_level_z * demand_std * math.sqrt(max(lead_time_days, 1))
    reliability_buffer = (1 - supplier_reliability) * avg_daily_demand * lead_time_days
    reorder_point = (avg_daily_demand * lead_time_days) + safety_stock + reliability_buffer
    recommended_quantity = max(
        settings.min_order_quantity,
        math.ceil(forecast_total + safety_stock - current_stock),
    )

    return {
        "product_id": product_id,
        "supplier_id": supplier_id,
        "current_stock": current_stock,
        "horizon_days": horizon_days,
        "forecast_demand": forecast_total,
        "average_daily_demand": round(avg_daily_demand, 2),
        "lead_time_days": round(lead_time_days, 2),
        "supplier_reliability": round(supplier_reliability, 3),
        "safety_stock": round(safety_stock, 2),
        "reorder_point": round(reorder_point, 2),
        "recommended_order_quantity": recommended_quantity,
        "stock_status": classify_stock_status(current_stock, reorder_point, forecast_total),
        "forecast": forecast,
    }
