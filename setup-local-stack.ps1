#Requires -Version 5.1
<#
.SYNOPSIS
Prepares a Windows checkout for run-local-stack.ps1.
.EXAMPLE
powershell -ExecutionPolicy Bypass -File .\setup-local-stack.ps1
.EXAMPLE
.\setup-local-stack.ps1 -Check
#>
[CmdletBinding()]
param(
    [switch]$Check,
    [switch]$SkipInstall,
    [switch]$WithBot,
    [string]$MySqlClient,
    [ValidatePattern('^[A-Za-z0-9_]+$')]
    [string]$DatabaseUser = 'root',
    [Alias('h', '?')]
    [switch]$Help
)

$ErrorActionPreference = 'Stop'
$RootDir = $PSScriptRoot

if ($Help) {
    Write-Host @'
Usage: .\setup-local-stack.ps1 [options]
  -Check             Read-only checks; no prompts, installs, or file/database changes.
  -SkipInstall       Keep installed frontend packages; fail if Vite is missing.
  -WithBot           Also prepare the optional Python Telegram worker environment.
  -MySqlClient PATH  Use a specific mysql.exe or mariadb.exe client.
  -DatabaseUser NAME MySQL login for a NEW .env (default: root).
  -Help              Show this help.

Install Java JDK 25, Node.js 22.13+ (22.x), 24.x, or 26+, Git, and MySQL 8.0 first.
Start MySQL on localhost:3306 before setup. The database password is prompted securely.
Existing .env files are preserved. See docs/development/TEAM_LOCAL_SETUP.md.
'@
    exit 0
}

function Read-EnvValues {
    param([string]$Path)
    $values = @{}
    foreach ($line in [IO.File]::ReadAllLines($Path)) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$') {
            $key = $matches[1]
            $value = $matches[2].Trim()
            if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or
                    ($value.StartsWith("'") -and $value.EndsWith("'")))) {
                throw "Use an unquoted value for $key in .env; Spring's dev profile reads Java properties."
            }
            $values[$key] = $value
        }
    }
    return $values
}

function New-LocalSecret {
    $bytes = New-Object byte[] 48
    $random = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $random.GetBytes($bytes) } finally { $random.Dispose() }
    return [Convert]::ToBase64String($bytes)
}

function Test-DatabasePort {
    $client = New-Object Net.Sockets.TcpClient
    try {
        $pending = $client.BeginConnect('127.0.0.1', 3306, $null, $null)
        if (-not $pending.AsyncWaitHandle.WaitOne(2000)) { return $false }
        $client.EndConnect($pending)
        return $client.Connected
    } catch { return $false } finally { $client.Close() }
}

function Find-MySqlClient {
    if ($MySqlClient) {
        if (-not (Test-Path -LiteralPath $MySqlClient -PathType Leaf)) {
            throw '-MySqlClient must point to an existing mysql.exe or mariadb.exe.'
        }
        return (Resolve-Path -LiteralPath $MySqlClient).Path
    }
    foreach ($name in @('mysql.exe', 'mariadb.exe')) {
        $command = Get-Command $name -ErrorAction SilentlyContinue
        if ($command) { return $command.Source }
    }
    $patterns = @(
        "$env:ProgramFiles\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "$env:ProgramFiles\MySQL\*\bin\mysql.exe",
        "$env:ProgramFiles\MariaDB*\bin\mariadb.exe",
        'C:\laragon\bin\mysql\*\bin\mysql.exe',
        'C:\xampp\mysql\bin\mysql.exe'
    )
    foreach ($pattern in $patterns) {
        $candidate = Get-ChildItem -Path $pattern -File -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($candidate) { return $candidate.FullName }
    }
    throw 'MySQL client missing. Install the client or pass -MySqlClient "C:\path\to\mysql.exe".'
}

