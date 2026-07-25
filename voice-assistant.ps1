<#
.SYNOPSIS
  Voice Assistant — One File to Install & Launch
.DESCRIPTION
  Single PowerShell script that acts as BOTH installer and launcher.
  
  MODES:
    No args / -Install    → Install: detect Node.js, npm ci, build, create shortcuts
    -Launch               → Launch: start the built app
    -Update               → Update: git pull + rebuild
    -Clean                → Clean: remove all built files
    -Help                 → Show this help

  Behavior: if no args given and app is built → launch.
            if no args given and app NOT built → install then launch.
.NOTES
  The CI pipeline compiles this script to Voice-Assistant.exe using ps2exe.
  Version: 1.0.0
#>

param(
  [switch]$Install,
  [switch]$Launch,
  [switch]$Update,
  [switch]$Clean,
  [switch]$Help
)

$Host.UI.RawUI.WindowTitle = "Voice Assistant"
$Host.UI.RawUI.BackgroundColor = "DarkBlue"
$Host.UI.RawUI.ForegroundColor = "White"
$ErrorActionPreference = "Stop"

# ---- Helpers ----
function Write-Header { param([string]$T)
  Write-Host "`n============================================================" -ForegroundColor Cyan
  Write-Host "  $T" -ForegroundColor Cyan
  Write-Host "============================================================`n" -ForegroundColor Cyan
}
function Write-Step { param([string]$T) Write-Host "[STEP] $T" -ForegroundColor Yellow }
function Write-Ok   { param([string]$T) Write-Host "  [OK] $T" -ForegroundColor Green }
function Write-Err  { param([string]$T) Write-Host "  [ERROR] $T" -ForegroundColor Red }
function Write-Info { param([string]$T) Write-Host "  $T" -ForegroundColor Gray }

function Keep-Open {
  Write-Host "`n------------------------------------------------------------" -ForegroundColor Cyan
  Write-Host "Press ANY KEY to close..." -ForegroundColor Cyan
  Write-Host "------------------------------------------------------------" -ForegroundColor Cyan
  $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
  exit $global:ExitCode
}

# ---- Config ----
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir = $ScriptDir
$DistDir = Join-Path $AppDir "dist-electron"
$NodeMinVersion = 18

