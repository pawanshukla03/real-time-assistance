' Single-click launcher: starts Real Time Assistance with no console window.
Dim fso, sh, scriptDir, batPath
Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
batPath = fso.BuildPath(scriptDir, "launcher.bat")
If Not fso.FileExists(batPath) Then
  MsgBox "Launcher not found: " & batPath, vbExclamation, "Real Time Assistance"
  WScript.Quit 1
End If
Set sh = CreateObject("WScript.Shell")
sh.Run """" & batPath & """", 0, False
