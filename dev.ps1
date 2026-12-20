$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

function Test-PortListening([int]$Port) {
    try {
        $client = New-Object System.Net.Sockets.TcpClient
        $async = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        $connected = $async.AsyncWaitHandle.WaitOne(250, $false)
        if ($connected) {
            $client.EndConnect($async)
            $client.Close()
            return $true
        }
        $client.Close()
        return $false
    } catch {
        return $false
    }
}

$jobs = @()

if (Test-PortListening 8001) {
    Write-Host "  [reuse] Sandbox already listening on http://127.0.0.1:8001"
} else {
    $jobs += Start-Process -FilePath "python" -ArgumentList "-m uvicorn main:app --host 127.0.0.1 --port 8001" -WorkingDirectory "$root\services\sandbox" -PassThru -NoNewWindow
}

if (Test-PortListening 4000) {
    Write-Host "  [reuse] Unified Backend API already listening on http://127.0.0.1:4000"
} else {
    $jobs += Start-Process -FilePath "python" -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 4000" -WorkingDirectory "$root\services\labs-api" -PassThru -NoNewWindow
}

if (Test-PortListening 5173) {
    Write-Host "  [reuse] Web Frontend already listening on http://127.0.0.1:5173"
} else {
    $jobs += Start-Process -FilePath "npm.cmd" -ArgumentList "run dev -- --host 127.0.0.1 --port 5173 --bypass-lock" -WorkingDirectory "$root\apps\web" -PassThru -NoNewWindow
}

Write-Host ""
Write-Host "Codyssey full-stack environment:"
Write-Host "  - Web Frontend:        http://127.0.0.1:5173"
Write-Host "  - Student Dashboard:   http://127.0.0.1:5173/dashboard"
Write-Host "  - 3D Knowledge Campus: http://127.0.0.1:5173/campus"
Write-Host "  - Unified Backend API: http://127.0.0.1:4000 (/api/v1 & /api/learning)"
Write-Host "  - API Health:          http://127.0.0.1:4000/health"
Write-Host "  - Isolated Sandbox:    http://127.0.0.1:8001"
Write-Host "Press Ctrl+C to stop services started by this launcher."

if ($jobs.Count -eq 0) {
    Write-Host "All services were already running."
    exit 0
}

try {
    Wait-Process -Id ($jobs | ForEach-Object { $_.Id })
} finally {
    foreach ($p in $jobs) {
        if ($p -and -not $p.HasExited) {
            Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        }
    }
}
