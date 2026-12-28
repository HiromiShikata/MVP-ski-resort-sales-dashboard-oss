CREATE TABLE ai_explanation_cache (
  facility_id TEXT NOT NULL REFERENCES facilities(id),
  forecast_date TEXT NOT NULL,
  model_id TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (facility_id, forecast_date)
);
