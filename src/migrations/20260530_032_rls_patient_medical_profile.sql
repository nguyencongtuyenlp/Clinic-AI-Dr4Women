-- Mở quyền SELECT bảng patient_medical_profile cho staff đã đăng nhập.
-- Pattern: mirror 020-024 — anon deny, authenticated allow SELECT only.
-- Bối cảnh: hồ sơ y tế (nhóm máu, dị ứng, bệnh mạn tính). PII nhạy cảm.
-- Đóng lỗ: trước đây bảng này RLS OFF → anon REST đọc được PII. Bật RLS +
-- chỉ cho authenticated SELECT (dashboard drawer chi tiết BN đọc qua đây).

ALTER TABLE patient_medical_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS patient_medical_profile_select_authenticated ON patient_medical_profile;
CREATE POLICY patient_medical_profile_select_authenticated
  ON patient_medical_profile
  FOR SELECT
  TO authenticated
  USING (true);
