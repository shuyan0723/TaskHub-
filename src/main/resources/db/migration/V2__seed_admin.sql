-- V2：本地开发用默认管理员账号（用户名 admin，密码 admin123）
-- 注意：只在开发/学习环境使用。上线前请修改密码，或不要执行这个种子脚本。
INSERT INTO users (username, email, password_hash, nickname, role)
VALUES (
    'admin',
    'admin@example.com',
    '$2a$10$B5uSdB6FcLyD1FFeqboFlunmJWACmo2CG.gxO.pg4oPI8ZipEXVJu',
    '管理员',
    'ADMIN'
);
