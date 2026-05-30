-- Rollback: gỡ policy SELECT cho authenticated trên bảng ultrasound_record.

DROP POLICY IF EXISTS ultrasound_record_select_authenticated ON ultrasound_record;
ALTER TABLE ultrasound_record DISABLE ROW LEVEL SECURITY;
