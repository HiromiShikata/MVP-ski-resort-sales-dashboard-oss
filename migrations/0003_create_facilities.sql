CREATE TABLE tenants (id TEXT PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL);
INSERT INTO tenants (id, name, created_at) VALUES ('tenant-operator', 'Example Operator', CURRENT_TIMESTAMP);
CREATE TABLE roles (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), name TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('super_admin', 'owner', 'custom')), facility_scope TEXT NOT NULL CHECK (facility_scope IN ('all', 'assigned')), UNIQUE (tenant_id, name));
INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES ('role-owner-tenant-operator', 'tenant-operator', 'Owner', 'owner', 'all');
INSERT INTO roles (id, tenant_id, name, kind, facility_scope) VALUES ('role-super-admin', 'tenant-operator', 'SuperAdmin', 'super_admin', 'all');
ALTER TABLE users ADD COLUMN tenant_id TEXT REFERENCES tenants(id);
ALTER TABLE users ADD COLUMN role_id TEXT REFERENCES roles(id);
UPDATE users SET tenant_id = 'tenant-operator', role_id = 'role-super-admin' WHERE login_id = '__SUPER_ADMIN_LOGIN_ID__';
CREATE TABLE facilities (id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL REFERENCES tenants(id), name TEXT NOT NULL, facility_type TEXT NOT NULL CHECK (facility_type IN ('ski_resort', 'golf_course', 'hot_spring', 'other')), jma_area_code TEXT NOT NULL, created_at TEXT NOT NULL);
