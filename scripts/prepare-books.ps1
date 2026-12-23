# 首次运行前准备公版书数据：
# 从 Project Gutenberg 下载目录、1000 本英文书、中文书和封面。
# 需要：Python 3.10+、curl.exe（Windows 10/11 自带）、网络访问。
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $PSScriptRoot "data"

$python = $env:PYTHON
if (-not $python) {
    $python = "python"
}
if (-not (Get-Command $python -ErrorAction SilentlyContinue)) {
    throw "找不到 Python，请先安装 Python 3.10+，或设置环境变量 PYTHON 指向 python.exe。"
}

$env:PYTHONIOENCODING = "utf-8"
Set-Location $root

& $python (Join-Path $dataDir "download_pg_catalog.py")
if ($LASTEXITCODE -ne 0) { throw "下载 pg_catalog.csv 失败" }

& $python (Join-Path $dataDir "download_books_catalog.py")
if ($LASTEXITCODE -ne 0) { throw "下载英文书籍失败" }

& $python (Join-Path $dataDir "download_chinese_books.py")
if ($LASTEXITCODE -ne 0) { throw "下载中文书籍失败" }

& $python (Join-Path $dataDir "apply_author_map.py")
if ($LASTEXITCODE -ne 0) { throw "处理中文作者名失败" }

# 应用中文书名映射，避免中文书以英文书名或拼音书名显示。
& $python (Join-Path $dataDir "apply_title_map.py")
if ($LASTEXITCODE -ne 0) { throw "处理中文书名失败" }

# 应用中文简介映射，保证导入后的书籍简介为中文。
& $python (Join-Path $dataDir "apply_description_map.py")
if ($LASTEXITCODE -ne 0) { throw "处理中文简介失败" }

& $python (Join-Path $dataDir "download_covers.py")
if ($LASTEXITCODE -ne 0) { throw "下载封面失败" }

Write-Host ""
Write-Host "数据准备完成。下一步："
Write-Host "1. 确认 PostgreSQL 已启动并且 bookhub 数据库存在"
Write-Host "2. mvn -DskipTests package"
Write-Host "3. powershell -ExecutionPolicy Bypass -File scripts\import-books.ps1"
Write-Host "4. 设置 DEEPSEEKFLASH_API_KEY 后启动后端"
