$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root
$port = 4189
$listening = netstat -ano | Select-String ":$port" | Select-String "LISTENING"
if ($listening) {
  Write-Host "Server already running: http://127.0.0.1:$port"
} else {
  Start-Process -FilePath "$root\start-server.cmd" -WorkingDirectory $root -WindowStyle Minimized
  Start-Sleep -Seconds 2
  Write-Host "Server started: http://127.0.0.1:$port"
}
