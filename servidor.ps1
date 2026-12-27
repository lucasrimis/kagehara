# Servidor local do jogo (somente este computador). Feche a janela para encerrar.
param([int]$Porta = 8123, [switch]$Abrir)
$raiz = [IO.Path]::GetFullPath($PSScriptRoot)
$tipos = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg'; '.svg'='image/svg+xml'; '.mp3'='audio/mpeg' }
$url = "http://localhost:$Porta/"
$srv = New-Object Net.HttpListener
$srv.Prefixes.Add($url)
try { $srv.Start() } catch {
  Write-Host "A porta $Porta ja esta em uso. Se o jogo ja estiver aberto, use $url"
  if ($Abrir) { Start-Process $url }
  exit 1
}
Write-Host "Kagehara rodando em $url (feche esta janela para encerrar)"
if ($Abrir) { Start-Process $url }
while ($srv.IsListening) {
  $ctx = $srv.GetContext()
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if (-not $rel) { $rel = 'index.html' }
    $arq = [IO.Path]::GetFullPath([IO.Path]::Combine($raiz, $rel))
    $ext = [IO.Path]::GetExtension($arq).ToLower()
    if ($arq.StartsWith($raiz + '\') -and $tipos.ContainsKey($ext) -and [IO.File]::Exists($arq)) {
      $bytes = [IO.File]::ReadAllBytes($arq)
      $ctx.Response.ContentType = $tipos[$ext]
      $ctx.Response.Headers.Add('Cache-Control', 'no-cache')
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
  } catch { } finally { try { $ctx.Response.Close() } catch { } }
}
