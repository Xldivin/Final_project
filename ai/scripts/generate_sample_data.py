from __future__ import annotations

import math
import random
from datetime import date, timedelta
from pathlib import Path

import pandas as pd


ROOT_DIR = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT_DIR / "data" / "raw"


PRODUCTS = [
    {"product_id": 1, "sku": "PROD001", "base_demand": 18, "price": 45.0},
    {"product_id": 2, "sku": "PROD002", "base_demand": 35, "price": 12.5},
    {"product_id": 3, "sku": "PROD003", "base_demand": 12, "price": 80.0},
    {"product_id": 4, "sku": "PROD004", "base_demand": 24, "price": 25.0},
    {"product_id": 5, "sku": "PROD005", "base_demand": 8, "price": 220.0},
]

SUPPLIERS = [
    {"supplier_id": 1, "reliability": 0.92, "avg_lead_time": 5},
    {"supplier_id": 2, "reliability": 0.78, "avg_lead_time": 8},
    {"supplier_id": 3, "reliability": 0.86, "avg_lead_time": 6},
]


def demand_for_day(base: int, day_index: int, promotion: int, holiday: int) -> int:
    seasonality = 1 + 0.25 * math.sin(2 * math.pi * day_index / 365)
    weekday_factor = 1.15 if day_index % 7 in [4, 5] else 0.95
    promo_factor = 1.35 if promotion else 1
    holiday_factor = 1.25 if holiday else 1
    noise = random.uniform(0.75, 1.25)
    return max(0, round(base * seasonality * weekday_factor * promo_factor * holiday_factor * noise))


def main() -> None:
    random.seed(42)
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    start = date.today() - timedelta(days=730)

    demand_rows = []
    stock_rows = []
    supplier_rows = []
    reorder_rows = []
    order_id = 1

    current_stock = {product["product_id"]: 120 for product in PRODUCTS}

    for day_index in range(730):
        current_date = start + timedelta(days=day_index)
        holiday = int(current_date.month in [11, 12] and current_date.day in range(20, 32))

        for product in PRODUCTS:
            promotion = int(random.random() < 0.08)
            quantity_sold = demand_for_day(product["base_demand"], day_index, promotion, holiday)
            opening_stock = current_stock[product["product_id"]]
            damaged_stock = 1 if random.random() < 0.02 else 0
            stock_in = 0

            if opening_stock < product["base_demand"] * 5:
                supplier = random.choice(SUPPLIERS)
                quantity_ordered = product["base_demand"] * random.randint(10, 18)
                expected_days = supplier["avg_lead_time"]
                delay = random.choice([0, 0, 1, 2, 3]) if random.random() > supplier["reliability"] else 0
                actual_days = expected_days + delay
                expected_delivery = current_date + timedelta(days=expected_days)
                actual_delivery = current_date + timedelta(days=actual_days)
                quantity_received = max(0, quantity_ordered - random.choice([0, 0, 0, 5, 10]))
                stockout_before_delivery = int(opening_stock - quantity_sold <= 0)
                reorder_success = int(quantity_received >= quantity_ordered * 0.9 and not stockout_before_delivery)
                stock_in = quantity_received

                supplier_rows.append(
                    {
                        "supplier_id": supplier["supplier_id"],
                        "product_id": product["product_id"],
                        "order_date": current_date.isoformat(),
                        "expected_delivery_date": expected_delivery.isoformat(),
                        "actual_delivery_date": actual_delivery.isoformat(),
                        "lead_time_days": actual_days,
                        "on_time": int(actual_delivery <= expected_delivery),
                    }
                )

                reorder_rows.append(
                    {
                        "order_id": order_id,
                        "product_id": product["product_id"],
                        "supplier_id": supplier["supplier_id"],
                        "order_date": current_date.isoformat(),
                        "quantity_ordered": quantity_ordered,
                        "quantity_received": quantity_received,
                        "stockout_before_delivery": stockout_before_delivery,
                        "reorder_success": reorder_success,
                    }
                )
                order_id += 1

            closing_stock = max(0, opening_stock + stock_in - quantity_sold - damaged_stock)
            current_stock[product["product_id"]] = closing_stock

            demand_rows.append(
                {
                    "date": current_date.isoformat(),
                    "product_id": product["product_id"],
                    "sku": product["sku"],
                    "quantity_sold": quantity_sold,
                    "unit_price": product["price"],
                    "promotion_flag": promotion,
                    "holiday_flag": holiday,
                }
            )
            stock_rows.append(
                {
                    "date": current_date.isoformat(),
                    "product_id": product["product_id"],
                    "opening_stock": opening_stock,
                    "stock_in": stock_in,
                    "stock_out": quantity_sold,
                    "closing_stock": closing_stock,
                    "damaged_stock": damaged_stock,
                }
            )

    pd.DataFrame(demand_rows).to_csv(RAW_DIR / "demand_history.csv", index=False)
    pd.DataFrame(stock_rows).to_csv(RAW_DIR / "stock_movement.csv", index=False)
    pd.DataFrame(supplier_rows).to_csv(RAW_DIR / "supplier_lead_time.csv", index=False)
    pd.DataFrame(reorder_rows).to_csv(RAW_DIR / "reorder_outcomes.csv", index=False)
    print(f"Sample datasets written to {RAW_DIR}")


if __name__ == "__main__":
    main()

