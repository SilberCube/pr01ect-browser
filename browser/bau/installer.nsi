; Installation nur fuer den angemeldeten Benutzer, ohne Administratorrechte
Unicode true
!include MUI2.nsh
!include FileFunc.nsh
!include LogicLib.nsh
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
Var Lief   ; 1: pr01ect war offen und wird danach wieder gestartet
Var Alt
Var Von
Var Nach
Var Fehler
Function .onInit
  ; Nur ein Installer zur Zeit: Ein wieder geoeffnetes pr01ect startet beim Beenden sonst einen zweiten
  System::Call 'kernel32::CreateMutex(p 0, i 0, t "pr01ect-Installer") p .r1 ?e'
  Pop $0
  ${If} $0 = 183
    MessageBox MB_OK|MB_ICONINFORMATION "pr01ect wird gerade schon installiert." /SD IDOK
    Quit
  ${EndIf}
FunctionEnd
; Verschiebt alles aus $Von nach $Nach. Einzeln, weil ein anderes Programm den Ordner selbst als Arbeitsordner haben kann. $Fehler 1: etwas war gesperrt
Function Umzug
  StrCpy $Fehler 0
  CreateDirectory "$Nach"
  ${Do}
    FindFirst $1 $2 "$Von\*.*"
    ${If} $2 == "."
      FindNext $1 $2
    ${EndIf}
    ${If} $2 == ".."
      FindNext $1 $2
    ${EndIf}
    FindClose $1
    ${If} $2 == ""
      ${ExitDo}
    ${EndIf}
    ClearErrors
    Rename "$Von\$2" "$Nach\$2"
    ${If} ${Errors}
      StrCpy $Fehler 1
      ${ExitDo}
    ${EndIf}
  ${Loop}
FunctionEnd
Section
  ; Erst daneben auspacken, dann tauschen. Frueher blieb eine gesperrte pr01ect.exe still die alte, neben neuem app.asar: Dann startet pr01ect nicht mehr.
  StrCpy $Lief 0
  RMDir /r "$INSTDIR.neu"
  ClearErrors
  SetOverwrite try
  SetOutPath "$INSTDIR.neu"
  File /r "${QUELLE}\*.*"
  WriteUninstaller "$INSTDIR.neu\Entfernen.exe"
  IfErrors gescheitert
  SetOutPath "$TEMP"
  StrCpy $Alt "$INSTDIR.alt"
  RMDir /r "$Alt"
  ${If} ${FileExists} "$Alt\*.*"
    StrCpy $Alt "$INSTDIR.alt2"
    RMDir /r "$Alt"
  ${EndIf}
  nochmal:
  StrCpy $R2 0
  ${Do}
    nsExec::Exec 'taskkill /IM pr01ect.exe'
    Pop $0
    ${If} $0 == "0"
    ${OrIf} $0 == "1"
      StrCpy $Lief 1
      Sleep 1500
      nsExec::Exec 'taskkill /F /IM pr01ect.exe'
      Pop $0
      Sleep 500
    ${EndIf}
    StrCpy $Von "$INSTDIR"
    StrCpy $Nach "$Alt"
    Call Umzug
    ${If} $Fehler = 0
      StrCpy $Von "$INSTDIR.neu"
      StrCpy $Nach "$INSTDIR"
      Call Umzug
      ${If} $Fehler = 0
        ${ExitDo}
      ${EndIf}
      StrCpy $Von "$INSTDIR"
      StrCpy $Nach "$INSTDIR.neu"
      Call Umzug
    ${EndIf}
    StrCpy $Von "$Alt"
    StrCpy $Nach "$INSTDIR"
    Call Umzug
    IntOp $R2 $R2 + 1
    ${If} $R2 >= 30
      MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "Eine Datei von pr01ect ist noch gesperrt. Schließe pr01ect und versuche es noch einmal." /SD IDCANCEL IDRETRY nochmal
      Goto gescheitert
    ${EndIf}
    Sleep 1000
  ${Loop}
  Goto getauscht
  gescheitert:   ; die bisherige Version bleibt vollstaendig, pr01ect bietet das Update beim naechsten Mal wieder an
  SetOutPath "$TEMP"
  RMDir /r "$INSTDIR.neu"
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/START" $R1
  ${IfNot} ${Errors}
    StrCpy $Lief 1
  ${EndIf}
  ${If} $Lief = 1
  ${AndIf} ${FileExists} "$INSTDIR\pr01ect.exe"
    Exec '"$INSTDIR\pr01ect.exe"'
  ${EndIf}
  SetErrorLevel 2
  ${If} ${Silent}
    Quit
  ${EndIf}
  Abort "pr01ect konnte nicht installiert werden. Die bisherige Version ist unverändert."
  getauscht:
  RMDir /r "$INSTDIR.neu"
  RMDir /r "$Alt"
  SetOutPath "$INSTDIR"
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
  ; Nach einem Update aus pr01ect heraus gleich wieder starten, auch wenn es waehrenddessen offen war
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/START" $R1
  ${IfNot} ${Errors}
    StrCpy $Lief 1
  ${EndIf}
  ${If} ${Silent}
  ${AndIf} $Lief = 1
    Exec '"$INSTDIR\pr01ect.exe"'
  ${EndIf}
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
  RMDir /r "$INSTDIR.neu"
  RMDir /r "$INSTDIR.alt"
  RMDir /r "$INSTDIR.alt2"
  DeleteRegKey HKCU "${KEY}"
  DeleteRegKey HKCU "Software\Classes\pr01ectURL"
  DeleteRegKey HKCU "Software\Clients\StartMenuInternet\pr01ect"
  DeleteRegValue HKCU "Software\RegisteredApplications" "pr01ect"
SectionEnd
