CREATE TABLE ad_site_access_channel_record (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL REFERENCES facilities(id),
  record_date TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('google','yahoo','meta','line','flyer','organic')),
  ad_cost_yen INTEGER CHECK (ad_cost_yen >= 0),
  impression_count INTEGER CHECK (impression_count >= 0),
  click_count INTEGER CHECK (click_count >= 0),
  site_session_count INTEGER NOT NULL CHECK (site_session_count >= 0),
  advance_purchase_count INTEGER CHECK (advance_purchase_count >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((channel = 'organic' AND ad_cost_yen IS NULL AND impression_count IS NULL AND click_count IS NULL AND advance_purchase_count IS NULL)
    OR (channel <> 'organic' AND ad_cost_yen IS NOT NULL AND impression_count IS NOT NULL AND click_count IS NOT NULL)),
  UNIQUE (facility_id, record_date, channel)
);

CREATE UNIQUE INDEX ad_site_access_channel_record_facility_date_channel_idx ON ad_site_access_channel_record(facility_id, record_date, channel);

INSERT INTO ad_site_access_channel_record (id, facility_id, record_date, channel, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at)
SELECT id, facility_id, record_date, 'google', ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at
FROM ad_site_access_record;
