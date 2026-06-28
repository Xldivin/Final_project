DEMAND_HISTORY_COLUMNS = [
    "date",
    "product_id",
    "sku",
    "quantity_sold",
    "unit_price",
    "promotion_flag",
    "holiday_flag",
]

STOCK_MOVEMENT_COLUMNS = [
    "date",
    "product_id",
    "opening_stock",
    "stock_in",
    "stock_out",
    "closing_stock",
    "damaged_stock",
]

SUPPLIER_LEAD_TIME_COLUMNS = [
    "supplier_id",
    "product_id",
    "order_date",
    "expected_delivery_date",
    "actual_delivery_date",
    "lead_time_days",
    "on_time",
]

REORDER_OUTCOME_COLUMNS = [
    "order_id",
    "product_id",
    "supplier_id",
    "order_date",
    "quantity_ordered",
    "quantity_received",
    "stockout_before_delivery",
    "reorder_success",
]

