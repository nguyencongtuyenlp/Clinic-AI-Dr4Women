-- Rollback: gỡ policy SELECT cho authenticated trên bảng cskh_action.

DROP POLICY IF EXISTS cskh_action_select_authenticated ON cskh_action;
ALTER TABLE cskh_action DISABLE ROW LEVEL SECURITY;
