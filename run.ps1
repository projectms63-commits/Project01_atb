<#
.SYNOPSIS
    One-command launcher for ARCHITHA Thread Bangles (PostgreSQL + MongoDB + Express API + React/Vite Client).

.EXAMPLE
    .\run.ps1               # Start required local DBs, Backend API (:5000), and Frontend (:5173)
    .\run.ps1 -Seed         # Push Prisma schema & seed 66 products before launching
    .\run.ps1 -NoBrowser    # Launch without opening the browser automatically
#>
param(
    [switch]$Seed,
    [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $RootDir

function Test-TcpPort {
    param([string]$HostName, [int]$Port)
    $targets = if ($HostName -eq "127.0.0.1") { @("127.0.0.1", "::1") } else { @($HostName) }
    foreach ($t in $targets) {
        try {
            $family = if ($t -eq "::1") { [System.Net.Sockets.AddressFamily]::InterNetworkV6 } else { [System.Net.Sockets.AddressFamily]::InterNetwork }
            $client = New-Object System.Net.Sockets.TcpClient($family)
            $async = $client.BeginConnect($t, $Port, $null, $null)
            $ok = $async.AsyncWaitHandle.WaitOne(600, $false)
            if ($ok -and $client.Connected) {
                $client.EndConnect($async)
                $client.Close()
                return $true
            }
            $client.Close()
        } catch {
            # Try next address family
        }
    }
    return $false
}

function Get-EnvValue {
    param([string]$FilePath, [string]$Key)
    if (-not (Test-Path $FilePath)) { return "" }
    $line = Get-Content $FilePath | Where-Object { $_ -match "^\s*$Key\s*=" } | Select-Object -First 1
    if (-not $line) { return "" }
    return ($line -replace "^\s*$Key\s*=\s*", "").Trim().Trim('"').Trim("'")
}

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Magenta
Write-Host "   ARCHITHA THREAD BANGLES - Project Launcher"        -ForegroundColor White
Write-Host "   Bengaluru, Karnataka, India"                       -ForegroundColor Gray
Write-Host "=====================================================" -ForegroundColor Magenta
Write-Host ""

# 1. Verify Node & npm
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js is not installed or not in PATH." -ForegroundColor Red
    exit 1
}

# 2. Ensure .env files exist (copy from .env.example if missing)
if (-not (Test-Path "server\.env")) {
    Copy-Item "server\.env.example" "server\.env"
    Write-Host "[INFO] Created server\.env from server\.env.example — update credentials if needed." -ForegroundColor Yellow
}
if (-not (Test-Path "client\.env")) {
    Copy-Item "client\.env.example" "client\.env"
    Write-Host "[INFO] Created client\.env from client\.env.example." -ForegroundColor Yellow
}

# 3. Install dependencies if node_modules are missing
if (-not (Test-Path "server\node_modules")) {
    Write-Host "[SETUP] Installing backend dependencies..." -ForegroundColor Cyan
    npm --prefix server install
}
if (-not (Test-Path "client\node_modules")) {
    Write-Host "[SETUP] Installing frontend dependencies..." -ForegroundColor Cyan
    npm --prefix client install
}

# 4. Start local Prisma PostgreSQL if DATABASE_URL targets localhost:5439
$dbUrl = Get-EnvValue "server\.env" "DATABASE_URL"
$mongoUri = Get-EnvValue "server\.env" "MONGODB_URI"

if ($dbUrl -match "localhost:5439|127\.0\.0\.1:5439") {
    if (-not (Test-TcpPort "127.0.0.1" 5439)) {
        Write-Host "[DB] Starting local Prisma PostgreSQL server on port 5439..." -ForegroundColor Cyan
        Start-Process powershell -ArgumentList @(
            "-NoExit",
            "-Command",
            "Set-Location '$RootDir'; `$Host.UI.RawUI.WindowTitle='ARCHITHA - PostgreSQL (5439)'; npx --prefix server prisma dev -n architha -P 5439 --shadow-db-port 5440"
        )
        Write-Host "[DB] Waiting for PostgreSQL (port 5439)..." -ForegroundColor Gray
        $ready = $false
        for ($i = 0; $i -lt 30; $i++) {
            Start-Sleep -Seconds 1
            if (Test-TcpPort "127.0.0.1" 5439) { $ready = $true; break }
        }
        if ($ready) {
            Write-Host "[DB] PostgreSQL is ready on port 5439." -ForegroundColor Green
        } else {
            Write-Host "[WARN] PostgreSQL did not respond on 5439 within 30s. Check the PostgreSQL window." -ForegroundColor Yellow
        }
    } else {
        Write-Host "[DB] Local PostgreSQL already running on port 5439." -ForegroundColor Green
    }
} else {
    Write-Host "[DB] Using configured external/custom PostgreSQL from server\.env." -ForegroundColor Green
}

# 5. Check local MongoDB if MONGODB_URI targets localhost/127.0.0.1
if ($mongoUri -match "127\.0\.0\.1|localhost") {
    if (Test-TcpPort "127.0.0.1" 27017) {
        Write-Host "[DB] Local MongoDB detected on port 27017." -ForegroundColor Green
    } else {
        Write-Host "[WARN] Local MongoDB (27017) is not reachable. Ready-made catalog works via PostgreSQL, but custom designs need MongoDB." -ForegroundColor Yellow
    }
} else {
    Write-Host "[DB] Using configured MongoDB Atlas / remote URI from server\.env." -ForegroundColor Green
}

# 6. Optional schema push & seed
if ($Seed) {
    Write-Host "[SEED] Generating Prisma Client, syncing schema, and seeding 66 products..." -ForegroundColor Cyan
    npm --prefix server run prisma:generate
    npm --prefix server run prisma:push
    npm --prefix server run seed
}

# 7. Launch Backend API Server (Port 5000)
$serverPort = Get-EnvValue "server\.env" "PORT"
if (-not $serverPort) { $serverPort = 5000 } else { $serverPort = [int]$serverPort }

if (Test-TcpPort "127.0.0.1" $serverPort) {
    Write-Host "[API] Backend API is already running on http://localhost:$serverPort" -ForegroundColor Green
} else {
    Write-Host "[API] Launching ARCHITHA Backend API on http://localhost:$serverPort ..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList @(
        "-NoExit",
        "-Command",
        "Set-Location '$RootDir'; `$Host.UI.RawUI.WindowTitle='ARCHITHA - Backend API ($serverPort)'; npm --prefix server run dev"
    )
}

