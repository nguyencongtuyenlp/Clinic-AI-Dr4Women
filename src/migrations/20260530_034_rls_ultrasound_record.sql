-- Mở quyền SELECT bảng ultrasound_record cho staff đã đăng nhập.
-- Pattern: mirror 020-024 — anon deny, authenticated allow SELECT only.
-- Bối cảnh: kết quả siêu âm gắn với visit. PII lâm sàng.
-- Đóng lỗ: trước đây bảng này RLS OFF → anon REST đọc được PII. Bật RLS +
-- chỉ cho authenticated SELECT (dashboard drawer chi tiết BN đọc qua đây).

ALTER TABLE ultrasound_record ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS ultrasound_record_select_authenticated ON ultrasound_record;
CREATE POLICY ultrasound_record_select_authenticated
  ON ultrasound_record
  FOR SELECT
  TO authenticated
  USING (true);
