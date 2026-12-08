#Requires -Version 5.1
# 发布版构建脚本：构建 Tauri 应用，并把安装包复制到 ./发布版/<版本号>/
# 无输入参数；所有路径与版本逻辑均在脚本内部定义。

$ErrorActionPreference = 'Stop'

function Write-Log {
    param([string]$Level, [string]$Message)
    $ts = Get-Date -Format 'HH:mm:ss'
    $color = 'Gray'
    if ($Level -eq 'ERROR') { $color = 'Red' }
    elseif ($Level -eq 'OK') { $color = 'Green' }
    Write-Host ("[{0}] [{1}] {2}" -f $ts, $Level, $Message) -ForegroundColor $color
}

$projectDir  = $PSScriptRoot
$confPath    = Join-Path $projectDir 'src-tauri\tauri.conf.json'
$bundleRoot  = Join-Path $projectDir 'src-tauri\target\release\bundle'
$releaseRoot = Join-Path $projectDir '发布版'

try {
    Write-Log 'INFO' '开始构建发布版...'

    # 1) 读取版本号：tauri.conf.json 的 version 决定安装包文件名
    if (-not (Test-Path -LiteralPath $confPath)) {
        throw "找不到配置文件：$confPath"
    }
    $conf = Get-Content -LiteralPath $confPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $version = [string]$conf.version
    if ([string]::IsNullOrWhiteSpace($version)) {
        throw "配置文件缺少 version 字段：$confPath"
    }
    Write-Log 'INFO' "版本号：$version"

    # 2) 构建：单作业规避部分环境并发编译第三方 crate 崩溃
    $env:CARGO_BUILD_JOBS = '1'
    Push-Location -LiteralPath $projectDir
    try {
        & npm run tauri build
        if ($LASTEXITCODE -ne 0) {
            throw "构建失败，npm 退出码：$LASTEXITCODE"
        }
    }
    finally {
        Pop-Location
    }
    Write-Log 'OK' '构建成功'

    # 3) 收集安装包产物（MSI + NSIS setup.exe）
    $artifacts = @()
    $msiDir = Join-Path $bundleRoot 'msi'
    $nsisDir = Join-Path $bundleRoot 'nsis'
    if (Test-Path -LiteralPath $msiDir) {
        $artifacts += @(Get-ChildItem -LiteralPath $msiDir -File -Filter '*.msi')
    }
    if (Test-Path -LiteralPath $nsisDir) {
        $artifacts += @(Get-ChildItem -LiteralPath $nsisDir -File -Filter '*-setup.exe')
    }
    if ($artifacts.Count -eq 0) {
        throw "未找到安装包产物，请检查目录：$bundleRoot"
    }

    # 4) 复制到 ./发布版/<版本号>/
    $targetDir = Join-Path $releaseRoot $version
    if (-not (Test-Path -LiteralPath $targetDir)) {
        New-Item -ItemType Directory -Path $targetDir -Force | Out-Null
    }
    foreach ($f in $artifacts) {
        Copy-Item -LiteralPath $f.FullName -Destination $targetDir -Force
        Write-Log 'INFO' ("已复制：{0}" -f $f.Name)
    }
    Write-Log 'OK' ("复制完成：{0} 个文件 -> {1}" -f $artifacts.Count, $targetDir)
}
catch {
    Write-Log 'ERROR' $_.Exception.Message
    exit 1
}