function Invoke-DatabaseQuery {
    param([string]$Sql)
    # Never put a database password in command arguments or printed output.
    $previousPassword = [Environment]::GetEnvironmentVariable('MYSQL_PWD', 'Process')
    try {
        [Environment]::SetEnvironmentVariable('MYSQL_PWD', $values['DB_PASSWORD'], 'Process')
        $result = & $mysql --no-defaults --protocol=TCP --host=127.0.0.1 --port=3306 `
            "--user=$($values['DB_USERNAME'])" --connect-timeout=5 --batch --skip-column-names "--execute=$Sql" 2>&1
        if ($LASTEXITCODE -ne 0) { throw 'MySQL command failed.' }
        return $result
    } catch {
        throw 'MySQL login/query failed. Check the local DB_USERNAME, DB_PASSWORD, and database grants. Credentials were not printed.'
    } finally {
        [Environment]::SetEnvironmentVariable('MYSQL_PWD', $previousPassword, 'Process')
    }
}

try {
    Write-Host 'Koupreng teammate setup (Windows)' -ForegroundColor Cyan
    foreach ($relative in @('.env.example', 'run-local-stack.ps1', 'apps/backend/mvnw.cmd',
            'apps/backend/.mvn/wrapper/maven-wrapper.properties',
            'apps/frontend-user/package-lock.json', 'apps/frontend-admin/package-lock.json')) {
        if (-not (Test-Path -LiteralPath (Join-Path $RootDir $relative) -PathType Leaf)) {
            throw "Checkout is incomplete: missing $relative. Clone the repository with Git."
        }
    }

    Write-Host '[1/5] Checking tools...'
    foreach ($name in @('git.exe', 'node.exe', 'npm.cmd')) {
        if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
            throw "$name is missing from PATH. Install prerequisites, reopen PowerShell, and rerun setup."
        }
    }
    # Match the Java selection performed by run-local-stack.ps1's dev runner.
    $java25 = Get-ChildItem 'C:\Program Files\Eclipse Adoptium\jdk-25*' -Directory -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1
    if ($java25) {
        $env:JAVA_HOME = $java25.FullName
        $env:Path = "$($java25.FullName)\bin;$env:Path"
    }
    # JAVA_HOME is optional when both JDK tools are already available on PATH.
    # Oracle's javapath shims are one common example.
    if ($env:JAVA_HOME) {
        if (-not (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin/javac.exe'))) {
            throw 'JAVA_HOME must point to a JDK 25 installation, not its bin folder.'
        }
        $javaVersion = @(& (Join-Path $env:JAVA_HOME 'bin/java.exe') --version)[0]
        if ($LASTEXITCODE -ne 0 -or $javaVersion -notmatch '^(?:openjdk|java) 25(?:[.\s]|$)') {
            throw 'Java JDK 25 is required by apps/backend/pom.xml. Check JAVA_HOME.'
        }
    }
    $pathJava = Get-Command java.exe -ErrorAction SilentlyContinue
    if (-not $pathJava) { throw 'Add the JDK 25 bin directory to PATH and reopen PowerShell.' }
    $pathJavaVersion = @(& $pathJava.Source --version)[0]
    if ($LASTEXITCODE -ne 0 -or $pathJavaVersion -notmatch '^(?:openjdk|java) 25(?:[.\s]|$)') {
        throw 'The java command on PATH must also use JDK 25. Check PATH and JAVA_HOME.'
    }
    $compiler = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin/javac.exe' }
        else { (Get-Command javac.exe -ErrorAction SilentlyContinue).Source }
    if (-not $compiler) { throw 'Install JDK 25 including javac, and add its bin directory to PATH.' }
    $compilerVersion = & $compiler --version
    if ($LASTEXITCODE -ne 0 -or $compilerVersion -notmatch '^javac 25(?:[.\s]|$)') {
        throw 'The Java compiler must also use JDK 25. Check PATH and JAVA_HOME.'
    }
    $nodeText = & node.exe --version
    if ($LASTEXITCODE -ne 0 -or $nodeText -notmatch '^v(\d+)\.(\d+)\.(\d+)$') {
        throw 'Unable to read the Node.js version.'
    }
    $nodeMajor = [int]$matches[1]
    $nodeMinor = [int]$matches[2]
    if (-not (($nodeMajor -eq 22 -and $nodeMinor -ge 13) -or $nodeMajor -eq 24 -or $nodeMajor -ge 26)) {
        throw 'Use Node 22.13+ (22.x), 24.x, or 26+. These match the locked Vite, ESLint, and Vitest requirements.'
    }
    Write-Host "  OK: JDK 25; Node $nodeText; Git; npm."

    Write-Host '[2/5] Checking local environment...'
    $envPath = Join-Path $RootDir '.env'
    $newEnvironment = -not (Test-Path -LiteralPath $envPath)
    if ($newEnvironment) {
        if ($Check) { throw 'No root .env found. Run setup without -Check to create local configuration.' }
        $values = Read-EnvValues -Path (Join-Path $RootDir '.env.example')
        $password = Read-Host "Password for local MySQL user '$DatabaseUser' (Enter for an empty password)" -AsSecureString
        $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
        try { $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
        finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer); $password.Dispose() }
        if ($plainPassword -match '[\s''"\\#]') {
            throw 'Use a local development MySQL login whose password has no spaces, quotes, backslashes, or #; the root .env is also read as Java properties.'
        }
        $overrides = @{
            DB_USERNAME = $DatabaseUser; DB_PASSWORD = $plainPassword
            JWT_SECRET = (New-LocalSecret); ADMIN_PAYMENT_SECRET = (New-LocalSecret)
            MYSQL_ROOT_PASSWORD = (New-LocalSecret)
            VITE_PUBLIC_APP_URL = 'http://localhost:5173'; PUBLIC_APP_URL = 'http://localhost:5173'
            FRONTEND_BASE_URL = 'http://localhost:5173'
            CORS_ALLOWED_ORIGINS = 'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174'
            FLYWAY_BASELINE_ON_MIGRATE = 'false'; HIBERNATE_DIALECT = 'org.hibernate.dialect.MySQLDialect'
            GOOGLE_CLIENT_IDS = ''; VITE_GOOGLE_CLIENT_ID = ''
            TELEGRAM_BOT_TOKEN = ''; TELEGRAM_BOT_USERNAME = ''; TELEGRAM_CLIENT_ID = ''
            VITE_TELEGRAM_BOT_USERNAME = ''; VITE_TELEGRAM_BOT_ID = ''; VITE_TELEGRAM_CLIENT_ID = ''
            TELEGRAM_WEBHOOK_SECRET = ''; TELEGRAM_DAILY_RSVP_ENABLED = 'false'
            TELEGRAM_BOT_INTERNAL_URL = ''
        }
        foreach ($key in $overrides.Keys) { $values[$key] = $overrides[$key] }
    } else {
        if ($PSBoundParameters.ContainsKey('DatabaseUser')) {
            throw '-DatabaseUser only applies when creating .env. Edit DB_USERNAME in your existing .env privately.'
        }
        $values = Read-EnvValues -Path $envPath
        Write-Host '  Existing .env preserved.'
    }
    foreach ($key in @('DB_URL', 'DB_USERNAME', 'JWT_SECRET', 'ADMIN_PAYMENT_SECRET')) {
        if ([string]::IsNullOrWhiteSpace($values[$key]) -or $values[$key] -match '^(replace_|change[_-]|<)') {
            throw "Set $key in the root .env; placeholder or missing value detected."
        }
    }
    if (-not $values.ContainsKey('DB_PASSWORD')) { throw 'DB_PASSWORD is missing from .env (an explicit empty value is allowed).' }
    if ($values['JWT_SECRET'].Length -lt 64) { throw 'JWT_SECRET must contain at least 64 random characters.' }
    if ($values['SPRING_PROFILES_ACTIVE'] -and $values['SPRING_PROFILES_ACTIVE'] -ne 'dev') {
        throw 'This setup requires SPRING_PROFILES_ACTIVE=dev in .env.'
    }
    if ($values['DB_URL'] -notmatch '^jdbc:mysql://(?:localhost|127\.0\.0\.1):3306/([A-Za-z0-9_]+)(?:\?.*)?$') {
        throw 'The Windows launcher requires local MySQL on port 3306. Set DB_URL to jdbc:mysql://localhost:3306/<database>?... in .env.'
    }
    $databaseName = $matches[1]
    foreach ($setting in @{ BACKEND_PORT = '8080'; SERVER_PORT = '8080'; FRONTEND_USER_PORT = '5173'; FRONTEND_ADMIN_PORT = '5174' }.GetEnumerator()) {
        if ($values[$setting.Key] -and $values[$setting.Key] -ne $setting.Value) {
            throw "Set $($setting.Key)=$($setting.Value) in .env to match run-local-stack.ps1."
        }
    }

    Write-Host '[3/5] Verifying MySQL login and database...'
    if (-not (Test-DatabasePort)) {
        throw 'MySQL is not reachable on 127.0.0.1:3306. Start MySQL80 in Services, or start MySQL in Laragon, then rerun setup.'
    }
    $mysql = Find-MySqlClient
    $schema = @(Invoke-DatabaseQuery -Sql "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = '$databaseName';")
    if ($schema -notcontains $databaseName) {
        if ($Check) { throw 'The configured database is missing or inaccessible. Run setup without -Check, or ask your local DBA to create it.' }
        $null = Invoke-DatabaseQuery -Sql ('CREATE DATABASE IF NOT EXISTS `{0}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;' -f $databaseName)
        Write-Host '  Created the local database. Flyway will create tables on backend startup.'
    }
    $null = Invoke-DatabaseQuery -Sql ('USE `{0}`; SELECT 1;' -f $databaseName)
    Write-Host '  OK: database connection authenticated.'

    if ($newEnvironment) {
        $lines = New-Object 'System.Collections.Generic.List[string]'
        $written = @{}
        foreach ($line in [IO.File]::ReadAllLines((Join-Path $RootDir '.env.example'))) {
            if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=') {
                $key = $matches[1]
                $lines.Add("$key=$($values[$key])")
                $written[$key] = $true
            } else { $lines.Add($line) }
        }
        foreach ($key in ($overrides.Keys | Sort-Object)) {
            if (-not $written.ContainsKey($key)) { $lines.Add("$key=$($values[$key])") }
        }
        # CreateNew also protects an .env that appears while setup is running.
        $stream = [IO.File]::Open($envPath, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
        $writer = New-Object IO.StreamWriter($stream, (New-Object Text.UTF8Encoding($false)))
        try { $writer.Write(($lines -join "`n") + "`n") } finally { $writer.Dispose() }
        Write-Host '  Created ignored root .env with unique local secrets and localhost URLs.'
    }

    Write-Host '[4/5] Preparing frontend dependencies...'
    foreach ($app in @('frontend-user', 'frontend-admin')) {
        $appDir = Join-Path $RootDir "apps/$app"
        if (-not $Check -and -not $SkipInstall) {
            Push-Location $appDir
            try {
                & npm.cmd ci --no-audit --no-fund
                if ($LASTEXITCODE -ne 0) { throw "npm ci failed for $app. Resolve the npm error and rerun setup." }
            } finally { Pop-Location }
        }
        if (-not (Test-Path -LiteralPath (Join-Path $appDir 'node_modules/.bin/vite.cmd'))) {
            throw "$app dependencies are missing. Run setup without -Check or -SkipInstall."
        }
        Write-Host "  OK: $app dependencies present."
    }

    Write-Host '[5/5] Checking Maven wrapper and optional Python worker...'
    if (-not $Check) {
        Push-Location (Join-Path $RootDir 'apps/backend')
        try {
            & .\mvnw.cmd --version
            if ($LASTEXITCODE -ne 0) { throw 'Maven wrapper failed. Check JDK 25, internet access, and Maven download/proxy settings.' }
        } finally { Pop-Location }
    }
    if ($WithBot) {
        $botDir = Join-Path $RootDir 'apps/telegram-bot'
        $botPython = Join-Path $botDir '.venv/Scripts/python.exe'
        if (-not $Check) {
            if (-not (Test-Path -LiteralPath $botPython)) {
                $python = Get-Command python.exe -ErrorAction SilentlyContinue
                if (-not $python) { throw 'Install Python 3.13+ and add python.exe to PATH for -WithBot.' }
                & $python.Source -m venv (Join-Path $botDir '.venv')
                if ($LASTEXITCODE -ne 0) { throw 'Python virtual environment creation failed.' }
            }
            & $botPython -m pip install -r (Join-Path $botDir 'requirements.txt')
            if ($LASTEXITCODE -ne 0) { throw 'Telegram worker dependency installation failed.' }
        }
        if (-not (Test-Path -LiteralPath $botPython)) { throw 'Worker virtual environment missing. Run setup -WithBot without -Check.' }
        & $botPython -B -c 'import fastapi, httpx, uvicorn, dotenv'
        if ($LASTEXITCODE -ne 0) { throw 'Worker dependencies are incomplete. Rerun setup -WithBot.' }
        Write-Host '  OK: Python worker dependencies. Configure dedicated development bot identities separately.'
    }

    Write-Host ''
    if ($Check) { Write-Host 'Local setup checks passed. No files or databases were changed.' -ForegroundColor Green }
    else { Write-Host 'Setup completed.' -ForegroundColor Green }
    Write-Host 'Start: powershell -ExecutionPolicy Bypass -File .\run-local-stack.ps1 -NoNgrok'
    Write-Host 'User: http://localhost:5173 | Admin: http://localhost:5174 | API: http://localhost:8080'
    Write-Host 'The first backend start downloads dependencies and applies Flyway migrations.'
    Write-Host 'Guide: docs/development/TEAM_LOCAL_SETUP.md'
    exit 0
} catch {
    Write-Host "SETUP FAILED: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'Fix the reported step and rerun setup. Existing .env files are never overwritten.'
    exit 1
}
