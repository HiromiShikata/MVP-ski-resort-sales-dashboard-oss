CREATE TABLE ad_site_access_record (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL REFERENCES facilities(id),
  record_date TEXT NOT NULL,
  ad_cost_yen INTEGER NOT NULL CHECK (ad_cost_yen >= 0),
  impression_count INTEGER NOT NULL CHECK (impression_count >= 0),
  click_count INTEGER NOT NULL CHECK (click_count >= 0),
  site_session_count INTEGER NOT NULL CHECK (site_session_count >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX ad_site_access_record_facility_date_idx ON ad_site_access_record(facility_id, record_date);
