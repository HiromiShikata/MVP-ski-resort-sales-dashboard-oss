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

CREATE TRIGGER ad_site_access_record_after_insert_sync_google
AFTER INSERT ON ad_site_access_record
WHEN NOT EXISTS (
  SELECT 1
  FROM ad_site_access_channel_record
  WHERE facility_id = NEW.facility_id AND record_date = NEW.record_date AND channel = 'google'
)
BEGIN
  INSERT INTO ad_site_access_channel_record (
    id, facility_id, record_date, channel, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at
  ) VALUES (
    NEW.id, NEW.facility_id, NEW.record_date, 'google', NEW.ad_cost_yen, NEW.impression_count, NEW.click_count, NEW.site_session_count, NEW.created_at, NEW.updated_at
  );
END;

CREATE TRIGGER ad_site_access_record_after_update_sync_google
AFTER UPDATE ON ad_site_access_record
WHEN EXISTS (
  SELECT 1
  FROM ad_site_access_channel_record
  WHERE facility_id = NEW.facility_id AND record_date = NEW.record_date AND channel = 'google'
)
AND (
  OLD.ad_cost_yen IS NOT NEW.ad_cost_yen OR
  OLD.impression_count IS NOT NEW.impression_count OR
  OLD.click_count IS NOT NEW.click_count OR
  OLD.site_session_count IS NOT NEW.site_session_count OR
  OLD.updated_at IS NOT NEW.updated_at
)
BEGIN
  UPDATE ad_site_access_channel_record
  SET ad_cost_yen = NEW.ad_cost_yen,
      impression_count = NEW.impression_count,
      click_count = NEW.click_count,
      site_session_count = NEW.site_session_count,
      updated_at = NEW.updated_at
  WHERE facility_id = NEW.facility_id AND record_date = NEW.record_date AND channel = 'google'
    AND (
      ad_cost_yen IS NOT NEW.ad_cost_yen OR
      impression_count IS NOT NEW.impression_count OR
      click_count IS NOT NEW.click_count OR
      site_session_count IS NOT NEW.site_session_count OR
      updated_at IS NOT NEW.updated_at
    );
END;

CREATE TRIGGER ad_site_access_channel_record_after_insert_sync_legacy
AFTER INSERT ON ad_site_access_channel_record
WHEN NEW.channel = 'google'
BEGIN
  INSERT INTO ad_site_access_record (
    id, facility_id, record_date, ad_cost_yen, impression_count, click_count, site_session_count, created_at, updated_at
  )
  SELECT NEW.id, NEW.facility_id, NEW.record_date, NEW.ad_cost_yen, NEW.impression_count, NEW.click_count, NEW.site_session_count, NEW.created_at, NEW.updated_at
  WHERE NOT EXISTS (
    SELECT 1
    FROM ad_site_access_record
    WHERE facility_id = NEW.facility_id AND record_date = NEW.record_date
  );

  UPDATE ad_site_access_record
  SET ad_cost_yen = NEW.ad_cost_yen,
      impression_count = NEW.impression_count,
      click_count = NEW.click_count,
      site_session_count = NEW.site_session_count,
      updated_at = NEW.updated_at
  WHERE facility_id = NEW.facility_id AND record_date = NEW.record_date
    AND (
      ad_cost_yen IS NOT NEW.ad_cost_yen OR
      impression_count IS NOT NEW.impression_count OR
      click_count IS NOT NEW.click_count OR
      site_session_count IS NOT NEW.site_session_count OR
      updated_at IS NOT NEW.updated_at
    );
END;

CREATE TRIGGER ad_site_access_channel_record_after_update_sync_legacy
AFTER UPDATE ON ad_site_access_channel_record
WHEN NEW.channel = 'google'
AND (
  OLD.ad_cost_yen IS NOT NEW.ad_cost_yen OR
  OLD.impression_count IS NOT NEW.impression_count OR
  OLD.click_count IS NOT NEW.click_count OR
  OLD.site_session_count IS NOT NEW.site_session_count OR
  OLD.updated_at IS NOT NEW.updated_at
)
BEGIN
  UPDATE ad_site_access_record
  SET ad_cost_yen = NEW.ad_cost_yen,
      impression_count = NEW.impression_count,
      click_count = NEW.click_count,
      site_session_count = NEW.site_session_count,
      updated_at = NEW.updated_at
  WHERE facility_id = NEW.facility_id AND record_date = NEW.record_date
    AND (
      ad_cost_yen IS NOT NEW.ad_cost_yen OR
      impression_count IS NOT NEW.impression_count OR
      click_count IS NOT NEW.click_count OR
      site_session_count IS NOT NEW.site_session_count OR
      updated_at IS NOT NEW.updated_at
    );
END;
