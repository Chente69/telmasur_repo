$result = Invoke-WebRequest -Uri "http://localhost:3000/api/v1/usuarios" -Method Get
Write-Host "STATUS: $($result.StatusCode)"
Write-Host "HEADERS: $($result.Headers | Out-String)"
Write-Host "BODY: $($result.Content)"