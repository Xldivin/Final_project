from __future__ import annotations

from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from smart_stock_ai.config import ensure_directories, get_settings
from smart_stock_ai.prediction.forecast import forecast_product_demand
from smart_stock_ai.recommendation.reorder import smart_reorder_recommendation
from smart_stock_ai.training.train import train_all_models
from smart_stock_ai.utils.serialization import load_json


settings = get_settings()
ensure_directories(settings)

app = FastAPI(
    title="Smart Stock Flow AI Service",
    description="Demand forecasting and smart reordering API.",
    version="0.1.0",
)


class TrainRequest(BaseModel):
    include_lstm: bool = Field(default=True, description="Train LSTM if TensorFlow is installed.")
    business_data: dict[str, list[dict]] | None = None


class ForecastRequest(BaseModel):
    product_id: int
    horizon_days: int = Field(default=30, ge=1, le=365)
    model_name: Literal["decision_tree", "random_forest", "xgboost", "lstm"] | None = None
    business_data: dict[str, list[dict]] | None = None


class SmartReorderRequest(BaseModel):
    product_id: int
    current_stock: int = Field(ge=0)
    supplier_id: int | None = None
    horizon_days: int = Field(default=30, ge=1, le=365)
    model_name: Literal["decision_tree", "random_forest", "xgboost", "lstm"] | None = None
    business_data: dict[str, list[dict]] | None = None


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "healthy", "service": "smart-stock-ai"}


@app.post("/train")
def train(request: TrainRequest) -> dict:
    try:
        result = train_all_models(settings=settings, include_lstm=request.include_lstm, payload=request.business_data)
        return {
            "message": "Training completed",
            "best_model": result.best_model,
            "metrics": result.metrics,
            "feature_columns": result.feature_columns,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/metrics")
def metrics() -> dict:
    report = load_json(settings.report_dir / "model_metrics.json")
    if not report:
        raise HTTPException(status_code=404, detail="No metrics found. Train models first.")
    return report


@app.post("/forecast")
def forecast(request: ForecastRequest) -> dict:
    try:
        return forecast_product_demand(
            product_id=request.product_id,
            horizon_days=request.horizon_days,
            model_name=request.model_name,
            settings=settings,
            payload=request.business_data,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/smart-reorder")
def smart_reorder(request: SmartReorderRequest) -> dict:
    try:
        return smart_reorder_recommendation(
            product_id=request.product_id,
            current_stock=request.current_stock,
            supplier_id=request.supplier_id,
            horizon_days=request.horizon_days,
            model_name=request.model_name,
            settings=settings,
            payload=request.business_data,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
