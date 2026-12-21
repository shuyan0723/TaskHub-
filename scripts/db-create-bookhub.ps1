# 创建 BookHub 使用的 bookhub 数据库（如果不存在）。
# 先运行 scripts\db-start.ps1 启动本地 PostgreSQL；本脚本只负责创建数据库，不会删除旧 taskhub。
# 默认用 postgres 超级用户连接；如果你的本地 PostgreSQL 超级用户不同，可设置环境变量 PG_SUPERUSER。
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$pgBin = $env:PG_BIN
if (-not $pgBin) {
    $pgBin = "C:\Users\User\Desktop\ManjuForge\.venv\Lib\site-packages\pgserver\pginstall\bin"
}
$psql = Join-Path $pgBin "psql.exe"
if (-not (Test-Path $psql)) {
    throw "找不到 psql.exe，请设置环境变量 PG_BIN 指向 PostgreSQL 的 bin 目录。"
}

$superuser = $env:PG_SUPERUSER
if (-not $superuser) {
    $superuser = "postgres"
}

$env:PGCLIENTENCODING = "UTF8"
$exists = & $psql -h 127.0.0.1 -p 5433 -U $superuser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='bookhub'"
if ($LASTEXITCODE -ne 0) {
    throw "连接 PostgreSQL 失败，请先运行 scripts\db-start.ps1。"
}
if (($exists | Out-String).Trim() -eq "1") {
    Write-Host "数据库 bookhub 已存在"
    exit 0
}

& $psql -h 127.0.0.1 -p 5433 -U $superuser -d postgres -c "CREATE DATABASE bookhub OWNER taskhub"
if ($LASTEXITCODE -ne 0) {
    throw "创建 bookhub 数据库失败。"
}
Write-Host "数据库 bookhub 已创建（Owner：taskhub）"
