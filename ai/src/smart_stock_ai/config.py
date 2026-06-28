from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml


ROOT_DIR = Path(__file__).resolve().parents[2]
CONFIG_PATH = ROOT_DIR / "config.yaml"


@dataclass(frozen=True)
class Settings:
    root_dir: Path
    raw_dir: Path
    processed_dir: Path
    model_dir: Path
    report_dir: Path
    demand_history_path: Path
    stock_movement_path: Path
    supplier_lead_time_path: Path
    reorder_outcomes_path: Path
    target: str
    test_size: float
    random_state: int
    lags: list[int]
    rolling_windows: list[int]
    lstm_sequence_length: int
    service_level_z: float
    default_lead_time_days: int
    min_order_quantity: int


def load_config(path: Path = CONFIG_PATH) -> dict[str, Any]:
    with path.open("r", encoding="utf-8") as config_file:
        return yaml.safe_load(config_file)


def get_settings() -> Settings:
    config = load_config()
    data = config["data"]
    artifacts = config["artifacts"]
    training = config["training"]
    recommendation = config["recommendation"]

    return Settings(
        root_dir=ROOT_DIR,
        raw_dir=ROOT_DIR / data["raw_dir"],
        processed_dir=ROOT_DIR / data["processed_dir"],
        model_dir=ROOT_DIR / artifacts["model_dir"],
        report_dir=ROOT_DIR / artifacts["report_dir"],
        demand_history_path=ROOT_DIR / data["demand_history"],
        stock_movement_path=ROOT_DIR / data["stock_movement"],
        supplier_lead_time_path=ROOT_DIR / data["supplier_lead_time"],
        reorder_outcomes_path=ROOT_DIR / data["reorder_outcomes"],
        target=training["target"],
        test_size=float(training["test_size"]),
        random_state=int(training["random_state"]),
        lags=[int(value) for value in training["lags"]],
        rolling_windows=[int(value) for value in training["rolling_windows"]],
        lstm_sequence_length=int(training["lstm_sequence_length"]),
        service_level_z=float(recommendation["service_level_z"]),
        default_lead_time_days=int(recommendation["default_lead_time_days"]),
        min_order_quantity=int(recommendation["min_order_quantity"]),
    )


def ensure_directories(settings: Settings) -> None:
    for directory in [settings.raw_dir, settings.processed_dir, settings.model_dir, settings.report_dir]:
        directory.mkdir(parents=True, exist_ok=True)
