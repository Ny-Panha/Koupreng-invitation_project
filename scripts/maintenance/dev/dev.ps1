#!/usr/bin/env pwsh
# ==============================================================================
# Koupreng Project - Full Stack Windows Dev Orchestrator
# Author: Nha & Antigravity
# Environment: Windows (PowerShell 5.1+ / PowerShell Core)
# Runs: Backend (:8080) + Frontend User (:5173) + Frontend Admin (:5174)
# ==============================================================================

param (
    [Alias("admin", "admin-only")]
    [switch]$AdminOnly,

    [Alias("user", "user-only")]
    [switch]$UserOnly,

    [switch]$Ngrok,

    [switch]$NoNgrok,

    [switch]$Bot,

    [Alias("no-install", "fast")]
    [switch]$SkipInstall,

    [Alias("window")]
    [switch]$NewWindow,

    [Alias("h", "?")]
    [switch]$Help
)

$ErrorActionPreference = "Continue"

# Parse raw args in case flags were passed in Linux style (--admin, --ngrok, etc.)
foreach ($arg in $args) {
    switch ($arg) {
        "--admin"       { $AdminOnly = $true; $UserOnly = $false }
        "--admin-only"  { $AdminOnly = $true; $UserOnly = $false }
        "--user"        { $UserOnly = $true; $AdminOnly = $false }
        "--user-only"   { $UserOnly = $true; $AdminOnly = $false }
        "--ngrok"       { $Ngrok = $true }
        "--no-ngrok"    { $NoNgrok = $true }
        "--bot"          { $Bot = $true }
        "--skip-install" { $SkipInstall = $true }
        "--fast"         { $SkipInstall = $true }
        "--no-install"   { $SkipInstall = $true }
        "--new-window"   { $NewWindow = $true }
        "--help"        { $Help = $true }
        "-h"            { $Help = $true }
    }
}

if ($Help) {
    Write-Host "Usage: .\run-local-stack.ps1 [OPTIONS]" -ForegroundColor White
    Write-Host ""
    Write-Host "Options:"
    Write-Host "  -Admin, -AdminOnly, --admin      Run Backend + Frontend Admin only"
    Write-Host "  -User, -UserOnly, --user         Run Backend + Frontend User only"
    Write-Host "  -Ngrok, --ngrok                  Launch ngrok tunnel for Frontend (:5173)"
    Write-Host "  -NoNgrok, --no-ngrok             Run locally without tunnel (default)"
    Write-Host "  -Bot, --bot                      Launch Telegram Bot service (:8000)"
    Write-Host "  -NewWindow                       Launch each service in a separate terminal window"
    Write-Host "  -Help, -h, --help                Show this help message"
    exit 0
}

# Resolve root directory
$ScriptDir = Split-Path -Parent $PSCommandPath
if (-not $ScriptDir) { $ScriptDir = $PSScriptRoot }
$RootDir = (Resolve-Path (Join-Path $ScriptDir "..\..\..")).Path
Set-Location $RootDir

# Mode configuration
$RunUser = $true
$RunAdmin = $true

if ($AdminOnly) {
    $RunAdmin = $true
    $RunUser = $false
}
if ($UserOnly) {
    $RunUser = $true
    $RunAdmin = $false
}

$EnableNgrok = [bool]($Ngrok -and (-not $NoNgrok))
$EnableBot = [bool]$Bot

# Load .env if present
$EnvFile = Join-Path $RootDir ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        $line = $_.Trim()
        if ($line -and -not $line.StartsWith("#") -and $line -match '^\s*([^#=]+)=(.*)$') {
            $key = $matches[1].Trim()
            $val = $matches[2].Trim()
            if (($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))) {
                $val = $val.Substring(1, $val.Length - 2)
            }
            [System.Environment]::SetEnvironmentVariable($key, $val, "Process")
        }
    }
}

if (-not $env:SPRING_PROFILES_ACTIVE) {
    $env:SPRING_PROFILES_ACTIVE = "dev"
}

# This local database has applied repair migrations that are not present in every checkout.
# Ignore only applied migrations missing from the local migration directory; keep checksum validation for resolved files.
$env:SPRING_FLYWAY_IGNORE_MIGRATION_PATTERNS = "*:missing"

$java25 = Get-ChildItem "C:\Program Files\Eclipse Adoptium\jdk-25*" -Directory -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending |
    Select-Object -First 1
