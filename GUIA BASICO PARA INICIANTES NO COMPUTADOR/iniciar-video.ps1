$ErrorActionPreference = 'Stop'
$siteRoot = 'C:\Users\User\Documents\GUIA BASICO PARA INICIANTES NO COMPUTADOR'
$videoPath = Join-Path $env:USERPROFILE '.copilot\session-state\d1cff9c0-0f3e-42e0-b326-6d5e7aed2897\media\computador-sem-medo-tour.webm'
$mp4Path = Join-Path $siteRoot 'computador-sem-medo-tour.mp4'
$routes = @{
    '/' = @{ Path = (Join-Path $siteRoot 'index.html'); Type = 'text/html; charset=utf-8'; IsVideo = $false }
    '/index.html' = @{ Path = (Join-Path $siteRoot 'index.html'); Type = 'text/html; charset=utf-8'; IsVideo = $false }
    '/ebook.html' = @{ Path = (Join-Path $siteRoot 'ebook.html'); Type = 'text/html; charset=utf-8'; IsVideo = $false }
    '/style.css' = @{ Path = (Join-Path $siteRoot 'style.css'); Type = 'text/css; charset=utf-8'; IsVideo = $false }
    '/script.js' = @{ Path = (Join-Path $siteRoot 'script.js'); Type = 'application/javascript; charset=utf-8'; IsVideo = $false }
    '/logo.svg' = @{ Path = (Join-Path $siteRoot 'logo.svg'); Type = 'image/svg+xml'; IsVideo = $false }
    '/pix-qrcode-r50.png' = @{ Path = (Join-Path $siteRoot 'pix-qrcode-r50.png'); Type = 'image/png'; IsVideo = $false }
    '/computador-sem-medo-tour.webm' = @{ Path = $videoPath; Type = 'video/webm'; IsVideo = $true }
    '/computador-sem-medo-tour.mp4' = @{ Path = $mp4Path; Type = 'video/mp4'; IsVideo = $true }
}

foreach ($route in $routes.Values) {
    if (-not (Test-Path -LiteralPath $route.Path -PathType Leaf)) {
        throw "Arquivo do site não encontrado: $($route.Path)"
    }
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 48931)

try {
    $listener.Start()
    Write-Host 'Site e vídeo disponíveis em http://127.0.0.1:48931/'
    Write-Host 'Deixe esta janela aberta enquanto assistir. Pressione Ctrl+C para parar.'

    while ($true) {
        $client = $listener.AcceptTcpClient()
        $stream = $null
        $file = $null

        try {
            $stream = $client.GetStream()
            $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            $headers = @{}

            while ($null -ne ($line = $reader.ReadLine()) -and $line.Length -gt 0) {
                $separator = $line.IndexOf(':')
                if ($separator -gt 0) {
                    $headers[$line.Substring(0, $separator)] = $line.Substring($separator + 1).Trim()
                }
            }

            $parts = if ($requestLine) { $requestLine.Split(' ') } else { @() }
            $requestPath = if ($parts.Length -ge 2) {
                [System.Uri]::UnescapeDataString(($parts[1] -split '\?')[0])
            } else {
                ''
            }

            $status = '200 OK'
            $contentLength = 0L
            $start = 0L
            $end = -1L
            $contentRange = ''
            $asset = $routes[$requestPath]

            if ($parts.Length -lt 2 -or $parts[0] -notin @('GET', 'HEAD')) {
                $status = '405 Method Not Allowed'
            } elseif (-not $asset) {
                $status = '404 Not Found'
            } else {
                $contentLength = ([System.IO.FileInfo]::new($asset.Path)).Length
                $end = $contentLength - 1
                $contentLength = $end + 1
                $range = $headers['Range']

                if ($range -and $asset.IsVideo) {
                    if ($range -match '^bytes=(\d*)-(\d*)$') {
                        $rangeStart = $matches[1]
                        $rangeEnd = $matches[2]

                        if ($rangeStart -eq '' -and $rangeEnd -match '^\d+$') {
                            $suffixLength = [long]$rangeEnd
                            $start = [Math]::Max(0L, $contentLength - $suffixLength)
                        } elseif ($rangeStart -match '^\d+$') {
                            $start = [long]$rangeStart
                            if ($rangeEnd -match '^\d+$') {
                                $end = [Math]::Min([long]$rangeEnd, $contentLength - 1)
                            }
                        } else {
                            $status = '416 Range Not Satisfiable'
                        }

                        if ($status -eq '200 OK' -and ($start -ge $contentLength -or $end -lt $start)) {
                            $status = '416 Range Not Satisfiable'
                        } elseif ($status -eq '200 OK') {
                            $status = '206 Partial Content'
                            $contentRange = "Content-Range: bytes $start-$end/$contentLength`r`n"
                            $contentLength = $end - $start + 1
                        }
                    } else {
                        $status = '416 Range Not Satisfiable'
                    }
                }
            }

            if ($status -eq '404 Not Found' -or $status -eq '405 Method Not Allowed' -or $status -eq '416 Range Not Satisfiable') {
                $contentLength = 0
            }

            if ($status -eq '416 Range Not Satisfiable') {
                $contentRange = "Content-Range: bytes */$end`r`n"
            }

            $contentType = if ($asset) { $asset.Type } else { 'text/plain; charset=utf-8' }
            $responseHeaders = "HTTP/1.1 $status`r`nContent-Type: $contentType`r`nContent-Length: $contentLength`r`nAccept-Ranges: bytes`r`nAccess-Control-Allow-Origin: *`r`nConnection: close`r`n$contentRange`r`n"
            $responseBytes = [System.Text.Encoding]::ASCII.GetBytes($responseHeaders)
            $stream.Write($responseBytes, 0, $responseBytes.Length)

            if (($parts[0] -eq 'GET') -and ($status -eq '200 OK' -or $status -eq '206 Partial Content')) {
                $file = [System.IO.File]::OpenRead($asset.Path)
                $file.Position = $start
                $buffer = New-Object byte[] 65536
                $remaining = $contentLength

                while ($remaining -gt 0) {
                    $readLength = [int][Math]::Min([long]$buffer.Length, [long]$remaining)
                    $bytesRead = $file.Read($buffer, 0, $readLength)
                    if ($bytesRead -le 0) { break }
                    $stream.Write($buffer, 0, $bytesRead)
                    $remaining -= $bytesRead
                }
            }

            $stream.Flush()
        } finally {
            if ($file) { $file.Dispose() }
            if ($stream) { $stream.Dispose() }
            $client.Close()
        }
    }
} finally {
    $listener.Stop()
}
