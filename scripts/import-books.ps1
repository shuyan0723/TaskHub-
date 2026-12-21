# 将本机 .local/import 里的公版书导入 bookhub 数据库，并生成章节文件。
# 需要先打包：mvn -DskipTests package
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$jar = Join-Path $root "target\backend-0.0.1-SNAPSHOT.jar"
if (-not (Test-Path $jar)) {
    throw "找不到 $jar，请先执行 mvn -DskipTests package"
}

$javaExe = "java"
if ($env:JAVA_HOME) {
    $candidate = Join-Path $env:JAVA_HOME "bin\java.exe"
    if (Test-Path $candidate) {
        $javaExe = $candidate
    }
}

& $javaExe -jar $jar `
    --spring.main.web-application-type=none `
    --bookhub.import.enabled=true `
    --bookhub.import.source-dir=.local/import `
    --bookhub.storage.root=.local/storage `
    --bookhub.import.exit-after=true

exit $LASTEXITCODE
