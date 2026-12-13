param([switch]$Wait)
$env:CORS_ORIGIN='http://localhost:3001'
$proc = npx ts-node --transpile-only src/main.ts
if (-not $Wait) {
    Write-Host "Server started in background (PID $($proc.Id))"
} else {
    Write-Host "Press Ctrl+C to stop..."
    $proc.Wait()
}