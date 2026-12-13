$wc = New-Object System.Net.WebClient
$wc.BaseAddress = "http://localhost:3000"
try {
    $result = $wc.DownloadString("/api/v1/usuarios")
    Write-Host "RESULT: $result"
} catch [System.Exception] {
    Write-Host "ERROR: $($_.Exception.Message)"
}