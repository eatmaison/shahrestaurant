-- A shared admin reorder mark; does not touch stock balances or sales.
ALTER TABLE shah_stock_items ADD COLUMN IF NOT EXISTS to_order boolean NOT NULL DEFAULT false;
