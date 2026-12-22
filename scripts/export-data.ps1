# 把当前电脑已经准备好的书籍数据打包，供另一台电脑使用。
# 数据包只包含：.local/import（catalog.json + texts）和 .local/storage/covers（封面）。
# 章节正文会在新电脑执行 scripts\import-books.ps1 时重新生成。
param(
    [string]$OutputPath
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$importDir = Join-Path $root ".local\import"
$coversDir = Join-Path $root ".local\storage\covers"
$catalog = Join-Path $importDir "catalog.json"
$textsDir = Join-Path $importDir "texts"

if (-not (Test-Path -LiteralPath $catalog)) {
    throw "找不到 $catalog，请先在当前电脑准备好书籍数据。"
}
if (-not (Test-Path -LiteralPath $textsDir)) {
    throw "找不到 $textsDir，请先在当前电脑准备好书籍文本。"
}
if (-not (Test-Path -LiteralPath $coversDir)) {
    throw "找不到 $coversDir，请先运行 scripts\prepare-books.ps1 下载封面。"
}

$entries = Get-Content -LiteralPath $catalog -Raw -Encoding UTF8 | ConvertFrom-Json
$bookCount = @($entries).Count
$coverCount = @(Get-ChildItem -LiteralPath $coversDir -File -Filter "*.jpg").Count

if (-not $OutputPath) {
    $exportDir = Join-Path $root ".local\export"
    New-Item -ItemType Directory -Path $exportDir -Force | Out-Null
    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $OutputPath = Join-Path $exportDir "BookHub-data-$stamp.zip"
}
elseif (-not [System.IO.Path]::IsPathRooted($OutputPath)) {
    $OutputPath = Join-Path $root $OutputPath
}

$outputFullPath = [System.IO.Path]::GetFullPath($OutputPath)
$outputDir = Split-Path -Parent $outputFullPath
if ($outputDir) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}
if (Test-Path -LiteralPath $outputFullPath) {
    Remove-Item -LiteralPath $outputFullPath -Force
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Add-FolderToZip {
    param(
        [System.IO.Compression.ZipArchive]$Zip,
        [string]$SourceDir,
        [string]$EntryPrefix
    )

    $sourceFull = [System.IO.Path]::GetFullPath($SourceDir)
    Get-ChildItem -LiteralPath $sourceFull -Recurse -File | ForEach-Object {
        $relative = $_.FullName.Substring($sourceFull.Length).TrimStart('\', '/').Replace('\', '/')
        $entryName = "$EntryPrefix/$relative"
        [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
            $Zip,
            $_.FullName,
            $entryName,
            [System.IO.Compression.CompressionLevel]::Optimal
        ) | Out-Null
    }
}

$zip = [System.IO.Compression.ZipFile]::Open($outputFullPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    Add-FolderToZip -Zip $zip -SourceDir $importDir -EntryPrefix ".local/import"
    Add-FolderToZip -Zip $zip -SourceDir $coversDir -EntryPrefix ".local/storage/covers"

    $readme = $zip.CreateEntry("数据包说明.txt")
    $writer = New-Object System.IO.StreamWriter(
        $readme.Open(),
        (New-Object System.Text.UTF8Encoding($true))
    )
    try {
        $writer.WriteLine("BookHub 书籍数据包")
        $writer.WriteLine("")
        $writer.WriteLine("使用方法：")
        $writer.WriteLine("1. 把本压缩包解压到新电脑的项目根目录。")
        $writer.WriteLine("2. 确认存在 .local/import/catalog.json 和 .local/storage/covers/。")
        $writer.WriteLine("3. 在项目根目录执行 scripts\\import-books.ps1。")
        $writer.WriteLine("")
        $writer.WriteLine("注意：本数据包不包含数据库和用户数据。")
        $writer.WriteLine("如果还要迁移账号、书架、金币和 AI 对话，请另外使用 pg_dump 备份数据库。")
    }
    finally {
        $writer.Dispose()
    }
}
finally {
    $zip.Dispose()
}

$sizeMb = [math]::Round((Get-Item -LiteralPath $outputFullPath).Length / 1MB, 1)
$hash = (Get-FileHash -LiteralPath $outputFullPath -Algorithm SHA256).Hash

Write-Host "数据包已生成：$outputFullPath"
Write-Host "书籍数量：$bookCount"
Write-Host "封面数量：$coverCount"
Write-Host "压缩包大小：$sizeMb MB"
Write-Host "SHA256：$hash"
Write-Host ""
Write-Host "把这个压缩包发给对方，对方解压到项目根目录后执行："
Write-Host "mvn -DskipTests package"
Write-Host "powershell -ExecutionPolicy Bypass -File scripts\import-books.ps1"
