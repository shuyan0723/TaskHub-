-- 注册不再强制填写邮箱
ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
