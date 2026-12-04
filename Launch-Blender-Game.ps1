param([switch]$NoBrowser)
$ErrorActionPreference='Stop'
$projectRoot=$PSScriptRoot
$nodeExe='D:/npm-global/node.exe'
$runtime=Join-Path $projectRoot '.sites-runtime'
New-Item -ItemType Directory -Path $runtime -Force | Out-Null
$gameBase=$null
foreach($gamePort in 8778..8788){
 $candidate="http://127.0.0.1:$gamePort"
 try{$health=Invoke-RestMethod "$candidate/__jc_local_health" -TimeoutSec 2;if($health.app -eq 'jc-blender-local' -and $health.root -eq (Join-Path $projectRoot 'dist/client')){$gameBase=$candidate;break};continue}catch{}
 if(Get-NetTCPConnection -LocalPort $gamePort -State Listen -ErrorAction SilentlyContinue){continue}
 Start-Process -FilePath $nodeExe -ArgumentList @(('"'+(Join-Path $projectRoot 'local-blender-server.cjs')+'"'),$gamePort) -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $runtime "local-game-$gamePort.log") -RedirectStandardError (Join-Path $runtime "local-game-$gamePort-error.log")
 for($attempt=0;$attempt -lt 20;$attempt++){
  Start-Sleep -Milliseconds 300
  try{$health=Invoke-RestMethod "$candidate/__jc_local_health" -TimeoutSec 2;if($health.app -eq 'jc-blender-local'){$gameBase=$candidate;break}}catch{}
 }
 if($gameBase){break}
}
if(!$gameBase){throw 'Could not start the local JC game.'}
$url="$gameBase/map.html?play=1&realism=1&quality=balanced"
if(!$NoBrowser){Start-Process $url}
Write-Output $url

