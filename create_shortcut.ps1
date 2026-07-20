$TargetPath = "d:\\GoogleDrive\\RPA 개발\\01.AntiGravity\\GitAndVercel\\run-tests.bat"
$ShortcutPath = "$env:USERPROFILE\\Desktop\\Run Tests.lnk"
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $TargetPath
$Shortcut.WorkingDirectory = Split-Path $TargetPath
$Shortcut.Save()
