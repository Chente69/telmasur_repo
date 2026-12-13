$ie = New-Object System.Net.WebClient
$ie.BaseAddress = 'http://localhost:3000'
try {
    $data = $ie.DownloadString('/api/v1/usuarios')
    Write-Host "SUCCESS: " $data.Substring(0,100)
} catch {
    Write-Host "ERROR: " $_.Exception.Message
}