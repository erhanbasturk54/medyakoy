Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "c:\Users\Erhan Baştürk\OneDrive\Masaüstü\AjanEkibi"
WshShell.Run "cmd /c node panel-sunucu.js", 0, False
