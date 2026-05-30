-- Mở quyền SELECT bảng service_log cho staff đã đăng nhập.
-- Pattern: mirror 020-024 — anon deny, authenticated allow SELECT only.
-- Bối cảnh: log dịch vụ BN dùng (siêu âm/thủ thuật). PII lâm sàng.
-- Đóng lỗ: trước đây bảng này RLS OFF → anon REST đọc được PII. Bật RLS +
-- chỉ cho authenticated SELECT (dashboard drawer chi tiết BN đọc qua đây).

ALTER TABLE service_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_log_select_authenticated ON service_log;
CREATE POLICY service_log_select_authenticated
  ON service_log
  FOR SELECT
  TO authenticated
  USING (true);
