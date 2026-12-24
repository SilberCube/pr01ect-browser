; Installation nur fuer den angemeldeten Benutzer, ohne Administratorrechte
Unicode true
!include MUI2.nsh
!include FileFunc.nsh
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\pr01ect"
Name "pr01ect"
OutFile "${ZIEL}"
InstallDir "$LOCALAPPDATA\Programs\pr01ect"
RequestExecutionLevel user
!ifdef SCHNELL
SetCompressor zlib
!else
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!endif
!define MUI_ICON "pr01ect.ico"
!define MUI_UNICON "pr01ect.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\pr01ect.exe"
!define MUI_FINISHPAGE_RUN_TEXT "pr01ect starten"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"
!macro Beenden
  nsExec::Exec 'taskkill /IM pr01ect.exe'
  Pop $0
  Sleep 1500
  nsExec::Exec 'taskkill /F /IM pr01ect.exe'
  Pop $0
  Sleep 500
!macroend
Section
  !insertmacro Beenden
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  SetOutPath "$INSTDIR"
  File /r "${QUELLE}\*.*"
  WriteUninstaller "$INSTDIR\Entfernen.exe"
  CreateShortCut "$SMPROGRAMS\pr01ect.lnk" "$INSTDIR\pr01ect.exe"
  CreateShortCut "$DESKTOP\pr01ect.lnk" "$INSTDIR\pr01ect.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "pr01ect"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\pr01ect.exe"
  WriteRegStr HKCU "${KEY}" "Publisher" "pr01ect"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Entfernen.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ; Anmeldung als moeglicher Standardbrowser; auswaehlen muss der Mensch in den Windows-Einstellungen
  WriteRegStr HKCU "Software\Classes\pr01ectURL" "" "pr01ect Webseite"
  WriteRegStr HKCU "Software\Classes\pr01ectURL" "URL Protocol" ""
  WriteRegStr HKCU "Software\Classes\pr01ectURL\DefaultIcon" "" "$INSTDIR\pr01ect.exe,0"
  WriteRegStr HKCU "Software\Classes\pr01ectURL\shell\open\command" "" '"$INSTDIR\pr01ect.exe" "%1"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect" "" "pr01ect"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\shell\open\command" "" '"$INSTDIR\pr01ect.exe"'
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\Capabilities" "ApplicationName" "pr01ect"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\Capabilities" "ApplicationDescription" "Ein ruhiger Browser mit Seitenleiste, Bereichen und Logbuch"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\Capabilities\URLAssociations" "http" "pr01ectURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\Capabilities\URLAssociations" "https" "pr01ectURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\Capabilities\FileAssociations" ".html" "pr01ectURL"
  WriteRegStr HKCU "Software\Clients\StartMenuInternet\pr01ect\Capabilities\FileAssociations" ".pdf" "pr01ectURL"
  WriteRegStr HKCU "Software\RegisteredApplications" "pr01ect" "Software\Clients\StartMenuInternet\pr01ect\Capabilities"
  ; Nach einem Update aus pr01ect heraus gleich wieder starten
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/START" $R1
  IfErrors +2
  Exec '"$INSTDIR\pr01ect.exe"'
SectionEnd
; Persoenliche Daten in %APPDATA%\pr01ect bleiben beim Entfernen erhalten
Section Uninstall
  !insertmacro Beenden
  Delete "$SMPROGRAMS\pr01ect.lnk"
  Delete "$DESKTOP\pr01ect.lnk"
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
  DeleteRegKey HKCU "Software\Classes\pr01ectURL"
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\pr01ect"
  DeleteRegValue HKCU "Software\RegisteredApplications" "pr01ect"
SectionEnd
