# setup-ngrok.ps1
# Downloads ngrok to D:\ngrok and starts a tunnel on port 3000
# Usage: run in PowerShell as Administrator or normal user

$ngrokDir = "D:\ngrok"
$zipUrl = "https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip"
$zipPath = "$env:TEMP\ngrok.zip"

function Download-Ngrok {
    Write-Host "Downloading ngrok from $zipUrl..."
    try {
        Invoke-WebRequest -Uri $zipUrl -OutFile $zipPath -UseBasicParsing
    } catch {
        Write-Error "Failed to download ngrok: $_"
        exit 1
    }
}

function Install-Ngrok {
    Write-Host "Installing ngrok to $ngrokDir..."
    if (-Not (Test-Path $ngrokDir)) { New-Item -ItemType Directory -Path $ngrokDir | Out-Null }
    try {
        Expand-Archive -LiteralPath $zipPath -DestinationPath $ngrokDir -Force
    } catch {
        Write-Error "Failed to extract ngrok zip: $_"
        exit 1
    }
}

function Set-AuthToken {
    param([string]$token)
    if (-not $token) {
        $token = Read-Host -Prompt "Paste your ngrok authtoken (from https://dashboard.ngrok.com/get-started/your-authtoken)"
    }
    if ($token -and $token -ne "") {
        & "$ngrokDir\ngrok.exe" authtoken $token
    } else {
        Write-Host "Skipping authtoken setup. If you want ngrok to persist sessions, run: ngrok authtoken <token>"
    }
}

function Start-Tunnel {
    Write-Host "Starting ngrok tunnel to port 3000..."
    # Start ngrok as separate process so PowerShell remains available
    $args = "http 3000"
        # Use Start-Process without incompatible switches; use -WindowStyle to open a visible console
        Start-Process -FilePath "$ngrokDir\ngrok.exe" -ArgumentList $args -WindowStyle Normal
    Start-Sleep -Seconds 1
    Write-Host "ngrok started. Open http://127.0.0.1:4040 to inspect requests."
}

# Run
Download-Ngrok
Install-Ngrok
Set-AuthToken
Start-Tunnel
Write-Host "Done. Copy the HTTPS forwarding URL from ngrok and paste it into Midtrans dashboard -> Notification URL" 
