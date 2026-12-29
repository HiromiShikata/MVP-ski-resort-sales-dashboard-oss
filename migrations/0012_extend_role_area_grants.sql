CREATE TABLE role_permissions_new (role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE, area TEXT NOT NULL CHECK (area IN ('daily-sales-weather', 'ai-sales-forecast', 'facility-comparison', 'advance-ticket-lead-time', 'ad-site-access', 'sales-registration', 'advance-ticket-input', 'ad-site-access-input', 'facility-registration', 'account-issuance', 'permission-management', 'tenant-management', 'season-pass-sales-plan', 'area-visitor-forecast')), operation TEXT NOT NULL CHECK (operation IN ('read', 'write')), PRIMARY KEY (role_id, area, operation));
INSERT INTO role_permissions_new SELECT role_id, area, operation FROM role_permissions;
DROP TABLE role_permissions;
ALTER TABLE role_permissions_new RENAME TO role_permissions;
