<#
.SYNOPSIS
  Local-network development for JUSTSAFE Trivia: phones on the same Wi-Fi open the app
  served by this computer. Free: no domain, hosting or HTTPS.

.DESCRIPTION
  Phones open ONE address: http://<this computer's LAN IP>:5199 (Vite). Vite forwards /api
  (HTTP) and /ws (WebSockets) to Django on 127.0.0.1:8000, which stays private, like
  Mailpit. This script:
    - finds the right LAN address (Wi-Fi / Ethernet with a gateway; virtual adapters such as
      VirtualBox, Hyper-V, WSL or VMware are ignored);
    - checks that the network is "Private" and that the firewall allows port 5199;
    - prints the addresses to open and the commands to start everything;
    - with -Start, opens Django and Vite in two new windows, already configured;
    - with -AddFirewallRule (run from an ADMINISTRATOR PowerShell), creates the inbound rule
      for TCP 5199, Private profile, local subnet only.

.EXAMPLE
  .\scripts\lan-dev.ps1                 # show address, checks and commands
  .\scripts\lan-dev.ps1 -Start          # also start Django and Vite (new windows)
  .\scripts\lan-dev.ps1 -Start -Mailpit # Django sends account emails to Mailpit
  .\scripts\lan-dev.ps1 -AddFirewallRule   # once, as administrator
#>
param(
  [switch]$Start,
  [switch]$Mailpit,
  [switch]$AddFirewallRule
)

$ErrorActionPreference = 'Stop'
$Port = 5199
$RuleName = 'JUSTSAFE Trivia dev (TCP 5199)'
$Root = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root 'backend'
$Frontend = Join-Path $Root 'justsafe-trivia-app'

function Find-LanAddress {
  $virtual = 'VirtualBox|Hyper-V|vEthernet|VMware|WSL|Loopback|Bluetooth|TAP|Tailscale|ZeroTier'
  $configs = Get-NetIPConfiguration | Where-Object {
    $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' -and
    $_.InterfaceDescription -notmatch $virtual -and $_.InterfaceAlias -notmatch $virtual
  }
  foreach ($config in $configs) {
    $ip = $config.IPv4Address | Where-Object { $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1
    if ($ip) { return [pscustomobject]@{ Address = $ip.IPAddress; Alias = $config.InterfaceAlias; Index = $config.InterfaceIndex } }
  }
  return $null
}

$lan = Find-LanAddress
if (-not $lan) {
  Write-Host 'No local network address found: is this computer connected to the Wi-Fi?' -ForegroundColor Red
  exit 1
}
$Ip = $lan.Address
$Origin = "http://${Ip}:$Port"

if ($AddFirewallRule) {
  $admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
    [Security.Principal.WindowsBuiltInRole]::Administrator)
  if (-not $admin) {
    Write-Host 'Creating the firewall rule needs an ADMINISTRATOR PowerShell. Open one and run:' -ForegroundColor Yellow
    Write-Host "  & '$PSCommandPath' -AddFirewallRule"
    exit 1
  }
  if (Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue) {
    Write-Host "The firewall rule '$RuleName' already exists." -ForegroundColor Green
  } else {
    New-NetFirewallRule -DisplayName $RuleName -Direction Inbound -Protocol TCP -LocalPort $Port `
      -Action Allow -Profile Private -RemoteAddress LocalSubnet | Out-Null
    Write-Host "Created firewall rule '$RuleName' (inbound TCP $Port, Private networks, local subnet only)." -ForegroundColor Green
  }
}

# --- Checks -------------------------------------------------------------------------------
$category = (Get-NetConnectionProfile -InterfaceIndex $lan.Index -ErrorAction SilentlyContinue).NetworkCategory
$rule = Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue

Write-Host ''
Write-Host 'JUSTSAFE Trivia - local network development' -ForegroundColor Cyan
Write-Host "  Network adapter : $($lan.Alias)"
Write-Host "  LAN address     : $Ip"
if ($category -eq 'Private') {
  Write-Host '  Network profile : Private (OK)' -ForegroundColor Green
} else {
  Write-Host "  Network profile : $category - phones may be blocked. Settings > Network > Wi-Fi > this network > Private." -ForegroundColor Yellow
}
if ($rule) {
  Write-Host "  Firewall rule   : '$RuleName' present (OK)" -ForegroundColor Green
} else {
  Write-Host "  Firewall rule   : missing - run once in an ADMINISTRATOR PowerShell:" -ForegroundColor Yellow
  Write-Host "                    & '$PSCommandPath' -AddFirewallRule"
}

# --- What to start ----------------------------------------------------------------------------
$djangoEnv = @(
  "`$env:DJANGO_ALLOWED_HOSTS='localhost,127.0.0.1,$Ip'",
  "`$env:DJANGO_FRONTEND_URL='$Origin'"
)
if ($Mailpit) {
  $djangoEnv += "`$env:DJANGO_EMAIL_BACKEND='smtp'", "`$env:DJANGO_EMAIL_HOST='127.0.0.1'", "`$env:DJANGO_EMAIL_PORT='1025'"
}
$djangoCommand = ($djangoEnv + '.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000') -join '; '
$viteCommand = 'npm run dev:lan'

Write-Host ''
Write-Host 'Open on the phone (same Wi-Fi):' -ForegroundColor Cyan
Write-Host "  App              : $Origin/"
Write-Host "  Connection check : $Origin/connection-check"
Write-Host ''
Write-Host 'Services (Django and Mailpit stay private to this computer):' -ForegroundColor Cyan
Write-Host "  Django (backend\)            : $djangoCommand"
Write-Host "  Vite (justsafe-trivia-app\)  : $viteCommand"
if ($Mailpit) { Write-Host '  Mailpit                      : mailpit --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025' }

if ($Start) {
  Start-Process powershell -WorkingDirectory $Backend -ArgumentList '-NoExit', '-Command', $djangoCommand
  Start-Process powershell -WorkingDirectory $Frontend -ArgumentList '-NoExit', '-Command', $viteCommand
  Write-Host ''
  Write-Host 'Started Django and Vite in two new windows. Close those windows to stop them.' -ForegroundColor Green
}
