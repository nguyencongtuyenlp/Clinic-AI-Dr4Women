-- Rollback: gỡ policy SELECT cho authenticated trên bảng service_log.

DROP POLICY IF EXISTS service_log_select_authenticated ON service_log;
ALTER TABLE service_log DISABLE ROW LEVEL SECURITY;
