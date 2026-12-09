!macro customInstall
  ; Assisted silent install (/S) does not relaunch the app unless --force-run is set.
  ; The in-app updater only passes /S, so start the installed exe here.
  ${if} ${Silent}
    Sleep 600
    Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
  ${endIf}
!macroend
