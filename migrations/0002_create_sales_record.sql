CREATE TABLE sales_record (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL,
  sales_date TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('lift_ticket', 'restaurant', 'shop', 'parking')),
  sales_yen INTEGER NOT NULL,
  visitor_count INTEGER NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX sales_record_facility_date_category_idx ON sales_record(facility_id, sales_date, category);
