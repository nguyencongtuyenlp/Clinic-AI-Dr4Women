-- Rollback: gỡ policy SELECT cho authenticated trên bảng patient_medical_profile.

DROP POLICY IF EXISTS patient_medical_profile_select_authenticated ON patient_medical_profile;
ALTER TABLE patient_medical_profile DISABLE ROW LEVEL SECURITY;
