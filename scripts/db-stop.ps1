# 停止本项目的本地 PostgreSQL（端口 5433）。
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$pgBin = $env:PG_BIN
if (-not $pgBin) {
    $pgBin = "C:\Users\User\Desktop\ManjuForge\.venv\Lib\site-packages\pgserver\pginstall\bin"
}

& (Join-Path $pgBin "pg_ctl.exe") stop -D (Join-Path $root ".local\pgdata") -m fast
