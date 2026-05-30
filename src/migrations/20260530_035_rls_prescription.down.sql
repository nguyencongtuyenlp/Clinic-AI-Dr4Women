-- Rollback: gỡ policy SELECT cho authenticated trên bảng prescription.

DROP POLICY IF EXISTS prescription_select_authenticated ON prescription;
ALTER TABLE prescription DISABLE ROW LEVEL SECURITY;