# 8. Launch Frontend Vite Dev Server (Port 5173)
if (Test-TcpPort "127.0.0.1" 5173) {
    Write-Host "[WEB] Frontend storefront is already running on http://localhost:5173" -ForegroundColor Green
} else {
    Write-Host "[WEB] Launching ARCHITHA Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList @(
        "-NoExit",
        "-Command",
        "Set-Location '$RootDir'; `$Host.UI.RawUI.WindowTitle='ARCHITHA - Frontend (5173)'; npm --prefix client run dev"
    )
}

# 9. Wait briefly for health & open storefront
Write-Host ""
Write-Host "[WAIT] Waiting for services to come online..." -ForegroundColor Gray
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 750
    if ((Test-TcpPort "127.0.0.1" $serverPort) -and (Test-TcpPort "127.0.0.1" 5173)) { break }
}

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "   ARCHITHA IS RUNNING!"                               -ForegroundColor Green
Write-Host "   Storefront : http://localhost:5173"                -ForegroundColor White
Write-Host "   Admin      : http://localhost:5173/admin"          -ForegroundColor White
Write-Host "   API Health : http://localhost:$serverPort/api/health" -ForegroundColor White
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "   Demo Admin    : admin@archithabangles.in / Admin@Architha2026" -ForegroundColor Gray
Write-Host "   Demo Customer : ananya.rao@example.com   / Customer@123"     -ForegroundColor Gray
Write-Host ""

if (-not $NoBrowser) {
    Start-Process "http://localhost:5173"
}