# ---- Find Node.js ----
function Find-Node {
  # Check PATH first
  $node = Get-Command "node" -ErrorAction SilentlyContinue
  if ($node) { return $node.Source }

  # Check common locations
  $paths = @(
    "$env:ProgramFiles\nodejs\node.exe",
    "${env:ProgramFiles(x86)}\nodejs\node.exe",
    "$env:LocalAppData\Programs\nodejs\node.exe",
    "$env:ChocolateyInstall\bin\node.exe"
  )
  foreach ($p in $paths) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

function Install-NodeJs {
  Write-Step "Node.js not found. Downloading Node.js LTS..."
  $tempDir = Join-Path $env:TEMP "nodejs-install"
  New-Item -ItemType Directory -Force -Path $tempDir | Out-Null
  $msiPath = Join-Path $tempDir "node.msi"

  try {
    Write-Info "Downloading (this may take a minute)..."
    Invoke-WebRequest -Uri "https://nodejs.org/dist/v20.18.0/node-v20.18.0-x64.msi" -OutFile $msiPath -UseBasicParsing
    Write-Ok "Downloaded. Installing..."

    Start-Process msiexec.exe -ArgumentList "/i `"$msiPath`" /quiet /norestart" -Wait -NoNewWindow
    Remove-Item -Recurse -Force $tempDir -ErrorAction SilentlyContinue

    # Refresh PATH
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
    $node = Get-Command "node" -ErrorAction SilentlyContinue
    if ($node) {
      Write-Ok "Node.js installed: $($node.Source)"
      return $node.Source
    }
  }
  catch {
    Write-Err "Failed to install Node.js automatically."
    Write-Info "Download from: https://nodejs.org (v20 LTS)"
    Write-Info "Then run this installer again."
  }
  return $null
}

# ---- Find App .exe ----
function Find-AppExe {
  # Check various locations
  $candidates = @(
    Join-Path $DistDir "Voice Assistant-1.0.0.exe"
    Join-Path $DistDir "Voice Assistant Setup 1.0.0.exe"
    Join-Path $DistDir "Voice Assistant.exe"
    Join-Path $DistDir "win-unpacked\Voice Assistant.exe"
    Join-Path $AppDir "Voice Assistant.exe"
    "$env:LocalAppData\Voice Assistant\Voice Assistant.exe"
  )
  foreach ($c in $candidates) {
    if (Test-Path $c) { return $c }
  }
  return $null
}

# ---- Install ----
function Do-Install {
  Write-Header "Voice Assistant — Installer"

  # 1. Find/install Node.js
  $nodePath = Find-Node
  if (-not $nodePath) {
    $nodePath = Install-NodeJs
    if (-not $nodePath) { $global:ExitCode = 1; return }
  }

  $nodeVer = & $nodePath --version
  Write-Ok "Node.js: $nodeVer"

  # Parse major version
  if ($nodeVer -match 'v(\d+)') {
    $major = [int]$Matches[1]
    if ($major -lt $NodeMinVersion) {
      Write-Err "Node.js $nodeVer is too old. Need v$NodeMinVersion+"
      $global:ExitCode = 1; return
    }
  }

  # 2. Check package.json
  if (-not (Test-Path (Join-Path $AppDir "package.json"))) {
    Write-Err "package.json not found in: $AppDir"
    Write-Info "Make sure this script is in the voice-assistant-v2 folder"
    $global:ExitCode = 1; return
  }

  # 3. Install dependencies
  Write-Step "Installing dependencies..."
  Set-Location $AppDir
  & "npm" install --loglevel=warn 2>&1 | ForEach-Object { Write-Info $_ }
  if ($LASTEXITCODE -ne 0) {
    Write-Err "npm install failed. Check internet connection."
    $global:ExitCode = 1; return
  }
  Write-Ok "Dependencies installed"

  # 4. Build
  Write-Step "Building production app..."
  & "npm" run build 2>&1 | ForEach-Object { Write-Info $_ }
  if ($LASTEXITCODE -ne 0) {
    Write-Err "Build failed."
    $global:ExitCode = 1; return
  }
  Write-Ok "Build complete"

  # 5. Build Windows installer
  Write-Step "Building Windows installer..."
  & "npm" run electron:build 2>&1 | ForEach-Object { Write-Info $_ }
  if ($LASTEXITCODE -ne 0) {
      Write-Err "Installer build failed (this is OK for dev — app built fine)"
      Write-Info "You can still launch the dev build."
  } else {
    Write-Ok "Installer created in: $DistDir"
  }

  # 6. Create desktop shortcut
  $appExe = Find-AppExe
  if ($appExe) {
    $shortcutPath = Join-Path $env:USERPROFILE "Desktop\Voice Assistant.lnk"
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = "powershell"
    $shortcut.Arguments = "-NoExit -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Launch"
    $shortcut.IconLocation = "$appExe, 0"
    $shortcut.WorkingDirectory = $AppDir
    $shortcut.Save()
    Write-Ok "Desktop shortcut created"
  }

  Write-Header "Installation Complete!"
  Write-Info "App built in: $DistDir"
  Write-Info "Double-click the desktop shortcut or run this script again to launch."

  # Auto-launch?
  Write-Host "`nLaunch now? (Y/N) " -ForegroundColor Yellow -NoNewline
  $key = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
  if ($key.Key -eq 'Y' -or $key.Key -eq 'y') {
    Do-Launch
  }
}

# ---- Launch ----
function Do-Launch {
  Write-Header "Voice Assistant — Launcher"

  $appExe = Find-AppExe
  if (-not $appExe) {
    Write-Err "App not built yet."
    Write-Info "Running installer first..."
    Do-Install
    return
  }

  Write-Ok "Found: $appExe"
  Write-Step "Starting Voice Assistant..."
  Start-Process -FilePath $appExe
  Write-Ok "App launched! Check your taskbar / system tray."
}

# ---- Update ----
function Do-Update {
  Write-Header "Voice Assistant — Update"

  if (Test-Path (Join-Path $AppDir ".git")) {
    Write-Step "Pulling latest changes..."
    Set-Location $AppDir
    & "git" pull 2>&1 | ForEach-Object { Write-Info $_ }
    Write-Ok "Updated"
  } else {
    Write-Info "Not a git repository. Download the latest from GitHub."
  }

  Do-Install
}

# ---- Clean ----
function Do-Clean {
  Write-Header "Voice Assistant — Clean"

  $targets = @(
    Join-Path $AppDir "node_modules"
    Join-Path $AppDir "dist"
    Join-Path $AppDir "dist-electron"
    Join-Path $AppDir ".vite"
  )

  foreach ($t in $targets) {
    if (Test-Path $t) {
      Remove-Item -Recurse -Force $t -ErrorAction SilentlyContinue
      Write-Ok "Removed: $t"
    }
  }

  Write-Ok "Clean complete. Run this script again to reinstall."
}

# ---- Help ----
function Do-Help {
  Write-Header "Voice Assistant — Help"
  Write-Info "USAGE:"
  Write-Info "  Double-click this script     → Auto-detect: install or launch"
  Write-Info "  Right-click → Run with PowerShell  → Same as double-click"
  Write-Info ""
  Write-Info "FLAGS:"
  Write-Info "  -Install    Force install/rebuild"
  Write-Info "  -Launch     Launch the app (if built)"
  Write-Info "  -Update     Git pull + rebuild"
  Write-Info "  -Clean      Remove node_modules and build artifacts"
  Write-Info "  -Help       Show this message"
  Write-Info ""
  Write-Info "WORKFLOW:"
  Write-Info "  1. Download Voice-Assistant.exe"
  Write-Info "  2. Double-click → auto-installs Node.js + builds app"
  Write-Info "  3. Double-click again → launches the app"
  Write-Info ""
  Write-Info "Build outputs go to: $DistDir"
}

# ---- Main ----
$global:ExitCode = 0

try {
  if ($Help) { Do-Help; Keep-Open; return }

  # Handle mode selection
  if ($Clean)      { Do-Clean }
  elseif ($Update) { Do-Update }
  elseif ($Install) { Do-Install }
  elseif ($Launch)  { Do-Launch }
  else {
    # Auto-detect: if app is built, launch; otherwise install
    $appExe = Find-AppExe
    if ($appExe) {
      Write-Info "App found. Launching..."
      Do-Launch
    } else {
      Write-Info "App not found. Installing..."
      Do-Install
    }
  }
}
catch {
  Write-Err "Unhandled error: $_"
  $global:ExitCode = 1
}

Keep-Open