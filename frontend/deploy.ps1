# 一键部署到阿里云服务器
# 用法：在 frontend 目录下执行  .\deploy.ps1
param(
    [string]$InstanceId = "your-ecs-instance-id",
    [string]$RemoteDir  = "/www/wwwroot/frontend/audit"
)

$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here

Write-Host "[1/4] 构建单文件版..." -ForegroundColor Cyan
pnpm build:single
if ($LASTEXITCODE -ne 0) { throw "构建失败" }

$artifact = Join-Path $here "dist\单页版.html"
if (-not (Test-Path $artifact)) { throw "找不到构建产物：$artifact" }
$size = [math]::Round((Get-Item $artifact).Length / 1KB)
Write-Host "      产物 $size KB" -ForegroundColor DarkGray

Write-Host "[2/4] 上传到服务器..." -ForegroundColor Cyan
# 上传前先清掉临时文件，避免 CLI 的覆盖确认卡住
workbench exec --instance-id $InstanceId --command "rm -f /tmp/audit-demo.html" | Out-Null
workbench upload $artifact /tmp/audit-demo.html --instance-id $InstanceId
if ($LASTEXITCODE -ne 0) { throw "上传失败" }

Write-Host "[3/4] 安装到 web 目录..." -ForegroundColor Cyan
$cmd = "mkdir -p $RemoteDir && mv -f /tmp/audit-demo.html $RemoteDir/index.html && chown -R www:www $RemoteDir && chmod 644 $RemoteDir/index.html && ls -l $RemoteDir"
workbench exec --instance-id $InstanceId --command $cmd
if ($LASTEXITCODE -ne 0) { throw "安装失败" }

Write-Host "[4/4] 校验线上文件..." -ForegroundColor Cyan
$tmp = Join-Path $env:TEMP "audit-verify.html"
curl.exe -sS --max-time 20 "https://your-domain.example.com/" -o $tmp
$localHash = (Get-FileHash $artifact -Algorithm SHA256).Hash
$remoteHash = (Get-FileHash $tmp -Algorithm SHA256).Hash
if ($localHash -eq $remoteHash) {
    Write-Host "      校验通过，哈希一致" -ForegroundColor Green
    Write-Host ""
    Write-Host "已上线： https://your-domain.example.com/" -ForegroundColor Green
} else {
    Write-Host "      哈希不一致，线上可能还是旧版本（缓存或路径问题）" -ForegroundColor Yellow
    Write-Host "      本地 $localHash"
    Write-Host "      线上 $remoteHash"
}
