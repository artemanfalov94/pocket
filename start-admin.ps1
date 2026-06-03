$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$port = 4189
$listening = netstat -ano | Select-String ":$port" | Select-String "LISTENING"
if (-not $listening) {
  Start-Process -FilePath "$root\start-server.cmd" -WorkingDirectory $root -WindowStyle Minimized
  Start-Sleep -Seconds 2
}

Start-Process "http://127.0.0.1:$port/admin.html"
Write-Host "Admin panel: http://127.0.0.1:$port/admin.html"
Write-Host "Game:        http://127.0.0.1:$port"
