' Bat Blanche Radar an (khong hien cua so) roi mo trang trong trinh duyet.
' Muon tu chay cung Windows: Win+R, go shell:startup, tao loi tat toi file nay.
Set sh = CreateObject("WScript.Shell")
Set fs = CreateObject("Scripting.FileSystemObject")
dir = fs.GetParentFolderName(WScript.ScriptFullName)
node = sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\nodejs\node.exe"
If Not fs.FileExists(node) And fs.FileExists(dir & "\.node\node.exe") Then node = dir & "\.node\node.exe"
If Not fs.FileExists(node) Then node = "node"
sh.CurrentDirectory = dir
sh.Run """" & node & """ server.mjs --open --log", 0, False
