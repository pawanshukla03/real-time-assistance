# Creates a desktop shortcut for Real Time Assistance (console starts minimized).
param([string]$AppDir = $PSScriptRoot)
$AppDir = $AppDir.TrimEnd('\')
$batPath = Join-Path $AppDir "launcher.bat"
$desktop = [Environment]::GetFolderPath('Desktop')
$linkPath = Join-Path $desktop "Real Time Assistance.lnk"
$ws = New-Object -ComObject WScript.Shell
$s = $ws.CreateShortcut($linkPath)
$s.TargetPath = $batPath
$s.WorkingDirectory = $AppDir
$s.WindowStyle = 7
$s.Description = "Real Time Assistance"
$s.Save()
Write-Host "Shortcut created: $linkPath"
