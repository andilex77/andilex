@echo off
chcp 65001 >nul
REM Installe l'app "Vitrine Angie's" sur la LG StanbyME (mode développeur activé, même Wi-Fi que le PC).
REM 1re fois : npx --yes @webos-tools/cli@3.2.6 ares-setup-device  (ajouter la TV : son IP + passphrase de l'app Developer Mode)
cd /d "%~dp0"
call npx --yes -p @webos-tools/cli@3.2.6 ares-package app -o . || goto :err
call npx --yes -p @webos-tools/cli@3.2.6 ares-install com.angiescupcakes.vitrine_1.0.0_all.ipk || goto :err
call npx --yes -p @webos-tools/cli@3.2.6 ares-launch com.angiescupcakes.vitrine
echo.
echo App installee et lancee sur la TV.
pause
exit /b 0
:err
echo.
echo Echec : la TV est-elle allumee, en mode developpeur, et ajoutee avec ares-setup-device ?
pause
exit /b 1
