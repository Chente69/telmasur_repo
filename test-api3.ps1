$wc = New-Object System.Net.WebClient
$wc.BaseAddress = "http://localhost:3000"
try {
    $result = $wc.DownloadString("/api/v1/usuarios")
    Write-Host "RESULT: $result"
} catch {
    $errMsg = $_.Exception.Message
    # Extract the error details
    if ($errMsg -match "message.*?(\{[^}]+\})") {
        $jsonMatch = $matches[1]
        Write-Host "ERROR JSON: $jsonMatch"
    } else {
        Write-Host "ERROR: $errMsg"
    }
}