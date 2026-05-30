-- Mở quyền SELECT bảng prescription cho staff đã đăng nhập.
-- Pattern: mirror 020-024 — anon deny, authenticated allow SELECT only.
-- Bối cảnh: đơn thuốc kê cho BN. PII lâm sàng.
-- Đóng lỗ: trước đây bảng này RLS OFF → anon REST đọc được PII. Bật RLS +
-- chỉ cho authenticated SELECT (dashboard drawer chi tiết BN đọc qua đây).

ALTER TABLE prescription ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS prescription_select_authenticated ON prescription;
CREATE POLICY prescription_select_authenticated
  ON prescription
  FOR SELECT
  TO authenticated
  USING (true);
