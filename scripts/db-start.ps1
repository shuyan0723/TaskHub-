# 启动本项目的本地 PostgreSQL（端口 5433）。
# 默认复用 ManjuForge 自带的 PostgreSQL 16 二进制；如果你自己装了 PostgreSQL，可设置环境变量 PG_BIN 指向它的 bin 目录。
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$pgBin = $env:PG_BIN
if (-not $pgBin) {
    $pgBin = "C:\Users\User\Desktop\ManjuForge\.venv\Lib\site-packages\pgserver\pginstall\bin"
}
if (-not (Test-Path (Join-Path $pgBin "pg_ctl.exe"))) {
    throw "找不到 PostgreSQL 的 pg_ctl.exe，请设置环境变量 PG_BIN 指向 PostgreSQL 的 bin 目录。"
}

$data = Join-Path $root ".local\pgdata"
if (-not (Test-Path (Join-Path $data "PG_VERSION"))) {
    throw "数据目录不存在：$data（需要先 initdb 初始化）"
}

& (Join-Path $pgBin "pg_ctl.exe") status -D $data *> $null
if ($LASTEXITCODE -eq 0) {
    Write-Host "PostgreSQL 已经在运行（127.0.0.1:5433）"
    exit 0
}

$log = Join-Path $root ".local\pg.log"
$out = Join-Path $root ".local\pgctl.out.log"
$err = Join-Path $root ".local\pgctl.err.log"
$p = Start-Process -FilePath (Join-Path $pgBin "pg_ctl.exe") `
    -ArgumentList @("start", "-D", $data, "-l", $log, "-o", "`"-p 5433 -c listen_addresses=127.0.0.1`"") `
    -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err -PassThru
$p.WaitForExit(20000) | Out-Null
Start-Sleep -Seconds 1
Write-Host "PostgreSQL 已启动：127.0.0.1:5433（数据库 taskhub，用户 taskhub / taskhub）"