if ($java25) {
    $env:JAVA_HOME = $java25.FullName
    $env:Path = "$($java25.FullName)\bin;$env:Path"
    Write-Host "  Using Java 25: $($java25.FullName)" -ForegroundColor Green
}

Write-Host "======================================================" -ForegroundColor Cyan
Write-Host "   KOUPRENG FULL STACK DEV RUNNER (WINDOWS)" -ForegroundColor Yellow
Write-Host "======================================================" -ForegroundColor Cyan

# Function to free busy port
function Free-Port {
    param([int]$Port)
    try {
        $conns = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
        if ($conns) {
            foreach ($conn in $conns) {
                if ($conn.OwningProcess -and $conn.OwningProcess -gt 4) {
                    Write-Host "  [*] Freeing busy port :$Port (PID $($conn.OwningProcess))..." -ForegroundColor Yellow
                    Start-Process -FilePath "taskkill.exe" -ArgumentList "/PID $($conn.OwningProcess) /T /F" -NoNewWindow -Wait -ErrorAction SilentlyContinue 2>$null
                }
            }
            Start-Sleep -Milliseconds 500
        }
    } catch {
        $lines = netstat -ano | Select-String ":$Port\s+.*LISTENING\s+(\d+)"
        foreach ($line in $lines) {
            $pidMatch = $line.Matches[0].Groups[1].Value
            if ($pidMatch -and [int]$pidMatch -gt 4) {
                Write-Host "  [*] Freeing busy port :$Port (PID $pidMatch)..." -ForegroundColor Yellow
                Start-Process -FilePath "taskkill.exe" -ArgumentList "/PID $pidMatch /T /F" -NoNewWindow -Wait -ErrorAction SilentlyContinue 2>$null
            }
        }
    }
}

# Track child process IDs for graceful shutdown
$ProcessIds = [System.Collections.Generic.List[int]]::new()
$script:StartedDatabaseByScript = $false
$script:DatabaseProcId = $null
$script:DatabaseBinDir = $null

function Test-DatabasePort {
    $tcpClient = New-Object System.Net.Sockets.TcpClient
    try {
        $asyncResult = $tcpClient.BeginConnect("127.0.0.1", 3306, $null, $null)
        if ($asyncResult.AsyncWaitHandle.WaitOne(1000, $false)) {
            $tcpClient.EndConnect($asyncResult)
            return $tcpClient.Connected
        }
        return $false
    } catch {
        return $false
    } finally {
        $tcpClient.Dispose()
    }
}

function Wait-DatabaseReady {
    param([int]$TimeoutSeconds = 30)
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    do {
        if (Test-DatabasePort) { return $true }
        if ($timer.Elapsed.TotalSeconds -ge $TimeoutSeconds) { return $false }
        Start-Sleep -Milliseconds 500
    } while ($true)
}

