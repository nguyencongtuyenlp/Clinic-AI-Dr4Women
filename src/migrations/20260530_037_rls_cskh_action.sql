-- Mở quyền SELECT bảng cskh_action cho staff đã đăng nhập.
-- Pattern: mirror 020-024 — anon deny, authenticated allow SELECT only.
-- Bối cảnh: log CSKH tương tác với BN (~31k dòng). PII liên hệ.
-- Đóng lỗ: trước đây bảng này RLS OFF → anon REST đọc được PII. Bật RLS +
-- chỉ cho authenticated SELECT (dashboard drawer chi tiết BN đọc qua đây).

ALTER TABLE cskh_action ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cskh_action_select_authenticated ON cskh_action;
CREATE POLICY cskh_action_select_authenticated
  ON cskh_action
  FOR SELECT
  TO authenticated
  USING (true);
