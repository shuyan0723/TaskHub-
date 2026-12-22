-- 邮箱字段已作废，注册只需要账号和密码
ALTER TABLE users DROP COLUMN IF EXISTS email;
