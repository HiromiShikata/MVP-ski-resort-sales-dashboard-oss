CREATE TABLE user_facility_assignments (
  user_id TEXT NOT NULL REFERENCES users(id),
  facility_id TEXT NOT NULL REFERENCES facilities(id),
  PRIMARY KEY (user_id, facility_id)
);
