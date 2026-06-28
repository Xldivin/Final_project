# Smart Stock Flow AI Service

Independent Python AI module for the AI-Powered Demand Forecasting & Smart Reordering System.

This service trains and evaluates four forecasting models:

- Decision Tree
- Random Forest
- XGBoost
- LSTM

It learns from four business datasets:

- `demand_history.csv`
- `stock_movement.csv`
- `supplier_lead_time.csv`
- `reorder_outcomes.csv`

## Setup

```bash
cd ai
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
pip install -e .
```

Optional heavy dependencies:

- `xgboost` is required for XGBoost training.
- `tensorflow` is required for LSTM training.

## Generate Sample Data

```bash
python scripts/generate_sample_data.py
```

## Train Models

```bash
python -m smart_stock_ai.training.train
```

Models are saved in `artifacts/models/`.
Metrics are saved in `artifacts/reports/model_metrics.json`.

## Run API

```bash
uvicorn app.main:app --reload --port 8100
```

## API Endpoints

- `GET /health`
- `POST /train`
- `GET /metrics`
- `POST /forecast`
- `POST /smart-reorder`

## Dataset Columns

### Demand History

| Column | Description |
| --- | --- |
| `date` | Sales date |
| `product_id` | Product identifier |
| `sku` | Product SKU |
| `quantity_sold` | Units sold |
| `unit_price` | Selling price |
| `promotion_flag` | 1 if product was promoted |
| `holiday_flag` | 1 if date was holiday/peak period |

### Stock Movement

| Column | Description |
| --- | --- |
| `date` | Stock date |
| `product_id` | Product identifier |
| `opening_stock` | Stock at day start |
| `stock_in` | Units received |
| `stock_out` | Units leaving stock |
| `closing_stock` | Stock at day end |
| `damaged_stock` | Damaged/expired stock |

### Supplier Lead-Time

| Column | Description |
| --- | --- |
| `supplier_id` | Supplier identifier |
| `product_id` | Product identifier |
| `order_date` | Purchase order date |
| `expected_delivery_date` | Expected delivery date |
| `actual_delivery_date` | Actual delivery/shipping date |
| `lead_time_days` | Delivery lead time |
| `on_time` | 1 if delivered on/before expected date |

### Reorder Outcomes

| Column | Description |
| --- | --- |
| `order_id` | Reorder identifier |
| `product_id` | Product identifier |
| `supplier_id` | Supplier identifier |
| `order_date` | Order date |
| `quantity_ordered` | Ordered quantity |
| `quantity_received` | Received quantity |
| `stockout_before_delivery` | 1 if stockout happened before supply |
| `reorder_success` | 1 if reorder solved stock problem |
