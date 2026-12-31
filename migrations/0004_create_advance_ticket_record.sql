CREATE TABLE advance_ticket_record (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL REFERENCES facilities(id),
  purchase_date TEXT NOT NULL,
  usage_date TEXT NOT NULL,
  ticket_type TEXT NOT NULL CHECK (ticket_type IN ('full_day', 'half_day', 'multi_day', 'season_pass')),
  ticket_count INTEGER NOT NULL CHECK (ticket_count > 0),
  amount_yen INTEGER NOT NULL CHECK (amount_yen >= 0),
  created_at TEXT NOT NULL,
  CHECK (purchase_date <= usage_date)
);

CREATE INDEX advance_ticket_record_facility_usage_idx ON advance_ticket_record(facility_id, usage_date);
