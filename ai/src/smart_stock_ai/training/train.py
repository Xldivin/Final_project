from __future__ import annotations

from dataclasses import dataclass
import os
import warnings
from typing import Any

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
os.environ.setdefault("TF_ENABLE_ONEDNN_OPTS", "0")
warnings.filterwarnings("ignore", message=".*_get_tags.*", category=FutureWarning)

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor

from smart_stock_ai.config import Settings, ensure_directories, get_settings
from smart_stock_ai.evaluation.metrics import regression_metrics
from smart_stock_ai.features.feature_engineering import feature_columns
from smart_stock_ai.preprocessing.pipeline import preprocess, preprocess_payload
from smart_stock_ai.utils.serialization import save_joblib, save_json


@dataclass
class TrainResult:
    metrics: dict[str, dict[str, float]]
    best_model: str
    feature_columns: list[str]


def chronological_split(frame: pd.DataFrame, test_size: float) -> tuple[pd.DataFrame, pd.DataFrame]:
    frame = frame.sort_values("date").reset_index(drop=True)
    split_index = max(1, int(len(frame) * (1 - test_size)))
    return frame.iloc[:split_index], frame.iloc[split_index:]


def build_tree_pipeline(model: Any, features: list[str]) -> Pipeline:
    preprocessor = ColumnTransformer(
        transformers=[("numeric", StandardScaler(), features)],
        remainder="drop",
    )
    return Pipeline([("preprocessor", preprocessor), ("model", model)])


def train_decision_tree(x_train, y_train, features: list[str], random_state: int) -> Pipeline:
    model = DecisionTreeRegressor(max_depth=6, min_samples_leaf=10, min_samples_split=20, random_state=random_state)
    pipeline = build_tree_pipeline(model, features)
    pipeline.fit(x_train, y_train)
    return pipeline


def train_random_forest(x_train, y_train, features: list[str], random_state: int) -> Pipeline:
    model = RandomForestRegressor(
        n_estimators=250,
        max_depth=18,
        min_samples_leaf=3,
        n_jobs=-1,
        random_state=random_state,
    )
    pipeline = build_tree_pipeline(model, features)
    pipeline.fit(x_train, y_train)
    return pipeline


def train_xgboost(x_train, y_train, features: list[str], random_state: int) -> Pipeline:
    try:
        from xgboost import XGBRegressor
    except ImportError as exc:
        raise ImportError("Install xgboost to train the XGBoost model.") from exc

    model = XGBRegressor(
        n_estimators=300,
        learning_rate=0.05,
        max_depth=6,
        subsample=0.9,
        colsample_bytree=0.9,
        objective="reg:squarederror",
        random_state=random_state,
    )
    pipeline = build_tree_pipeline(model, features)
    pipeline.fit(x_train, y_train)
    return pipeline


def make_lstm_sequences(values: np.ndarray, sequence_length: int) -> tuple[np.ndarray, np.ndarray]:
    sequences, targets = [], []
    for index in range(sequence_length, len(values)):
        sequences.append(values[index - sequence_length:index])
        targets.append(values[index])
    return np.asarray(sequences), np.asarray(targets)


def train_lstm(train_frame: pd.DataFrame, test_frame: pd.DataFrame, settings: Settings) -> tuple[Any, dict[str, float]]:
    try:
        from tensorflow.keras.callbacks import EarlyStopping
        from tensorflow.keras.layers import LSTM, Dense, Dropout, Input
        from tensorflow.keras.models import Sequential
        from tensorflow.keras.optimizers import Adam
    except ImportError as exc:
        raise ImportError("Install tensorflow to train the LSTM model.") from exc

    series = pd.concat([train_frame, test_frame]).sort_values("date")[settings.target].astype(float).to_numpy()
    train_size = len(train_frame)
    train_values = series[:train_size]
    full_x, full_y = make_lstm_sequences(series, settings.lstm_sequence_length)
    train_x, train_y = make_lstm_sequences(train_values, settings.lstm_sequence_length)

    test_start = max(0, train_size - settings.lstm_sequence_length)
    test_x, test_y = make_lstm_sequences(series[test_start:], settings.lstm_sequence_length)

    train_x = train_x.reshape((train_x.shape[0], train_x.shape[1], 1))
    test_x = test_x.reshape((test_x.shape[0], test_x.shape[1], 1))

    model = Sequential(
        [
            Input(shape=(settings.lstm_sequence_length, 1)),
            LSTM(64, return_sequences=True),
            Dropout(0.2),
            LSTM(32),
            Dense(16, activation="relu"),
            Dense(1),
        ]
    )
    model.compile(optimizer=Adam(learning_rate=0.001), loss="mae")
    model.fit(
        train_x,
        train_y,
        epochs=50,
        batch_size=32,
        verbose=0,
        validation_split=0.15,
        callbacks=[EarlyStopping(patience=5, restore_best_weights=True)],
    )

    predictions = model.predict(test_x, verbose=0).reshape(-1)
    metrics = regression_metrics(test_y, predictions)
    return model, metrics


def train_all_models(
    settings: Settings | None = None,
    include_lstm: bool = True,
    payload: dict[str, list[dict]] | None = None,
) -> TrainResult:
    settings = settings or get_settings()
    ensure_directories(settings)

    frame = preprocess_payload(payload, settings) if payload else preprocess(settings)
    features = feature_columns(frame, settings.target)
    train_frame, test_frame = chronological_split(frame, settings.test_size)
    x_train, y_train = train_frame[features], train_frame[settings.target]
    x_test, y_test = test_frame[features], test_frame[settings.target]

    model_builders = {
        "decision_tree": lambda: train_decision_tree(x_train, y_train, features, settings.random_state),
        "random_forest": lambda: train_random_forest(x_train, y_train, features, settings.random_state),
        "xgboost": lambda: train_xgboost(x_train, y_train, features, settings.random_state),
    }

    metrics: dict[str, dict[str, float]] = {}
    for model_name, builder in model_builders.items():
        try:
            model = builder()
            predictions = model.predict(x_test)
            metrics[model_name] = regression_metrics(y_test, predictions)
            save_joblib(model, settings.model_dir / f"{model_name}.joblib")
        except Exception as exc:
            metrics[model_name] = {"error": str(exc)}

    if include_lstm:
        try:
            lstm_model, lstm_metrics = train_lstm(train_frame, test_frame, settings)
            metrics["lstm"] = lstm_metrics
            lstm_model.save(settings.model_dir / "lstm.keras")
        except Exception as exc:
            metrics["lstm"] = {"error": str(exc)}

    valid_metrics = {name: score for name, score in metrics.items() if "rmse" in score}
    best_model = min(valid_metrics, key=lambda name: valid_metrics[name]["rmse"]) if valid_metrics else "none"

    report = {
        "best_model": best_model,
        "target": settings.target,
        "feature_columns": features,
        "metrics": metrics,
    }
    save_json(report, settings.report_dir / "model_metrics.json")
    save_json({"feature_columns": features, "target": settings.target}, settings.model_dir / "feature_metadata.json")

    return TrainResult(metrics=metrics, best_model=best_model, feature_columns=features)


if __name__ == "__main__":
    result = train_all_models()
    print({"best_model": result.best_model, "metrics": result.metrics})
