# ============================================================
#  NINJACK · Servidor local del portafolio
#  Uso:  powershell -ExecutionPolicy Bypass -File server.ps1
#  Luego abre  http://localhost:8123  en tu navegador.
#  (Se necesita un servidor local para que el navegador
#   pueda cargar los modelos .fbx)
# ============================================================

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = 8123

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'
  '.mjs'  = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.fbx'  = 'application/octet-stream'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.woff2'= 'font/woff2'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
try {
  $listener.Start()
} catch {
  Write-Host "No se pudo iniciar el servidor: $($_.Exception.Message)"
  exit 1
}

Write-Host ""
Write-Host "  NINJACK · servidor local activo" -ForegroundColor Yellow
Write-Host "  Abre en tu navegador:  http://localhost:$port" -ForegroundColor Cyan
Write-Host "  Ctrl+C para detenerlo." -ForegroundColor DarkGray
Write-Host ""

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
  if ($rel -eq '') { $rel = 'index.html' }
  $file = Join-Path $root $rel

  if ((Test-Path $file -PathType Container)) { $file = Join-Path $file 'index.html' }

  if (Test-Path $file -PathType Leaf) {
    $ext = [System.IO.Path]::GetExtension($file).ToLower()
    $type = $mime[$ext]
    if (-not $type) { $type = 'application/octet-stream' }
    try {
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.StatusCode = 200
      $ctx.Response.ContentType = $type
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      Write-Host "  200  $rel  ($([math]::Round($bytes.Length/1KB,1)) KB)"
    } catch {
      $ctx.Response.StatusCode = 500
      Write-Host "  500  $rel" -ForegroundColor Red
    }
  } else {
    $ctx.Response.StatusCode = 404
    $msg = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
    $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
    Write-Host "  404  $rel" -ForegroundColor Red
  }
  $ctx.Response.Close()
}
