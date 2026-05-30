-- Rollback: gỡ policy SELECT cho authenticated trên bảng pregnancy.

DROP POLICY IF EXISTS pregnancy_select_authenticated ON pregnancy;
ALTER TABLE pregnancy DISABLE ROW LEVEL SECURITY;
