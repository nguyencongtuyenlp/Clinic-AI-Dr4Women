-- Mở quyền SELECT bảng pregnancy cho staff đã đăng nhập.
-- Pattern: mirror 020-024 — anon deny, authenticated allow SELECT only.
-- Bối cảnh: thai sản (LMP/EDD, nguy cơ cao). PII nhạy cảm.
-- Đóng lỗ: trước đây bảng này RLS OFF → anon REST đọc được PII. Bật RLS +
-- chỉ cho authenticated SELECT (dashboard drawer chi tiết BN đọc qua đây).

ALTER TABLE pregnancy ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS pregnancy_select_authenticated ON pregnancy;
CREATE POLICY pregnancy_select_authenticated
  ON pregnancy
  FOR SELECT
  TO authenticated
  USING (true);