# 1. Database Check & Start
Write-Host "`n[1/4] Checking Database Service..." -ForegroundColor White
$isPortOpen = Test-DatabasePort
if ($isPortOpen) {
    Write-Host "  [OK] MariaDB/MySQL is already running on port 3306" -ForegroundColor Green
} else {
    $dbService = Get-Service -Name "MySQL*", "MariaDB*" -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq "Running" }
    if ($dbService) {
        Write-Host "  [*] Waiting for database service ($($dbService[0].DisplayName)) to accept connections..." -ForegroundColor Yellow
    } else {
        $stoppedService = Get-Service -Name "MySQL*", "MariaDB*" -ErrorAction SilentlyContinue | Where-Object { $_.Status -ne "Running" } | Select-Object -First 1
        if ($stoppedService) {
            Write-Host "  [*] Starting database service ($($stoppedService.Name))..." -ForegroundColor Yellow
            try {
                Start-Service -Name $stoppedService.Name -ErrorAction Stop
            } catch {
                throw "Cannot start database service '$($stoppedService.Name)'. Open PowerShell as Administrator and run: Start-Service -Name '$($stoppedService.Name)'. Then rerun .\run-local-stack.ps1 in your normal terminal. Windows error: $($_.Exception.Message)"
            }
        } else {
            # Auto-start Laragon MySQL if available
            $laragonMysqld = Get-ChildItem "C:\laragon\bin\mysql\*\bin\mysqld.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($laragonMysqld) {
                Write-Host "  [*] Auto-starting Laragon MySQL server..." -ForegroundColor Yellow
                $binDir = $laragonMysqld.Directory.FullName
                $baseDir = $laragonMysqld.Directory.Parent.FullName
                $myIni = Join-Path $baseDir "my.ini"
                $argList = if (Test-Path $myIni) { "--defaults-file=`"$myIni`"" } else { "" }
                
                $proc = Start-Process -FilePath $laragonMysqld.FullName -ArgumentList $argList -PassThru -WindowStyle Hidden
                if ($proc) {
                    $script:StartedDatabaseByScript = $true
                    $script:DatabaseProcId = $proc.Id
                    $script:DatabaseBinDir = $binDir

                    Write-Host "  [*] Waiting for MySQL on port 3306 (PID $($proc.Id))..." -ForegroundColor Yellow
                }
            } elseif (Test-Path "C:\laragon") {
                Write-Host "  [!] Port 3306 is not open. Please open Laragon and click 'Start All'!" -ForegroundColor Yellow
            } else {
                Write-Host "  [!] Port 3306 is not open. Ensure MariaDB/MySQL or XAMPP/Laragon is started." -ForegroundColor Yellow
            }
        }
    }
    if (-not (Wait-DatabaseReady)) {
        if ($script:DatabaseProcId) {
            Stop-Process -Id $script:DatabaseProcId -ErrorAction SilentlyContinue
        }
        throw "Database is not accepting connections at 127.0.0.1:3306 after 30 seconds. Check the MySQL service and its error log before starting the backend."
    }
    Write-Host "  [OK] Database is accepting connections on port 3306" -ForegroundColor Green
}

function Cleanup {
    Write-Host "`n`n[STOP] Shutting down all Koupreng dev services..." -ForegroundColor Yellow
    foreach ($procId in $ProcessIds) {
        if ($procId -and (Get-Process -Id $procId -ErrorAction SilentlyContinue)) {
            Start-Process -FilePath "taskkill.exe" -ArgumentList "/PID $procId /T /F" -NoNewWindow -Wait -ErrorAction SilentlyContinue 2>$null
        }
    }

    # Auto-stop Database if it was started by this script
    if ($script:StartedDatabaseByScript) {
        Write-Host "  [*] Stopping auto-started Database..." -ForegroundColor Yellow
        if ($script:DatabaseBinDir -and (Test-Path (Join-Path $script:DatabaseBinDir "mysqladmin.exe"))) {
            $adminExe = Join-Path $script:DatabaseBinDir "mysqladmin.exe"
            & $adminExe -u root -h 127.0.0.1 shutdown 2>$null
            Start-Sleep -Seconds 1
        }
        if ($script:DatabaseProcId -and (Get-Process -Id $script:DatabaseProcId -ErrorAction SilentlyContinue)) {
            Start-Process -FilePath "taskkill.exe" -ArgumentList "/PID $($script:DatabaseProcId) /T /F" -NoNewWindow -Wait -ErrorAction SilentlyContinue 2>$null
        }
        Write-Host "  [OK] Database stopped cleanly." -ForegroundColor Green
    }

    Free-Port 8080
    if ($RunUser) { Free-Port 5173 }
    if ($RunAdmin) { Free-Port 5174 }
    if ($EnableBot) { Free-Port 8000 }
    Write-Host "[OK] All services stopped cleanly.`n" -ForegroundColor Green
}

# Helper to start process
function Start-DevProcess {
    param(
        [string]$Title,
        [string]$WorkingDir,
        [string]$Command
    )

    $fullCmd = "cd /d `"$WorkingDir`" && $Command"
    if ($NewWindow) {
        $proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/k title $Title && $fullCmd" -WorkingDirectory $WorkingDir -PassThru
    } else {
        $proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c $fullCmd" -WorkingDirectory $WorkingDir -PassThru -NoNewWindow
    }
    if ($proc -and $proc.Id) {
        $ProcessIds.Add($proc.Id)
    }
    return $proc
}

function Ensure-FrontendDependencies {
    param(
        [string]$WorkingDir,
        [string]$Name
    )

    if ($SkipInstall) {
        Write-Host "  [*] Skipping dependency install for $Name (-SkipInstall enabled)." -ForegroundColor Yellow
        return
    }

    $viteExecutable = Join-Path $WorkingDir "node_modules\.bin\vite.cmd"
    if (Test-Path $viteExecutable) {
        return
    }

    $lockFile = Join-Path $WorkingDir "package-lock.json"
    if (-not (Test-Path $lockFile)) {
        throw "$Name dependencies are missing and package-lock.json was not found in $WorkingDir."
    }

    Write-Host "  Installing $Name dependencies from package-lock.json..." -ForegroundColor Cyan
    Push-Location $WorkingDir
    try {
        & npm.cmd ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) {
            throw "npm ci failed for $Name with exit code $LASTEXITCODE."
        }
    } finally {
        Pop-Location
    }

    if (-not (Test-Path $viteExecutable)) {
        throw "npm ci completed but Vite was not installed for $Name."
    }
}

function Wait-ForFrontend {
    param(
        [string]$Name,
        [int]$Port
    )

    $baseUrl = "http://127.0.0.1:$Port"
    $startupTimeoutSeconds = 120
    $startupTimer = [System.Diagnostics.Stopwatch]::StartNew()
    $lastProbeError = $null

    Write-Host "  Waiting for $Name to initialize..." -ForegroundColor Cyan
    while ($startupTimer.Elapsed.TotalSeconds -lt $startupTimeoutSeconds) {
        try {
            $page = Invoke-WebRequest -Uri "$baseUrl/" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
            if ($page.StatusCode -eq 200) {
                $entry = Invoke-WebRequest -Uri "$baseUrl/src/main.jsx" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
                if ($entry.StatusCode -eq 200) {
                    Write-Host "  [OK] $Name is READY at http://localhost:$Port" -ForegroundColor Green
                    return
                }
                $lastProbeError = "Entry module returned HTTP $($entry.StatusCode)."
            }
        } catch {
            $lastProbeError = $_.Exception.Message
        }
        Start-Sleep -Seconds 1
    }

    $probeDetails = if ($lastProbeError) { " Last probe error: $lastProbeError" } else { "" }
    throw "$Name did not become ready at $baseUrl within $startupTimeoutSeconds seconds.$probeDetails"
}

try {
    # 2. Start Backend (Spring Boot :8080)
    Free-Port 8080
    Write-Host "`n[2/4] Starting Backend (Spring Boot on :8080)..." -ForegroundColor White
    $backendDir = Join-Path $RootDir "apps\backend"
    # Maven copies current resources but leaves behind files removed from the source directory.
    $sourceMigrations = Join-Path $backendDir "src\main\resources\db\migration"
    $compiledMigrations = Join-Path $backendDir "target\classes\db\migration"
    Get-ChildItem -LiteralPath $compiledMigrations -Filter "*.sql" -File -ErrorAction SilentlyContinue |
        Where-Object { -not (Test-Path -LiteralPath (Join-Path $sourceMigrations $_.Name)) } |
        ForEach-Object {
            Remove-Item -LiteralPath $_.FullName -ErrorAction Stop
            Write-Host "  [*] Removed stale generated migration $($_.Name)." -ForegroundColor Yellow
        }
    $hasWindowsJava = (Get-Command java -ErrorAction SilentlyContinue) -ne $null -or ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe")))
    if ($hasWindowsJava) {
        # Resource copying does not remove migrations left by another checkout.
        # Clean generated classes/resources so Flyway sees only this checkout's migrations.
        $backendCmd = ".\mvnw.cmd clean spring-boot:run -Dspring-boot.run.profiles=$($env:SPRING_PROFILES_ACTIVE)"
        $backendProcess = Start-DevProcess -Title "[Koupreng] Backend API" -WorkingDir $backendDir -Command $backendCmd
    } else {
        Write-Host "  [*] Windows Java not found. Using WSL Java 25 runtime for Backend..." -ForegroundColor Cyan
        $backendCmd = "wsl bash -c `"cd apps/backend && ./mvnw clean spring-boot:run -Dspring-boot.run.profiles=$($env:SPRING_PROFILES_ACTIVE)`""
        $backendProcess = Start-DevProcess -Title "[Koupreng] Backend API (WSL)" -WorkingDir $RootDir -Command $backendCmd
    }

    Write-Host "  Waiting for Backend to initialize..." -ForegroundColor Cyan
    $backendReady = $false
    $backendStartupTimeoutSeconds = 600
    $backendStartupTimer = [System.Diagnostics.Stopwatch]::StartNew()
    $backendLastProbeError = $null
    while ($backendStartupTimer.Elapsed.TotalSeconds -lt $backendStartupTimeoutSeconds) {
        if ($backendProcess -and $backendProcess.HasExited) {
            throw "Backend exited before becoming ready. Check the backend startup output for the actual error."
        }
        try {
            $resp = Invoke-WebRequest -Uri "http://127.0.0.1:8080/actuator/health/readiness" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
            if ($resp.StatusCode -eq 200) {
                $backendReady = $true
                Write-Host "  [OK] Backend is READY at http://localhost:8080" -ForegroundColor Green
                break
            }
            $backendLastProbeError = "Readiness endpoint returned HTTP $($resp.StatusCode)."
        } catch {
            $backendLastProbeError = $_.Exception.Message
        }
        if (-not $backendReady) {
            Start-Sleep -Seconds 1
        }
    }
    if (-not $backendReady) {
        $probeDetails = if ($backendLastProbeError) { " Last probe error: $backendLastProbeError" } else { "" }
        throw "Backend did not become ready at http://127.0.0.1:8080/actuator/health/readiness within $backendStartupTimeoutSeconds seconds.$probeDetails Check the backend terminal output before starting the frontends."
    }

    # 3. Start Frontend User (:5173)
    if ($RunUser) {
        Free-Port 5173
        Write-Host "`n[3/4] Starting Frontend User (React on :5173)..." -ForegroundColor White
        $userDir = Join-Path $RootDir "apps\frontend-user"
        Ensure-FrontendDependencies -WorkingDir $userDir -Name "Frontend User"
        $userCmd = "npm.cmd run dev -- --host --port 5173"
        $null = Start-DevProcess -Title "[Koupreng] Frontend User" -WorkingDir $userDir -Command $userCmd

        Wait-ForFrontend -Name "Frontend User" -Port 5173
    }

    # 4. Start Frontend Admin (:5174)
    if ($RunAdmin) {
        Free-Port 5174
        Write-Host "`n[4/4] Starting Frontend Admin (React on :5174)..." -ForegroundColor White
        $adminDir = Join-Path $RootDir "apps\frontend-admin"
        Ensure-FrontendDependencies -WorkingDir $adminDir -Name "Frontend Admin"
        $adminCmd = "npm.cmd run dev -- --host --port 5174"
        $null = Start-DevProcess -Title "[Koupreng] Frontend Admin" -WorkingDir $adminDir -Command $adminCmd
        Wait-ForFrontend -Name "Frontend Admin" -Port 5174
    }

    # Optional: Telegram Bot (:8000)
    $botDir = Join-Path $RootDir "apps\telegram-bot"
    if ($EnableBot -and (Test-Path $botDir)) {
        Free-Port 8000
        Write-Host "`n[Bot] Starting Telegram Bot (FastAPI on :8000)..." -ForegroundColor White
        $botPython = if (Test-Path (Join-Path $botDir ".venv\Scripts\python.exe")) {
            ".venv\Scripts\python.exe"
        } else {
            "python"
        }
        $botCmd = "$botPython -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload"
        $null = Start-DevProcess -Title "[Koupreng] Telegram Bot" -WorkingDir $botDir -Command $botCmd
    }

    # Optional: Ngrok Tunnel
    if ($EnableNgrok) {
        Write-Host "`n[Tunnel] Starting Ngrok for :5173..." -ForegroundColor White
        $null = Start-DevProcess -Title "[Koupreng] Ngrok Tunnel" -WorkingDir $RootDir -Command "ngrok http 5173"
    }

    # Status Banner
    Write-Host "`n======================================================" -ForegroundColor Green
    Write-Host "   ALL SERVICES RUNNING SUCCESSFULLY!" -ForegroundColor Green
    Write-Host "======================================================" -ForegroundColor Green
    if ($RunUser) {
        Write-Host "  - Frontend User:   http://localhost:5173" -ForegroundColor Cyan
    }
    if ($RunAdmin) {
        Write-Host "  - Frontend Admin:  http://localhost:5174" -ForegroundColor Cyan
    }
    Write-Host "  - Backend API:     http://localhost:8080" -ForegroundColor Cyan
    if ($EnableBot) {
        Write-Host "  - Telegram Bot:    http://localhost:8000" -ForegroundColor Cyan
    }
    Write-Host "------------------------------------------------------"
    Write-Host "  Press [Ctrl + C] anytime to stop all services." -ForegroundColor Yellow
    Write-Host "======================================================`n"

    # Keep alive until user interrupts with Ctrl+C
    while ($true) {
        Start-Sleep -Seconds 1
    }
}
finally {
    Cleanup
}
