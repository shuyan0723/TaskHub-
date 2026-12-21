# 启动 pgweb（数据库网页查看器），连接本项目的 taskhub 数据库。
# 启动后访问：http://127.0.0.1:8084/
# 默认复用 ManjuForge 自带的 pgweb.exe；如果你想用别的 pgweb，可设置环境变量 PGWEB_EXE。
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$pgweb = $env:PGWEB_EXE
if (-not $pgweb) {
    $pgweb = "C:\Users\User\Desktop\ManjuForge\.local\pgweb\pgweb.exe"
}
if (-not (Test-Path $pgweb)) {
    throw "找不到 pgweb.exe，请设置环境变量 PGWEB_EXE 指向 pgweb 可执行文件。"
}

$occupied = Get-NetTCPConnection -LocalPort 8084 -State Listen -ErrorAction SilentlyContinue
if ($occupied) {
    Write-Host "8084 已在监听，可能已经启动：http://127.0.0.1:8084/"
    exit 0
}

$out = Join-Path $root ".local\pgweb.out.log"
$err = Join-Path $root ".local\pgweb.err.log"
Start-Process -FilePath $pgweb `
    -ArgumentList @(
        "--url=postgresql://taskhub:taskhub@127.0.0.1:5433/taskhub?sslmode=disable",
        "--bind=127.0.0.1",
        "--listen=8084",
        "--skip-open"
    ) `
    -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err | Out-Null
Start-Sleep -Seconds 2
Write-Host "数据库查看器已启动：http://127.0.0.1:8084/"
