' Runs the sky clock without flashing a console window. Started by the "Nov Pax Sky Clock" scheduled task.
' Finds tick.mjs beside this file and runs it with the node on PATH.
Set fso = CreateObject("Scripting.FileSystemObject")
here = fso.GetParentFolderName(WScript.ScriptFullName)
CreateObject("WScript.Shell").Run "node """ & here & "\tick.mjs""", 0, False
