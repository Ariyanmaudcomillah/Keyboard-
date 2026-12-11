!macro customHeader
  CRCCheck on
!macroend

!macro customInstall
  ClearErrors
  IfFileExists "$appExe" 0 _tmp_bad_exe
  FileOpen $0 "$appExe" r
  IfErrors _tmp_bad_exe
  FileReadByte $0 $1
  FileReadByte $0 $2
  FileSeek $0 0 END $3
  FileClose $0
  ${If} $1 != 77
  ${OrIf} $2 != 90
  ${OrIf} $3 < 10485760
    Goto _tmp_bad_exe
  ${EndIf}
  Goto _tmp_ok_exe

_tmp_bad_exe:
  Delete "$newStartMenuLink"
  Delete "$newDesktopLink"
  MessageBox MB_OK|MB_ICONSTOP "Typing Master Pro installation files are incomplete or blocked (executable missing or damaged).$\r$\n$\r$\nPlease re-download the installer and check Windows Security if it was blocked."
  Abort

_tmp_ok_exe:
  CreateShortCut "$newStartMenuLink" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
  ClearErrors
  WinShell::SetLnkAUMI "$newStartMenuLink" "${APP_ID}"
  ${ifNot} ${isNoDesktopShortcut}
    CreateShortCut "$newDesktopLink" "$appExe" "" "$appExe" 0 "" "" "${APP_DESCRIPTION}"
    ClearErrors
    WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
  ${endIf}
  System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
  StrCpy $launchLink "$appExe"
!macroend
